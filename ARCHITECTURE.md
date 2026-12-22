# Architecture — BillGuard

## System Diagram
```text
[User Browser]
      │
      ├──► Manual Form / localStorage / ?w= URL State
      │          │
      │          ▼
      │    Deterministic Cost Engine (src/lib/costEngine.ts)
      │          │  (5 sequential levers, zero LLM math)
      │          ▼
      │    Results Dashboard + Recharts Breakdown + Shareable URL
      │
      └──► Plain-English Intake Text Box
                 │
                 ▼  POST /api/intake
         Next.js API Route (src/app/api/intake/route.ts)
                 │  (IP rate limit + max input length + $5/day cap)
                 ▼
          Gemini API (JSON Mode)
                 │
                 ▼
        Zod Schema Validation (src/lib/intakeSchema.ts)
                 │
        ┌────────┴────────┐
        │ Valid           │ Invalid / Timeout / Error
        ▼                 ▼
  Pre-fill Form    Graceful Fallback to Manual Form