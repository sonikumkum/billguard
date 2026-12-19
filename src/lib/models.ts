export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

/**
 * 1 = Frontier, 2 = Mid-tier, 3 = Small/Cheapest
 */
export type QualityTier = 1 | 2 | 3;

export interface ModelSpec {
  id: string;
  provider: Provider;
  name: string;
  inputPer1M: number; // USD per 1M input tokens
  outputPer1M: number; // USD per 1M output tokens
  /**
   * Read multiplier for cached input tokens relative to base input rate.
   * null = provider does not offer prompt caching on standard tier.
   */
  cacheReadMultiplier: number | null;
  /**
   * Discount ratio for 24h batch pricing (0.5 = 50% off).
   * null = no batch API discount.
   */
  batchDiscount: number | null;
  tiers: Record<TaskType, QualityTier>;
  smallFallback?: boolean; // Can act as a cheap routing target
}

export const MODELS: ModelSpec[] = [
  // OpenAI
  {
    id: "gpt-4o",
    provider: "openai",
    name: "GPT-4o",
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    cacheReadMultiplier: 0.5,
    batchDiscount: 0.5,
    tiers: { chat: 1, classification: 1, summarisation: 1, code: 1, rag: 1, agentic: 1 },
  },
  {
    id: "o3-mini",
    provider: "openai",
    name: "o3-mini",
    inputPer1M: 1.1,
    outputPer1M: 4.4,
    cacheReadMultiplier: 0.5,
    batchDiscount: 0.5,
    tiers: { chat: 2, classification: 2, summarisation: 2, code: 1, rag: 2, agentic: 1 },
  },
  {
    id: "gpt-4o-mini",
    provider: "openai",
    name: "GPT-4o mini",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadMultiplier: 0.5,
    batchDiscount: 0.5,
    tiers: { chat: 3, classification: 2, summarisation: 2, code: 3, rag: 2, agentic: 3 },
    smallFallback: true,
  },

  // Anthropic
  {
    id: "claude-3-opus",
    provider: "anthropic",
    name: "Claude 3 Opus",
    inputPer1M: 15.0,
    outputPer1M: 75.0,
    cacheReadMultiplier: 0.1,
    batchDiscount: 0.5,
    tiers: { chat: 1, classification: 1, summarisation: 1, code: 1, rag: 1, agentic: 1 },
  },
  {
    id: "claude-3-5-sonnet",
    provider: "anthropic",
    name: "Claude 3.5 Sonnet",
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cacheReadMultiplier: 0.1,
    batchDiscount: 0.5,
    tiers: { chat: 1, classification: 1, summarisation: 1, code: 1, rag: 1, agentic: 1 },
  },
  {
    id: "claude-3-5-haiku",
    provider: "anthropic",
    name: "Claude 3.5 Haiku",
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    cacheReadMultiplier: 0.1,
    batchDiscount: 0.5,
    tiers: { chat: 2, classification: 2, summarisation: 2, code: 3, rag: 2, agentic: 2 },
    smallFallback: true,
  },

  // Google Gemini
  {
    id: "gemini-2.5-pro",
    provider: "google",
    name: "Gemini 2.5 Pro",
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    cacheReadMultiplier: 0.25,
    batchDiscount: 0.5,
    tiers: { chat: 1, classification: 1, summarisation: 1, code: 2, rag: 1, agentic: 2 },
  },
  {
    id: "gemini-2.5-flash",
    provider: "google",
    name: "Gemini 2.5 Flash",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadMultiplier: 0.25,
    batchDiscount: 0.5,
    tiers: { chat: 3, classification: 2, summarisation: 2, code: 3, rag: 2, agentic: 3 },
    smallFallback: true,
  },
  {
    id: "gemini-2.0-flash-lite",
    provider: "google",
    name: "Gemini 2.0 Flash-Lite",
    inputPer1M: 0.075,
    outputPer1M: 0.3,
    cacheReadMultiplier: 0.25,
    batchDiscount: 0.5,
    tiers: { chat: 3, classification: 3, summarisation: 3, code: 3, rag: 3, agentic: 3 },
    smallFallback: true,
  },

  // Mistral
  {
    id: "mistral-large-latest",
    provider: "mistral",
    name: "Mistral Large",
    inputPer1M: 2.0,
    outputPer1M: 6.0,
    cacheReadMultiplier: null,
    batchDiscount: 0.5,
    tiers: { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2, agentic: 2 },
  },
  {
    id: "mistral-small-latest",
    provider: "mistral",
    name: "Mistral Small",
    inputPer1M: 0.2,
    outputPer1M: 0.6,
    cacheReadMultiplier: null,
    batchDiscount: 0.5,
    tiers: { chat: 3, classification: 2, summarisation: 3, code: 3, rag: 3, agentic: 3 },
  },
  {
    id: "ministral-8b-latest",
    provider: "mistral",
    name: "Ministral 8B",
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cacheReadMultiplier: null,
    batchDiscount: 0.5,
    tiers: { chat: 3, classification: 3, summarisation: 3, code: 3, rag: 3, agentic: 3 },
    smallFallback: true,
  },

  // DeepSeek
  {
    id: "deepseek-reasoner",
    provider: "deepseek",
    name: "DeepSeek R1",
    inputPer1M: 0.55,
    outputPer1M: 2.19,
    cacheReadMultiplier: 0.25,
    batchDiscount: null,
    tiers: { chat: 1, classification: 1, summarisation: 1, code: 1, rag: 1, agentic: 1 },
  },
  {
    id: "deepseek-chat",
    provider: "deepseek",
    name: "DeepSeek V3",
    inputPer1M: 0.27,
    outputPer1M: 1.1,
    cacheReadMultiplier: 0.26, // ~$0.07 / $0.27
    batchDiscount: null,
    tiers: { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2, agentic: 2 },
  },

  // Groq (Open-weight)
  {
    id: "llama-3.3-70b-versatile",
    provider: "groq",
    name: "Llama 3.3 70B (Groq)",
    inputPer1M: 0.59,
    outputPer1M: 0.79,
    cacheReadMultiplier: null,
    batchDiscount: 0.5,
    tiers: { chat: 2, classification: 2, summarisation: 2, code: 2, rag: 2, agentic: 2 },
  },
  {
    id: "mixtral-8x7b-32768",
    provider: "groq",
    name: "Mixtral 8x7B (Groq)",
    inputPer1M: 0.24,
    outputPer1M: 0.24,
    cacheReadMultiplier: null,
    batchDiscount: 0.5,
    tiers: { chat: 3, classification: 3, summarisation: 3, code: 3, rag: 3, agentic: 3 },
  },
  {
    id: "llama-3.1-8b-instant",
    provider: "groq",
    name: "Llama 3.1 8B (Groq)",
    inputPer1M: 0.05,
    outputPer1M: 0.08,
    cacheReadMultiplier: null,
    batchDiscount: 0.5,
    tiers: { chat: 3, classification: 3, summarisation: 3, code: 3, rag: 3, agentic: 3 },
    smallFallback: true,
  },
];

export function getModelById(id: string): ModelSpec | undefined {
  return MODELS.find((m) => m.id === id);
}