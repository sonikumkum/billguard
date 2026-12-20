import { z } from "zod";
import { MODELS } from "./models";

const VALID_MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

export const InferredFieldSchema = z.enum([
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityReq",
  "repeatedPrefixShare",
  "batchEligibleShare",
]);

export const IntakeLineSchema = z.object({
  label: z.string().min(1).max(80),
  modelId: z.enum(VALID_MODEL_IDS),
  requestsPerMonth: z.number().int().positive().max(1_000_000_000),
  avgInputTokens: z.number().int().positive().max(200_000),
  avgOutputTokens: z.number().int().positive().max(64_000),
  taskType: z.enum([
    "chat",
    "classification",
    "summarisation",
    "code",
    "rag",
    "agentic",
  ]),
  qualityReq: z.enum(["frontier", "good_enough", "cheapest"]),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchEligibleShare: z.number().min(0).max(1),
  inferredFields: z.array(InferredFieldSchema).default([]),
});

export const IntakeResponseSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(10),
  notes: z.string().max(400).optional(),
});

export type IntakeLine = z.infer<typeof IntakeLineSchema>;
export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

export function parseIntakeJson(rawText: string): IntakeResponse {
  // Strip optional markdown code fences if an LLM wraps JSON
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  const parsed: unknown = JSON.parse(cleaned);
  return IntakeResponseSchema.parse(parsed);
}