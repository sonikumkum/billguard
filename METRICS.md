# Metrics & Measurement — BillGuard

## North Star Metric
**Qualified High-Savings Reports Shared or Submitted (>$1,000/mo savings)**

Because most teams audit their LLM bill a few times a year, Daily Active Users (DAU) is the wrong metric. BillGuard wins when engineering teams with real spend generate a report they trust enough to share internally (`?w=` link) or request a Meterline quote.

## 3 Input Metrics That Drive It
1. **Report Completion Rate:** % of visitors who finish at least one workload analysis (via AI intake or manual form).
2. **Share Rate (`?w=` Clicks):** % of completed reports where the user copies and shares the report URL.
3. **High-Intent Lead Conversion:** % of >$1,000/month savings reports that convert to an email submission or call booking.

## What We Would Instrument First
- `intake_submitted` (AI vs. manual, success vs. fallback)
- `report_calculated` (total monthly spend, savings bucket: `already_efficient`, `standard`, `meterline_cta`)
- `report_shared` (copy-link click)
- `lead_submitted` (email form submit on >$1,000/mo bucket)

## Pivot Trigger
If **1,000+ completed reports** yield **<2% share rate** or **<1% email/call conversion** among >$1,000/month spenders, the bottleneck is either trust in the math or friction in the next step—at which point we would add CSV usage-log import and live side-by-side prompt spot-checks before expanding top-of-funnel distribution.