# Model Quality Tiers — BillGuard

Models are grouped into three quality tiers per task type in `src/lib/models.ts`:
- **Tier 1 (Frontier):** Best suited for complex reasoning, ambiguous agentic/multi-step workflows, and hard code generation.
- **Tier 2 (Mid-Tier / Balanced):** Strong fit for production chat, RAG/Q&A, summarization, and moderate coding where cost-efficiency matters.
- **Tier 3 (Small / Fast):** Ideal for high-volume classification, tagging, extraction, and simple routing.

## Sources & Justification
- **LMSYS / Chatbot Arena Leaderboard:** https://lmarena.ai/
- **Artificial Analysis (Quality vs. Price):** https://artificialanalysis.ai/
- **Provider Model Overviews:**
  - OpenAI: https://platform.openai.com/docs/models
  - Anthropic: https://docs.anthropic.com/en/docs/about-claude/models
  - Google Gemini: https://ai.google.dev/gemini-api/docs/models

## Where Judgment Was Used
- **Task-specific downgrades:** Classification and extraction tasks can safely move down 1–2 tiers with minimal accuracy loss, whereas agentic/multi-step tasks stay conservatively anchored higher unless the user selects "cheapest that works."
- **Fallback routing split:** The routing lever conservatively assumes only a subset of requests are simple enough for Tier 3 fallback rather than routing 100% of traffic.