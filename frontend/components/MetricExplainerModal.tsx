"use client";

import React from "react";

export function MetricExplainerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  const pillars = [
    {
      name: "SEO Authority (0–100 · Verified Telemetry)",
      detail:
        "Evaluates title length (50–60 chars), meta description coverage, single H1 hierarchy, canonical tag validity, internal link density, and Google Lighthouse SEO signals.",
    },
    {
      name: "AEO Answer Score (0–100 · Verified Telemetry)",
      detail:
        "Measures valid Schema.org JSON-LD blocks (Organization, FAQPage, WebSite, SoftwareApplication) and question-led headings designed for direct answer extraction.",
    },
    {
      name: "GEO AI Readiness (0–100 · Verified Telemetry)",
      detail:
        "Checks live availability of /llms.txt, /sitemap.xml, and robots.txt directives for AI crawlers (GPTBot, ClaudeBot, PerplexityBot).",
    },
    {
      name: "Tech & DOM Bugs (0–100 · Verified Telemetry)",
      detail:
        "Penalizes missing mobile viewport tags, HTTPS mixed content, dead '#' anchors, missing image dimensions (CLS), render-blocking scripts, and duplicate DOM IDs.",
    },
    {
      name: "EEAT Trust (0–100 · Verified Telemetry)",
      detail:
        "Verifies HTTPS enforcement, HSTS/CSP security headers, and discoverable About, Contact, and Privacy Policy trust pages.",
    },
    {
      name: "AI Citation Odds (0–100% · AI Modeled Estimate)",
      detail:
        "Analytical simulation of how strongly your entity structure and structured data compete across 4 high-intent buyer prompts. Not a live query to external LLM APIs.",
    },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl border sp-surface p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Transparent Scoring Methodology
            </span>
            <h2 className="text-lg font-black">How SearchPulse AI Calculates Each Score</h2>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-xl border sp-surface-muted text-xs font-semibold hover:border-cyan-400"
          >
            Close
          </button>
        </div>

        <div className="space-y-3">
          {pillars.map((p) => (
            <div key={p.name} className="p-3.5 rounded-2xl border sp-surface-muted space-y-1">
              <div className="text-xs font-bold text-cyan-400">{p.name}</div>
              <p className="text-xs sp-text-muted leading-relaxed">{p.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}