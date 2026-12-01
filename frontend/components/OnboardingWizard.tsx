"use client";

import React, { useState } from "react";

interface OnboardingWizardProps {
  open: boolean;
  onDismiss: () => void;
  onComplete: (config: { url: string; competitor: string; niche: string }) => void;
}

export function OnboardingWizard({ open, onDismiss, onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [url, setUrl] = useState("https://umarilyas803-hub.github.io/");
  const [niche, setNiche] = useState("Full-Stack Web & AI Automation");
  const [competitor, setCompetitor] = useState("https://linear.app");

  if (!open) return null;

  return (
    <div className="p-5 sm:p-6 rounded-3xl border border-cyan-500/40 sp-surface shadow-xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
            Guided Quick-Start · Step {step} of 3
          </span>
          <h2 className="text-base sm:text-lg font-black">
            {step === 1 && "1. Enter Your Primary Website & Niche"}
            {step === 2 && "2. Add a Live Competitor Benchmark (Optional)"}
            {step === 3 && "3. Launch Your 5-Agent Swarm Audit"}
          </h2>
        </div>
        <button
          onClick={onDismiss}
          className="px-3 py-1 rounded-xl border sp-surface-muted text-xs sp-text-muted hover:text-cyan-400"
        >
          Dismiss
        </button>
      </div>

      {step === 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Website URL
            </label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://yoursite.com"
              className="w-full px-3.5 py-2.5 rounded-xl border sp-surface-muted text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Commercial Category / Niche
            </label>
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. B2B SaaS, Hospitality, E-Commerce"
              className="w-full px-3.5 py-2.5 rounded-xl border sp-surface-muted text-xs"
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold sp-text-muted">
            Competitor URL for Head-to-Head Crawl (leave blank for industry radar)
          </label>
          <input
            value={competitor}
            onChange={(e) => setCompetitor(e.target.value)}
            placeholder="https://competitor.com"
            className="w-full px-3.5 py-2.5 rounded-xl border sp-surface-muted text-xs"
          />
        </div>
      )}

      {step === 3 && (
        <div className="p-3.5 rounded-2xl border sp-surface-muted text-xs space-y-1">
          <div>
            <span className="sp-text-muted">Target:</span> <strong>{url}</strong>
          </div>
          <div>
            <span className="sp-text-muted">Niche:</span> <strong>{niche}</strong>
          </div>
          <div>
            <span className="sp-text-muted">Competitor:</span>{" "}
            <strong>{competitor || "Auto Industry Radar (AI Estimated)"}</strong>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <span
              key={s}
              className={`h-2 w-8 rounded-full ${
                s <= step ? "bg-cyan-400" : "bg-slate-600/40"
              }`}
            />
          ))}
        </div>

        <div className="flex gap-2">
          {step > 1 && (
            <button
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="px-4 py-2 rounded-xl border sp-surface-muted text-xs font-semibold"
            >
              Back
            </button>
          )}
          {step < 3 ? (
            <button
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold"
            >
              Continue
            </button>
          ) : (
            <button
              onClick={() => onComplete({ url, competitor, niche })}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-slate-950 text-xs font-bold"
            >
              Run Guided Audit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}