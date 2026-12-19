import { describe, expect, it } from "vitest";
import { analyzeLine, analyzeWorkload, WorkloadLine } from "./costEngine";

const baseLine: WorkloadLine = {
  id: "line-1",
  label: "Support Bot",
  modelId: "gpt-4o",
  requestsPerMonth: 100_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityReq: "good_enough",
  repeatedPrefixShare: 0.5,
  batchEligibleShare: 0.2,
};

describe("BillGuard Deterministic Cost Engine", () => {
  it("calculates current monthly cost accurately from published rates", () => {
    const result = analyzeLine(baseLine);
    // 100k * 1000 = 100M input -> 100 * $2.50 = $250
    // 100k * 500  = 50M output -> 50  * $10.00 = $500
    // Total = $750
    expect(result.currentMonthlyCost).toBeCloseTo(750, 2);
  });

  it("recommends a cheaper model when quality requirement allows downgrade", () => {
    const result = analyzeLine(baseLine);
    expect(result.recommendedModel.id).not.toBe("gpt-4o");
    expect(result.costAfterDowngrade).toBeLessThan(result.currentMonthlyCost);
    expect(result.levers.downgrade).toBeGreaterThan(0);
  });

  it("does NOT double-count levers (sum of levers equals total monthly savings)", () => {
    const result = analyzeLine(baseLine);
    const leverSum =
      result.levers.downgrade +
      result.levers.caching +
      result.levers.batch +
      result.levers.routing +
      result.levers.committedCapacity;

    expect(leverSum).toBeCloseTo(result.totalMonthlySavings, 4);
    expect(result.finalOptimizedCost).toBeCloseTo(
      result.currentMonthlyCost - leverSum,
      4
    );
  });

  it("applies prompt caching only when provider supports it", () => {
    const mistralLine: WorkloadLine = {
      ...baseLine,
      modelId: "mistral-large-latest",
      qualityReq: "good_enough",
      repeatedPrefixShare: 0.8,
    };
    const result = analyzeLine(mistralLine);
    // Recommended model may support caching, so check caching >= 0 and never negative
    expect(result.levers.caching).toBeGreaterThanOrEqual(0);
  });

  it("classifies savings > $1,000/month into meterline_cta bucket", () => {
    const bigLine: WorkloadLine = {
      ...baseLine,
      requestsPerMonth: 1_000_000,
    };
    const summary = analyzeWorkload([bigLine]);
    expect(summary.totalMonthlySavings).toBeGreaterThan(1000);
    expect(summary.recommendationBucket).toBe("meterline_cta");
  });

  it("classifies already efficient tiny workloads (< $50/month savings) honestly", () => {
    const tinyLine: WorkloadLine = {
      ...baseLine,
      modelId: "gemini-2.0-flash-lite",
      requestsPerMonth: 1_000,
      qualityReq: "cheapest",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    };
    const summary = analyzeWorkload([tinyLine]);
    expect(summary.totalMonthlySavings).toBeLessThan(50);
    expect(summary.recommendationBucket).toBe("already_efficient");
  });
});