import { NextRequest, NextResponse } from "next/server";
import { parseIntakeJson } from "@/lib/intakeSchema";
import { MODELS } from "@/lib/models";

const MAX_INPUT_LENGTH = 1500;
const MAX_REQUESTS_PER_IP_PER_HOUR = 15;
const DAILY_SPEND_CAP_USD = 5.0;
// Conservative upper-bound estimate per Gemini Flash / GPT-4o-mini intake call
const ESTIMATED_COST_PER_CALL_USD = 0.002;

const ipBuckets = new Map<string, { count: number; resetAt: number }>();
let dailySpendUsd = 0;
let spendResetDay = new Date().toISOString().slice(0, 10);

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_IP_PER_HOUR) {
    return false;
  }
  entry.count += 1;
  return true;
}

function checkDailySpendCap(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== spendResetDay) {
    spendResetDay = today;
    dailySpendUsd = 0;
  }
  if (dailySpendUsd + ESTIMATED_COST_PER_CALL_USD > DAILY_SPEND_CAP_USD) {
    return false;
  }
  dailySpendUsd += ESTIMATED_COST_PER_CALL_USD;
  return true;
}

const SYSTEM_PROMPT = `You convert plain-English LLM workload descriptions into strict JSON for BillGuard.
Only use modelId values from this exact list: ${MODELS.map((m) => m.id).join(", ")}.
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
If a user does not specify token counts, infer sensible defaults (e.g. long system prompt -> repeatedPrefixShare 0.5-0.7) and list those field names in inferredFields.`;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { text?: unknown };
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return NextResponse.json(
        { error: "Please describe your workload first.", fallback: true },
        { status: 400 }
      );
    }

    if (text.length > MAX_INPUT_LENGTH) {
      return NextResponse.json(
        {
          error: `Description is too long (max ${MAX_INPUT_LENGTH} characters).`,
          fallback: true,
        },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        {
          error: "Too many AI intake requests from your IP. Please use the manual form below.",
          fallback: true,
        },
        { status: 429 }
      );
    }

    if (!checkDailySpendCap()) {
      return NextResponse.json(
        {
          error: "Daily AI intake budget ($5/day cap) reached. Manual form is still available.",
          fallback: true,
        },
        { status: 503 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "AI intake is currently unavailable. Please enter your workload manually below.",
          fallback: true,
        },
        { status: 503 }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const geminiRes = await fetch(
        `[https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=$](https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=$){apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: [{ text }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      clearTimeout(timeout);

      if (!geminiRes.ok) {
        return NextResponse.json(
          {
            error: "AI service returned an error. Please use the manual form below.",
            fallback: true,
          },
          { status: 502 }
        );
      }

      const data = await geminiRes.json();
      const rawText =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

      const validated = parseIntakeJson(rawText);
      return NextResponse.json({ ok: true, data: validated });
    } catch {
      clearTimeout(timeout);
      return NextResponse.json(
        {
          error: "Could not parse your workload automatically. Falling back to the manual form.",
          fallback: true,
        },
        { status: 422 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload.", fallback: true },
      { status: 400 }
    );
  }
}