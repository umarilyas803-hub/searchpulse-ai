"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { SharedAuditReport } from "../../api/v1/reports/route";

function SharedReportContent() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<SharedAuditReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    (async () => {
      try {
        const res = await fetch(
          `/api/v1/reports?id=${encodeURIComponent(params.id)}`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Report unavailable.");
        setReport(data.report);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [params?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080B14] text-slate-200 flex items-center justify-center text-sm">
        Loading Client Audit Report...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-[#080B14] text-slate-200 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-lg font-bold text-rose-400">Report Not Found</h1>
        <p className="text-xs text-slate-400">
          {error || "This link may have expired."}
        </p>
        <a
          href="/"
          className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
        >
          Open SearchPulse Workspace
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080B14] text-slate-100 py-8 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* White-Label Agency Header */}
        <header className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div
              className="text-xs font-extrabold uppercase tracking-widest"
              style={{ color: report.accentColor }}
            >
              {report.agencyName}
            </div>
            <h1 className="text-xl sm:text-2xl font-black mt-1">
              AI Search & Technical Growth Audit: {report.domain}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {report.agencyTagline} · Niche: {report.niche} · Generated{" "}
              {new Date(report.createdAt).toLocaleDateString()}
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print px-4 py-2 rounded-xl text-xs font-bold text-slate-950"
            style={{ backgroundColor: report.accentColor }}
          >
            Download / Print PDF
          </button>
        </header>

        {/* Score Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: "SEO", val: report.scores.seo },
            { label: "AEO", val: report.scores.aeo },
            { label: "GEO", val: report.scores.geo },
            { label: "Technical", val: report.scores.technical },
            { label: "Content", val: report.scores.content },
            { label: "EEAT", val: report.scores.eeat },
            { label: "AI Odds", val: `${report.scores.aiCitationProbability}%` },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-center"
            >
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                {item.label}
              </div>
              <div
                className="text-2xl font-black mt-1"
                style={{ color: report.accentColor }}
              >
                {item.val}
              </div>
            </div>
          ))}
        </section>

        {/* Executive Summary */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-2">
          <h2
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: report.accentColor }}
          >
            Executive Diagnosis
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            {report.executiveSummary}
          </p>
        </section>

        {/* Detected Technical & DOM Faults */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-rose-400">
            Priority Technical & DOM Findings ({report.bugs.length})
          </h2>
          {report.bugs.length === 0 ? (
            <p className="text-xs text-emerald-400">
              No critical DOM or layout faults detected.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.bugs.map((b, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{b.type}</span>
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 text-[10px]">
                      {b.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{b.detail}</p>
                  <p className="text-[11px] text-emerald-400 font-mono">
                    Fix: {b.fix}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Copy Rewrites & 3-Week Action Plan */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
            <h2
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: report.accentColor }}
            >
              Recommended Metadata & H1 Upgrades
            </h2>
            {report.rewrites.map((rw, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 space-y-1 text-xs"
              >
                <div className="font-bold text-purple-400">{rw.element}</div>
                <div className="text-slate-500 line-through">{rw.current_text}</div>
                <div className="text-emerald-400 font-semibold">
                  {rw.optimized_text}
                </div>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              3-Week Execution Roadmap
            </h2>
            {report.roadmap.map((rm, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/60 space-y-1 text-xs"
              >
                <div className="font-bold" style={{ color: report.accentColor }}>
                  {rm.week}: {rm.action_title}
                </div>
                <p className="text-slate-400">{rm.implementation_details}</p>
                <p className="text-[11px] text-emerald-400">
                  Impact: {rm.expected_impact}
                </p>
              </div>
            ))}
          </section>
        </div>

        <footer className="text-center text-[11px] text-slate-500 pt-2">
          Prepared by {report.agencyName} · Powered by SearchPulse AI Engine
        </footer>
      </div>
    </div>
  );
}

export default function PublicSharedReportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080B14] text-slate-200 flex items-center justify-center text-sm">
          Loading Client Audit Report...
        </div>
      }
    >
      <SharedReportContent />
    </Suspense>
  );
}