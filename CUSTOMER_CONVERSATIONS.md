# Customer Discovery Notes

## Conversation 1: [Abhirav] — Platform Lead, ICAI
- **Role & Organization:** Managing an enterprise-grade multi-LLM platform at ICAI (multi-department & committee internal deployments)
- **Approx. Monthly LLM Spend:** ~$1,500/month on Anthropic (Claude Sonnet) alone, plus variable spend across OpenAI (GPT models), Google (Gemini Pro), and Perplexity (Search APIs)
- **Direct Quotes:**
  - *"Our Anthropic API expenditure alone has been approximately $1,500 per month, with additional expenditure across other providers, depending on usage."*
  - *"Since our platform serves multiple departments and committees, API cost optimization is a significant concern for us, particularly for RAG-based applications, large-context document processing, and agentic workflows."*
  - *"I'd definitely be interested in exploring your tool, especially its model routing, prompt caching, token optimization, batch processing, and department-wise cost monitoring capabilities."*
- **Most Surprising Thing They Said:** Even at enterprise scale with multiple active LLM providers, high-volume workloads like RAG and large-context document processing are still running heavily on mid-to-frontier models (Claude Sonnet, Gemini Pro, GPT) without systematic cross-department cost monitoring or automated caching/batch splits.
- **What It Changed in BillGuard:** Validated keeping **multi-line workload entry** (so separate departments/workflows can be audited side by side) and surfacing the **Meterline >$1,000/month CTA** prominently—since a single provider line ($1,500/mo on Anthropic) already crosses that threshold. It also highlights **department-wise cost monitoring** and **Perplexity/Search API support** as strong post-MVP roadmap items.

## Additional Outreach Summary (Confidentiality & Disclosure Gap)
- I reached out to additional developers and technical peers who use LLM APIs (OpenAI, Gemini, Claude) for quick feedback.
- Most declined to disclose their exact monthly API expenditure due to internal company confidentiality, or did not respond in time before the submission window closed.
- Rather than inventing placeholder interviews or estimated spend figures, this document includes only the verified feedback received.

## Key Takeaway for Product
- Spend disclosure is a real friction point even in casual interviews—which directly reinforces why BillGuard requires **no login**, stores workload state locally in the browser (`localStorage`), and allows users to test cost optimizations anonymously.