"use client";

import React, { useState } from "react";

export function ShareReportModal({
  open,
  onClose,
  auditResult,
}: {
  open: boolean;
  onClose: () => void;
  auditResult: any;
}) {
  const [agencyName, setAgencyName] = useState("ILYVANTA Digital");
  const [agencyTagline, setAgencyTagline] = useState(
    "AI Search, AEO & Technical Growth Intelligence"
  );
  const [accentColor, setAccentColor] = useState("#22D3EE");
  const [publishing, setPublishing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !auditResult) return null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agencyName,
          agencyTagline,
          accentColor,
          result: auditResult,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create share link.");
      const fullLink = `${window.location.origin}${data.sharePath}`;
      setShareUrl(fullLink);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const copyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border sp-surface p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              White-Label Client Delivery
            </span>
            <h3 className="text-sm font-black">Publish Shareable Client Report</h3>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg border sp-surface-muted text-xs"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handlePublish} className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Agency / Brand Header Name
            </label>
            <input
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Subtitle / Positioning Tagline
            </label>
            <input
              value={agencyTagline}
              onChange={(e) => setAgencyTagline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Brand Accent Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-9 w-12 rounded cursor-pointer border sp-surface-muted"
              />
              <input
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border sp-surface-muted text-xs font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={publishing}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-slate-950 font-bold text-xs disabled:opacity-50"
          >
            {publishing ? "Generating Client Link..." : "Generate Shareable Client URL"}
          </button>
        </form>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        {shareUrl && (
          <div className="p-3 rounded-xl border sp-surface-muted space-y-2">
            <div className="text-[11px] font-bold text-emerald-400">
              Live Client Report Ready:
            </div>
            <div className="flex gap-2">
              <input
                readOnly
                value={shareUrl}
                className="flex-1 px-2.5 py-1.5 rounded-lg border sp-surface text-[11px] font-mono"
              />
              <button
                onClick={copyLink}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-bold text-xs"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-[11px] text-cyan-400 hover:underline"
            >
              Open Client Preview in New Tab →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}