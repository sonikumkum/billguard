## Day 1
2026-12-16
**Hours worked:** 1
**Shipped today:** Nothing
**Learned:** Received the assignment brief and started reviewing the requirements.
**Stuck on:** Planning the schedule and figuring out who to reach out to for customer conversations.
**Tomorrow:** Go through the PDF carefully and prepare to set up the repo.

## Day 2
2026-12-17
**Hours worked:** 0
**Shipped today:** Nothing
**Learned:** Unavailable due to other commitments.
**Stuck on:** N/A
**Tomorrow:** Initialize the BillGuard Next.js repository, CI workflow, and start outreach for user interviews.

## Day 3
2026-12-18
**Hours worked:** 2
**Shipped today:** Initialized BillGuard with Next.js, TypeScript, Tailwind CSS, Zod, Recharts, Vitest, and GitHub Actions CI workflow. Started planning outreach for customer conversations.
**Learned:** Vitest 5 required `@types/node@^22` instead of the default `@types/node@20` installed by `create-next-app`.
**Stuck on:** Getting replies from people who actively pay for LLM APIs and can share approximate spend ranges.
**Tomorrow:** Add official pricing sources (`PRICING_SOURCES.md`), model tiers (`MODEL_TIERS.md`), and build the deterministic cost engine with unit tests.

## Day 4
2026-12-19
**Hours worked:** 1
**Shipped today:** Added model catalog (`src/lib/models.ts`), deterministic cost engine (`src/lib/costEngine.ts`) with sequential lever application (downgrade, caching, batch, routing, 20% Meterline discount), and 6 Vitest unit tests (`src/lib/costEngine.test.ts`).
**Learned:** Applying levers sequentially on the recommended model prevents double-counting caching or batch savings from the replaced model.
**Stuck on:** Waiting on final customer interview replies.
**Tomorrow:** Build the workload input form, plain-English AI intake endpoint with Zod validation + fallback, and add LLM schema validation tests.

## Day 5
2026-12-20
**Hours worked:** 1
**Shipped today:** Added Zod schema validation for plain-English LLM intake (`src/lib/intakeSchema.ts`), 3 intake validation unit tests (`src/lib/intakeSchema.test.ts`), the rate-limited `/api/intake` route with a $5/day spend cap and graceful fallback, and `PROMPTS.md`.
**Learned:** Locking `modelId` to a strict Zod enum prevents hallucinated model names from ever reaching the deterministic cost engine.
**Stuck on:** Still waiting on one more customer conversation reply to finish all 3 interviews.
**Tomorrow:** Build the workload input form, results page with Recharts breakdown, lead capture, shareable URL/OG image, deploy on Vercel, and finish entrepreneurial Markdown docs.


## Day 6
2026-12-21
**Hours worked:** 2
**Shipped today:** Built the main BillGuard frontend (`src/app/page.tsx`) with plain-English AI intake, multi-line workload editor, Recharts sequential savings breakdown, shareable URLs (`?w=`), `localStorage` persistence, and Meterline lead capture CTA.
**Learned:** Encoding workload state in the URL query string makes sharing reports instantaneous without needing a backend database.
**Stuck on:** Finalizing customer conversation notes for `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:** Polish docs (`README.md`, `GTM.md`, `CUSTOMER_CONVERSATIONS.md`), run final smoke checks on Vercel, and submit.

## Day 7
2026-12-22
**Hours worked:** 1
**Shipped today:** Finalized `README.md`, `GTM.md`, and `CUSTOMER_CONVERSATIONS.md`. Verified all tests, typecheck, and production build. Deployed BillGuard to Vercel.
**Learned:** Separating documentation from code logic keeps submission reviews straightforward and highlights the deterministic core clearly.
**Stuck on:** None — ready for final submission.
