# Retrospective — BillGuard

## 1. The hardest bug you hit, and how you found it
The hardest issue was getting GitHub Actions CI (`verify`) to pass on a fresh runner when everything passed locally. Local `npm run typecheck` succeeded with zero errors, but CI failed with exit code 2 on `src/app/layout.tsx`: `Cannot find name 'LayoutProps'`. I checked the Actions annotations, compared local `.next/types` against the clean CI checkout, and realized Next.js generates `LayoutProps` only after running `next typegen` or a build. Updating the `typecheck` script in `package.json` to `next typegen && tsc --noEmit` fixed both local and CI runs permanently.

## 2. A decision you reversed during the week
Initially, I considered handling cost optimization math and model recommendations inside the LLM prompt so the output would feel smarter and more tailored. I reversed that decision after seeing how easily an LLM double-counts caching and batch discounts on the old base price. Keeping the LLM strictly for plain-English intake (`POST /api/intake`) with Zod validation, while making `src/lib/costEngine.ts` 100% deterministic, made the numbers auditable and testable.

## 3. How your intake prompt evolved
Early prompts sometimes returned percentages outside `0–1` (e.g., `50` instead of `0.5` for a 50% repeated system prompt) or invented model IDs not present in `src/lib/models.ts`. That broke downstream calculations. Tightening the prompt with explicit JSON field constraints and validating strictly against `src/lib/intakeSchema.ts` ensured invalid payloads immediately fall back to the manual form with a clear error message.

## 4. How you used AI coding tools
I used AI coding assistants for rapid prototyping of UI components, drafting TypeScript/Zod boilerplate, and debugging CI/build errors. I did not blindly trust them with final pricing logic, double-counting math, or verification. One time an AI-generated Recharts `Tooltip` formatter assumed `(v: number)` strictly, which broke `next build` TypeScript checks; I caught it during the build and changed it to safely coerce `Number(v ?? 0)`.

## 5. Self-rating (1–10)
- **Discipline: 8/10** — Kept commits and daily `BUILD_LOG.md` entries steady while fixing CI issues promptly.
- **Code quality: 8/10** — Clean separation between deterministic cost logic, Zod validation, API route, and UI.
- **Design sense: 8/10** — Built a readable, shareable results dashboard with Recharts and clear KPI cards.
- **Problem-solving: 8/10** — Diagnosed clean-CI `next typegen` and Recharts type errors quickly from build logs.
- **Product thinking: 8/10** — Kept the tool no-login with shareable `?w=` links and honest "already efficient" messaging under $50/month.