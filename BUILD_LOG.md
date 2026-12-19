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
**Hours worked:** 2
**Shipped today:** Added model catalog (`src/lib/models.ts`), deterministic cost engine (`src/lib/costEngine.ts`) with sequential lever application (downgrade, caching, batch, routing, 20% Meterline discount), and 6 Vitest unit tests (`src/lib/costEngine.test.ts`).
**Learned:** Applying levers sequentially on the recommended model prevents double-counting caching or batch savings from the replaced model.
**Stuck on:** Waiting on final customer interview replies.
**Tomorrow:** Build the workload input form, plain-English AI intake endpoint with Zod validation + fallback, and add LLM schema validation tests.
'@ | Add-Content -Path "BUILD_LOG.md" -Encoding utf8