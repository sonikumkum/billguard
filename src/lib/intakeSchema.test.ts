import { describe, expect, it } from "vitest";
import { parseIntakeJson } from "./intakeSchema";

describe("LLM Intake Schema Validation", () => {
  it("parses valid structured JSON wrapped in markdown fences", () => {
    const raw = [
      "```json",
      JSON.stringify({
        lines: [
          {
            label: "Support Bot",
            modelId: "gpt-4o",
            requestsPerMonth: 40000,
            avgInputTokens: 1200,
            avgOutputTokens: 300,
            taskType: "chat",
            qualityReq: "good_enough",
            repeatedPrefixShare: 0.6,
            batchEligibleShare: 0,
            inferredFields: ["avgInputTokens", "avgOutputTokens"],
          },
        ],
        notes: "Estimated token counts for a long system prompt.",
      }),
      "```",
    ].join("\n");

    const result = parseIntakeJson(raw);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].modelId).toBe("gpt-4o");
    expect(result.lines[0].inferredFields).toContain("avgInputTokens");
  });

  it("rejects unknown model IDs returned by the LLM", () => {
    const bad = JSON.stringify({
      lines: [
        {
          label: "Bad Line",
          modelId: "gpt-99-ultra-fake",
          requestsPerMonth: 10000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          qualityReq: "good_enough",
          repeatedPrefixShare: 0.1,
          batchEligibleShare: 0,
        },
      ],
    });

    expect(() => parseIntakeJson(bad)).toThrow();
  });

  it("rejects negative token counts or out-of-range ratios", () => {
    const bad = JSON.stringify({
      lines: [
        {
          label: "Invalid Numbers",
          modelId: "gpt-4o",
          requestsPerMonth: -500,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "classification",
          qualityReq: "cheapest",
          repeatedPrefixShare: 1.8,
          batchEligibleShare: 0.5,
        },
      ],
    });

    expect(() => parseIntakeJson(bad)).toThrow();
  });
});