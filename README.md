# BillGuard — Deterministic LLM Cost Optimizer

BillGuard helps engineering and product teams estimate how much they can reduce their monthly LLM spend across 6 major providers (**OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq**) using transparent, deterministic math—no black-box AI calculations and no double-counting.

## Live Demo
- **Production URL:** `https://billguard.vercel.app` *(replace with your actual Vercel URL after deploy)*
- **Repository:** `https://github.com/sonikumkum/billguard`

## Key Features
- **Plain-English AI Intake (`/api/intake`):** Converts natural-language workload descriptions into strict JSON using Gemini 2.0 Flash with Zod schema validation (`src/lib/intakeSchema.ts`), IP rate limiting (15 req/hr), a $5/day spend cap, and graceful fallback to the manual form.
- **Deterministic Cost Engine (`src/lib/costEngine.ts`):** Applies 5 cost-saving levers **sequentially** to prevent double-counting:
  1. Model Downgrade (quality-tier constrained)
  2. Prompt Caching (applied strictly on the recommended model)
  3. 24-Hour Batch Pricing
  4. Tier-3 Fallback Routing
  5. Meterline Committed Capacity (-20% on optimized spend)
- **Interactive Workload Editor:** Multi-line editor with `localStorage` persistence and instant recalculation.
- **Visual Breakdown (Recharts):** Bar chart showing exact monthly spend reduction across each lever.
- **Shareable Reports:** Encodes workload state directly into the URL (`?w=`) so reports can be shared with zero backend database.
- **Lead Capture CTA:** Flags high-savings workloads (>$1,000/month) for Meterline committed capacity quotes.

## Tech Stack
- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, Recharts
- **Validation & Testing:** Zod v4, Vitest v5
- **CI/CD:** GitHub Actions (`next typegen`, `tsc --noEmit`, ESLint, Vitest)

## Local Setup & Commands
```bash
npm install
npm run dev        # Start local dev server
npm test           # Run Vitest suite (9/9 passing)
npm run typecheck  # Run next typegen + tsc --noEmit
npm run lint       # Run ESLint
npm run build      # Production build