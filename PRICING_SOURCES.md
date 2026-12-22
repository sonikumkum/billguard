# Pricing Sources — BillGuard

All per-token prices in `src/lib/models.ts` are verified against official provider pricing pages.

## OpenAI
checked 2026-12-21
- **Official Pricing:** https://openai.com/api/pricing/
- **Prompt Caching & Batch API:** Automatic prompt caching (~50% read discount) and Batch API (~50% off for 24h async jobs) per https://platform.openai.com/docs/guides/prompt-caching and https://platform.openai.com/docs/guides/batch

## Anthropic
checked 2026-12-21
- **Official Pricing:** https://www.anthropic.com/pricing
- **Prompt Caching & Batch API:** 90% read discount on cached prefixes and 50% off via Message Batches per https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching

## Google (Gemini)
checked 2026-12-21
- **Official Pricing:** https://ai.google.dev/gemini-api/docs/pricing
- **Context Caching:** Reduced per-token rate for cached context prefixes per official Gemini API docs.

## Mistral
checked 2026-12-21
- **Official Pricing:** https://mistral.ai/technology/#pricing

## DeepSeek
checked 2026-12-21
- **Official Pricing:** https://api-docs.deepseek.com/quick_start/pricing

## Open-Weight Hosted (Groq / Llama)
checked 2026-12-21
- **Official Pricing:** https://groq.com/pricing/

> **Note:** Exact dollar rates per 1M tokens in `src/lib/models.ts` should be spot-checked against the links above whenever providers update pricing.