import {
  MODELS,
  ModelSpec,
  QualityRequirement,
  QualityTier,
  TaskType,
  getModelById,
} from "./models";

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityReq: QualityRequirement;
  /** 0 to 1 (fraction of input tokens that are a repeated prefix) */
  repeatedPrefixShare: number;
  /** 0 to 1 (fraction of requests that can wait up to 24h) */
  batchEligibleShare: number;
}

export interface LeverSavings {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number; // Meterline 20% off
}

export interface ModelOptionSummary {
  model: ModelSpec;
  monthlyCost: number;
  tier: QualityTier;
  tradeoff: string;
}

export interface LineAnalysis {
  line: WorkloadLine;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  costAfterDowngrade: number;
  costAfterCaching: number;
  costAfterBatch: number;
  costAfterRouting: number;
  finalOptimizedCost: number; // After Meterline 20% committed discount
  levers: LeverSavings;
  totalMonthlySavings: number;
  reason: string;
  topOptions: ModelOptionSummary[];
}

export interface ReportSummary {
  lines: LineAnalysis[];
  totalCurrentMonthly: number;
  totalOptimizedMonthly: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalLevers: LeverSavings;
  recommendationBucket: "meterline_cta" | "moderate" | "already_efficient";
}

export const METERLINE_DISCOUNT = 0.2;
/** Assumed share of easy requests that can be routed to a small model when staying on a larger model */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  chat: 0.4,
  classification: 0.7,
  summarisation: 0.45,
  code: 0.25,
  rag: 0.35,
  agentic: 0.2,
};

function maxAllowedTier(req: QualityRequirement): QualityTier {
  if (req === "frontier") return 1;
  if (req === "good_enough") return 2;
  return 3;
}

export function computeRawMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputTokensM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputTokensM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputTokensM * model.inputPer1M + outputTokensM * model.outputPer1M;
}

function pickBestModel(line: WorkloadLine, currentModel: ModelSpec): ModelSpec {
  const maxTier = maxAllowedTier(line.qualityReq);
  const candidates = MODELS.filter((m) => m.tiers[line.taskType] <= maxTier);
  const sorted = [...candidates].sort((a, b) => {
    const costA = computeRawMonthlyCost(a, line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens);
    const costB = computeRawMonthlyCost(b, line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens);
    return costA - costB;
  });

  if (sorted.length === 0) return currentModel;

  const cheapest = sorted[0];
  const currentCost = computeRawMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const cheapestCost = computeRawMonthlyCost(
    cheapest,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Never "downgrade" to a more expensive model
  return cheapestCost < currentCost ? cheapest : currentModel;
}

function pickTopThreeOptions(line: WorkloadLine): ModelOptionSummary[] {
  const maxTier = maxAllowedTier(line.qualityReq);
  const candidates = MODELS.filter((m) => m.tiers[line.taskType] <= maxTier);
  const sorted = [...candidates].sort((a, b) => {
    const costA = computeRawMonthlyCost(a, line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens);
    const costB = computeRawMonthlyCost(b, line.requestsPerMonth, line.avgInputTokens, line.avgOutputTokens);
    return costA - costB;
  });

  return sorted.slice(0, 3).map((model, idx) => {
    const tier = model.tiers[line.taskType];
    const monthlyCost = computeRawMonthlyCost(
      model,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const tradeoff =
      idx === 0
        ? "Lowest cost meeting your quality bar."
        : tier === 1
        ? "Higher reliability on edge cases at a higher token cost."
        : "Balanced alternative across latency and ecosystem tooling.";

    return { model, monthlyCost, tier, tradeoff };
  });
}

export function analyzeLine(line: WorkloadLine): LineAnalysis {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model id: ${line.modelId}`);
  }

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const prefixShare = clamp01(line.repeatedPrefixShare);
  const batchShare = clamp01(line.batchEligibleShare);

  const currentMonthlyCost = computeRawMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Lever 1: Model downgrade (strictly deterministic & capped so savings >= 0)
  const recommendedModel = pickBestModel(line, currentModel);
  const costAfterDowngrade = computeRawMonthlyCost(
    recommendedModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - costAfterDowngrade);

  // Lever 2: Prompt caching applied ONLY on the recommended model (no double-counting)
  let cachingSavings = 0;
  if (prefixShare > 0 && recommendedModel.cacheReadMultiplier !== null) {
    const inputCostOnRecommended =
      ((line.requestsPerMonth * line.avgInputTokens) / 1_000_000) *
      recommendedModel.inputPer1M;
    cachingSavings =
      inputCostOnRecommended * prefixShare * (1 - recommendedModel.cacheReadMultiplier);
  }
  const costAfterCaching = Math.max(0, costAfterDowngrade - cachingSavings);

  // Lever 3: Batch pricing applied on the remaining cost after caching
  let batchSavings = 0;
  if (batchShare > 0 && recommendedModel.batchDiscount !== null) {
    batchSavings = costAfterCaching * batchShare * recommendedModel.batchDiscount;
  }
  const costAfterBatch = Math.max(0, costAfterCaching - batchSavings);

  // Lever 4: Routing savings — only if we stayed on a Tier 1 or Tier 2 model
  // and can route the easy share to a cheaper Tier 3 model
  let routingSavings = 0;
  const recTier = recommendedModel.tiers[line.taskType];
  if (recTier < 3) {
    const smallModel = getModelById("llama-3.1-8b-instant") ?? recommendedModel;
    const smallCost = computeRawMonthlyCost(
      smallModel,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    if (smallCost < costAfterBatch) {
      const easyShare = ROUTING_EASY_SHARE[line.taskType];
      // Route only the non-batched portion or apply proportionally on costAfterBatch
      routingSavings = (costAfterBatch - smallCost * (costAfterBatch / Math.max(costAfterDowngrade, 0.0001))) * easyShare;
      routingSavings = Math.max(0, routingSavings);
    }
  }
  const costAfterRouting = Math.max(0, costAfterBatch - routingSavings);

  // Lever 5: Meterline committed capacity discount (flat 20% off remaining spend)
  const committedCapacitySavings = costAfterRouting * METERLINE_DISCOUNT;
  const finalOptimizedCost = Math.max(0, costAfterRouting - committedCapacitySavings);

  const totalMonthlySavings = Math.max(0, currentMonthlyCost - finalOptimizedCost);

  const reason =
    downgradeSavings > 0
      ? `Switching from ${currentModel.name} to ${recommendedModel.name} keeps your required quality tier for ${line.taskType} while cutting base token rates.`
      : `${currentModel.name} is already the most cost-effective model for your ${line.taskType} quality bar; savings come from caching, batching, routing, or committed capacity.`;

  return {
    line,
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    costAfterDowngrade,
    costAfterCaching,
    costAfterBatch,
    costAfterRouting,
    finalOptimizedCost,
    levers: {
      downgrade: downgradeSavings,
      caching: cachingSavings,
      batch: batchSavings,
      routing: routingSavings,
      committedCapacity: committedCapacitySavings,
    },
    totalMonthlySavings,
    reason,
    topOptions: pickTopThreeOptions(line),
  };
}

export function analyzeWorkload(lines: WorkloadLine[]): ReportSummary {
  const analyzed = lines.map(analyzeLine);

  const totalCurrentMonthly = analyzed.reduce((s, l) => s + l.currentMonthlyCost, 0);
  const totalOptimizedMonthly = analyzed.reduce((s, l) => s + l.finalOptimizedCost, 0);
  const totalMonthlySavings = Math.max(0, totalCurrentMonthly - totalOptimizedMonthly);
  const totalAnnualSavings = totalMonthlySavings * 12;

  const totalLevers: LeverSavings = analyzed.reduce(
    (acc, l) => ({
      downgrade: acc.downgrade + l.levers.downgrade,
      caching: acc.caching + l.levers.caching,
      batch: acc.batch + l.levers.batch,
      routing: acc.routing + l.levers.routing,
      committedCapacity: acc.committedCapacity + l.levers.committedCapacity,
    }),
    { downgrade: 0, caching: 0, batch: 0, routing: 0, committedCapacity: 0 }
  );

  let recommendationBucket: ReportSummary["recommendationBucket"] = "moderate";
  if (totalMonthlySavings > 1000) {
    recommendationBucket = "meterline_cta";
  } else if (totalMonthlySavings < 50) {
    recommendationBucket = "already_efficient";
  }

  return {
    lines: analyzed,
    totalCurrentMonthly,
    totalOptimizedMonthly,
    totalMonthlySavings,
    totalAnnualSavings,
    totalLevers,
    recommendationBucket,
  };
}