"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Sparkles,
  Plus,
  Trash2,
  Share2,
  Check,
  AlertCircle,
  TrendingDown,
  Zap,
} from "lucide-react";
import {
  MODELS,
  QualityRequirement,
  TaskType,
} from "@/lib/models";
import {
  analyzeWorkload,
  WorkloadLine,
} from "@/lib/costEngine";

const STORAGE_KEY = "billguard_workloads_v1";

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "line-1",
    label: "Customer Support Bot",
    modelId: "gpt-4o",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityReq: "good_enough",
    repeatedPrefixShare: 0.5,
    batchEligibleShare: 0.1,
  },
];

function formatUsd(val: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: val < 10 ? 2 : 0,
  }).format(val);
}

export default function HomePage() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [intakeText, setIntakeText] = useState("");
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [intakeNote, setIntakeNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [leadEmail, setLeadEmail] = useState("");
  const [leadSaved, setLeadSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Load from URL param or localStorage on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const shared = params.get("w");
      if (shared) {
        const decoded = JSON.parse(atob(shared)) as WorkloadLine[];
        if (Array.isArray(decoded) && decoded.length > 0) {
          setLines(decoded);
          setHydrated(true);
          return;
        }
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WorkloadLine[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLines(parsed);
        }
      }
    } catch {
      // Fallback safely to defaults
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage quota errors
    }
  }, [lines, hydrated]);

  const report = useMemo(() => {
    try {
      return analyzeWorkload(lines);
    } catch {
      return null;
    }
  }, [lines]);

  const chartData = useMemo(() => {
    if (!report) return [];
    return [
      { name: "Current", value: Math.round(report.totalCurrentMonthly), color: "#94a3b8" },
      { name: "Downgrade", value: Math.round(report.totalLevers.downgrade), color: "#3b82f6" },
      { name: "Caching", value: Math.round(report.totalLevers.caching), color: "#06b6d4" },
      { name: "Batch", value: Math.round(report.totalLevers.batch), color: "#8b5cf6" },
      { name: "Routing", value: Math.round(report.totalLevers.routing), color: "#f59e0b" },
      { name: "Meterline -20%", value: Math.round(report.totalLevers.committedCapacity), color: "#10b981" },
      { name: "Optimized", value: Math.round(report.totalOptimizedMonthly), color: "#0f172a" },
    ];
  }, [report]);

  async function handleAiIntake(e: React.FormEvent) {
    e.preventDefault();
    if (!intakeText.trim()) return;
    setIntakeLoading(true);
    setIntakeError(null);
    setIntakeNote(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: intakeText }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        setIntakeError(json?.error ?? "AI intake unavailable. Please use the manual form below.");
        return;
      }

      const incoming = (json.data?.lines ?? []).map(
        (l: Omit<WorkloadLine, "id">, idx: number) => ({
          id: `ai-${Date.now()}-${idx}`,
          label: l.label,
          modelId: l.modelId,
          requestsPerMonth: l.requestsPerMonth,
          avgInputTokens: l.avgInputTokens,
          avgOutputTokens: l.avgOutputTokens,
          taskType: l.taskType,
          qualityReq: l.qualityReq,
          repeatedPrefixShare: l.repeatedPrefixShare,
          batchEligibleShare: l.batchEligibleShare,
        })
      );

      if (incoming.length > 0) {
        setLines(incoming);
        setIntakeNote(json.data?.notes ?? "Parsed your workload below. Review and tweak any field.");
      }
    } catch {
      setIntakeError("Network error. Falling back to the manual form below.");
    } finally {
      setIntakeLoading(false);
    }
  }

  function updateLine<K extends keyof WorkloadLine>(
    id: string,
    field: K,
    value: WorkloadLine[K]
  ) {
    setLines((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: `Workload ${prev.length + 1}`,
        modelId: "claude-3-5-sonnet",
        requestsPerMonth: 50_000,
        avgInputTokens: 800,
        avgOutputTokens: 300,
        taskType: "summarisation",
        qualityReq: "good_enough",
        repeatedPrefixShare: 0.3,
        batchEligibleShare: 0.2,
      },
    ]);
  }

  function removeLine(id: string) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleShare() {
    try {
      const encoded = btoa(JSON.stringify(lines));
      const url = `${window.location.origin}${window.location.pathname}?w=${encodeURIComponent(encoded)}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leadEmail.trim()) return;
    setLeadSaved(true);
    setLeadEmail("");
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">BillGuard</h1>
              <p className="text-xs text-slate-500">Deterministic LLM Cost Optimizer</p>
            </div>
          </div>
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
            {copied ? "Link Copied" : "Share Report"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        {/* Hero + Plain-English AI Intake */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-indigo-600">
            <Sparkles className="h-4 w-4" />
            <span>Plain-English AI Intake</span>
          </div>
          <h2 className="mb-1 text-2xl font-bold tracking-tight">
            See exactly how much you can cut from your LLM bill
          </h2>
          <p className="mb-4 text-sm text-slate-600">
            Describe your workload in plain English, or edit the rows manually below. All math is 100% deterministic—no double-counting.
          </p>

          <form onSubmit={handleAiIntake} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={intakeText}
              onChange={(e) => setIntakeText(e.target.value)}
              placeholder='e.g. "100k GPT-4o chat requests/month with 1000 input tokens and a long repeated system prompt"'
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={intakeLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {intakeLoading ? "Parsing..." : "Auto-Fill"}
            </button>
          </form>

          {intakeError && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{intakeError}</span>
            </div>
          )}
          {intakeNote && (
            <p className="mt-3 text-xs font-medium text-emerald-700">{intakeNote}</p>
          )}
        </section>

        {/* Summary KPI Cards + Chart */}
        {report && (
          <section className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-1">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Current Monthly Spend
                </p>
                <p className="mt-1 text-3xl font-bold text-slate-900">
                  {formatUsd(report.totalCurrentMonthly)}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
                    Optimized Monthly Spend
                  </p>
                  <TrendingDown className="h-4 w-4 text-emerald-700" />
                </div>
                <p className="mt-1 text-3xl font-bold text-emerald-900">
                  {formatUsd(report.totalOptimizedMonthly)}
                </p>
                <p className="mt-2 text-xs font-medium text-emerald-800">
                  Save {formatUsd(report.totalMonthlySavings)}/mo ({formatUsd(report.totalAnnualSavings)}/yr)
                </p>
              </div>

              {/* Recommendation Bucket / CTA */}
              {report.recommendationBucket === "meterline_cta" && (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-indigo-950">
                    High Savings Detected (&gt;$1,000/mo)
                  </h3>
                  <p className="mt-1 text-xs text-indigo-800">
                    Your workload qualifies for Meterline committed capacity (-20% on optimized spend).
                  </p>
                  {leadSaved ? (
                    <p className="mt-3 text-xs font-semibold text-emerald-700">
                      Thanks! We&apos;ll send your custom Meterline savings sheet.
                    </p>
                  ) : (
                    <form onSubmit={handleLeadSubmit} className="mt-3 flex gap-2">
                      <input
                        type="email"
                        required
                        value={leadEmail}
                        onChange={(e) => setLeadEmail(e.target.value)}
                        placeholder="work@company.com"
                        className="flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                      >
                        Get Quote
                      </button>
                    </form>
                  )}
                </div>
              )}

              {report.recommendationBucket === "already_efficient" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900">Already Efficient</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Estimated savings are under $50/month. Your current setup is already close to optimal.
                  </p>
                </div>
              )}
            </div>

            {/* Recharts Bar Chart */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <h3 className="mb-1 text-sm font-bold text-slate-900">
                Sequential Savings Breakdown (USD / month)
              </h3>
              <p className="mb-4 text-xs text-slate-500">
                Levers apply sequentially: Downgrade → Caching → Batch → Routing → Meterline 20% discount.
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => formatUsd(Number(v ?? 0))} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        )}

        {/* Workload Input Lines */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Workloads</h3>
            <button
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Workload
            </button>
          </div>

          <div className="space-y-4">
            {lines.map((line) => {
              const analysis = report?.lines.find((a) => a.line.id === line.id);
              return (
                <div
                  key={line.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={line.label}
                      onChange={(e) => updateLine(line.id, "label", e.target.value)}
                      className="w-full max-w-xs rounded-lg border border-transparent px-2 py-1 text-base font-semibold hover:border-slate-200 focus:border-slate-400 focus:outline-none"
                    />
                    {lines.length > 1 && (
                      <button
                        onClick={() => removeLine(line.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Remove workload"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">Current Model</span>
                      <select
                        value={line.modelId}
                        onChange={(e) => updateLine(line.id, "modelId", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        {MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.provider})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">Task Type</span>
                      <select
                        value={line.taskType}
                        onChange={(e) =>
                          updateLine(line.id, "taskType", e.target.value as TaskType)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        <option value="chat">Chat</option>
                        <option value="classification">Classification / Extraction</option>
                        <option value="summarisation">Summarisation</option>
                        <option value="code">Code Generation</option>
                        <option value="rag">RAG / Q&amp;A</option>
                        <option value="agentic">Agentic / Multi-step</option>
                      </select>
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">Quality Bar</span>
                      <select
                        value={line.qualityReq}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            "qualityReq",
                            e.target.value as QualityRequirement
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        <option value="frontier">Frontier only (Tier 1)</option>
                        <option value="good_enough">Good enough (Tier 2+)</option>
                        <option value="cheapest">Cheapest that works (Tier 3)</option>
                      </select>
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">
                        Requests / Month
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={line.requestsPerMonth}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            "requestsPerMonth",
                            Math.max(1, Number(e.target.value) || 0)
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">
                        Avg Input Tokens
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={line.avgInputTokens}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            "avgInputTokens",
                            Math.max(1, Number(e.target.value) || 0)
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">
                        Avg Output Tokens
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={line.avgOutputTokens}
                        onChange={(e) =>
                          updateLine(
                            line.id,
                            "avgOutputTokens",
                            Math.max(1, Number(e.target.value) || 0)
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">
                        Repeated Prefix ({Math.round(line.repeatedPrefixShare * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={line.repeatedPrefixShare}
                        onChange={(e) =>
                          updateLine(line.id, "repeatedPrefixShare", Number(e.target.value))
                        }
                        className="mt-2 w-full"
                      />
                    </label>

                    <label className="block text-xs">
                      <span className="mb-1 block font-medium text-slate-600">
                        Batch Eligible ({Math.round(line.batchEligibleShare * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={line.batchEligibleShare}
                        onChange={(e) =>
                          updateLine(line.id, "batchEligibleShare", Number(e.target.value))
                        }
                        className="mt-2 w-full"
                      />
                    </label>
                  </div>

                  {/* Line-level recommendation */}
                  {analysis && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <strong>Recommended:</strong> {analysis.recommendedModel.name} (saves{" "}
                          <strong className="text-emerald-700">
                            {formatUsd(analysis.totalMonthlySavings)}/mo
                          </strong>
                          )
                        </span>
                        <span className="text-slate-500">
                          {formatUsd(analysis.currentMonthlyCost)} →{" "}
                          {formatUsd(analysis.finalOptimizedCost)}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{analysis.reason}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}