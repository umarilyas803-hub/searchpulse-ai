"use client";

import React, { useState } from "react";

export function ScoreEvidencePanel({
  checks = [],
  botPolicy,
}: {
  checks?: Array<{
    pillar: string;
    rule: string;
    passed: boolean;
    pointsEarned: number;
    maxPoints: number;
    evidence: string;
  }>;
  botPolicy?: {
    gptbot?: string;
    claudebot?: string;
    perplexitybot?: string;
    google_extended?: string;
    sitemap_declared?: boolean;
  };
}) {
  const [filterPillar, setFilterPillar] = useState<string>("ALL");

  if (!checks || checks.length === 0) return null;

  const pillars = ["ALL", "SEO", "AEO", "GEO", "Technical", "Content", "EEAT"];
  const visibleChecks =
    filterPillar === "ALL" ? checks : checks.filter((c) => c.pillar === filterPillar);

  return (
    <div className="rounded-2xl border sp-surface p-5 shadow-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
            Deterministic Telemetry Ledger
          </span>
          <h3 className="text-sm font-black">
            Point-by-Point Score Evidence ({checks.filter((c) => c.passed).length}/{checks.length}{" "}
            Checks Passed)
          </h3>
        </div>

        <div className="flex flex-wrap gap-1">
          {pillars.map((p) => (
            <button
              key={p}
              onClick={() => setFilterPillar(p)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                filterPillar === p
                  ? "bg-cyan-500 text-slate-950"
                  : "sp-surface-muted sp-text-muted hover:text-cyan-400"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {botPolicy && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { name: "GPTBot", status: botPolicy.gptbot || "Unspecified" },
            { name: "ClaudeBot", status: botPolicy.claudebot || "Unspecified" },
            { name: "PerplexityBot", status: botPolicy.perplexitybot || "Unspecified" },
            { name: "Google-Extended", status: botPolicy.google_extended || "Unspecified" },
          ].map((bot) => (
            <div key={bot.name} className="p-2.5 rounded-xl border sp-surface-muted flex items-center justify-between text-xs">
              <span className="font-bold">{bot.name}</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  bot.status === "Blocked"
                    ? "bg-rose-500/20 text-rose-400"
                    : bot.status === "Allowed"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-slate-500/15 sp-text-muted"
                }`}
              >
                {bot.status}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
        {visibleChecks.map((chk, idx) => (
          <div
            key={`${chk.pillar}-${idx}`}
            className="p-3 rounded-xl border sp-surface-muted flex items-start justify-between gap-3 text-xs"
          >
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`font-black ${
                    chk.passed ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {chk.passed ? "✓" : "✕"}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">
                  {chk.pillar}
                </span>
                <span className="font-bold truncate">{chk.rule}</span>
              </div>
              <p className="text-[11px] sp-text-muted break-words">{chk.evidence}</p>
            </div>
            <span className="shrink-0 font-mono text-[11px] font-bold">
              {chk.pointsEarned}/{chk.maxPoints}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}