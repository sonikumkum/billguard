@'
# LLM Prompts & Schema

BillGuard uses an LLM in **one place only**: converting a user's plain-English workload description into structured JSON workload lines. All cost calculations and model recommendations are 100% deterministic code (`src/lib/costEngine.ts`).

## Model & Safety Controls
- **Model:** `gemini-2.0-flash` (low latency, structured JSON output, low cost)
- **Temperature:** `0.1` for deterministic field extraction
- **Timeout:** 12 seconds (`AbortController`)
- **Validation:** Strict Zod schema (`src/lib/intakeSchema.ts`) rejecting unknown `modelId` values, negative counts, or out-of-range ratios
- **Abuse protection:** Max 1,500 chars per request, 15 requests/IP/hour, and a hard **$5/day spend cap**
- **Fallback:** Any API failure, missing key, timeout, or schema error falls back gracefully to the manual form

## System Prompt
```text
You convert plain-English LLM workload descriptions into strict JSON for BillGuard.
Only use modelId values from this exact list: <MODELS.map(m => m.id)>.
Return ONLY valid JSON with shape:
{
  "lines": [
    {
      "label": "short name",
      "modelId": "one valid id",
      "requestsPerMonth": integer,
      "avgInputTokens": integer,
      "avgOutputTokens": integer,
      "taskType": "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic",
      "qualityReq": "frontier" | "good_enough" | "cheapest",
      "repeatedPrefixShare": number between 0 and 1,
      "batchEligibleShare": number between 0 and 1,
      "inferredFields": ["list of any field names you estimated"]
    }
  ],
  "notes": "one brief sentence of assumptions"
}
If a user does not specify token counts, infer sensible defaults (e.g. long system prompt -> repeatedPrefixShare 0.5-0.7) and list those field names in inferredFields.