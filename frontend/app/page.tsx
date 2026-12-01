"use client";

import React, { useState, useEffect, useRef } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface SavedScan {
  id: string;
  target_url: string;
  domain: string;
  niche: string;
  seo_score: number;
  aeo_score: number;
  geo_score: number;
  timestamp: string;
  fullResult: any;
}

function Tilt3DCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState("perspective(1000px) rotateX(0deg) rotateY(0deg)");
  const [glow, setGlow] = useState("50% 50%");

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 10;
    const rotateX = ((y / rect.height) - 0.5) * -10;
    setTransform(`perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.01,1.01,1.01)`);
    setGlow(`${Math.round((x / rect.width) * 100)}% ${Math.round((y / rect.height) * 100)}%`);
  };

  const handleMouseLeave = () => {
    setTransform("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)");
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
        backgroundImage: `radial-gradient(circle at ${glow}, rgba(56, 189, 248, 0.12), transparent 60%)`,
      }}
      className={`rounded-2xl border border-slate-800/80 bg-slate-900/70 backdrop-blur-xl shadow-2xl ${className}`}
    >
      {children}
    </div>
  );
}

export default function SearchPulseEnterprise() {
  const [url, setUrl] = useState("https://umarilyas803-hub.github.io/");
  const [niche, setNiche] = useState("Full-Stack Web & AI Automation");
  const [loading, setLoading] = useState(false);
  const [activeNode, setActiveNode] = useState<string>("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<SavedScan[]>([]);
  const [activeTab, setActiveTab] = useState<"forensics" | "crawl" | "citations" | "artifacts" | "roadmap">("forensics");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("searchpulse_v5_history");
      if (stored) setHistory(JSON.parse(stored));
    } catch {}
  }, []);

  const persistScan = (res: any) => {
    try {
      const entry: SavedScan = {
        id: Date.now().toString(),
        target_url: res.target_url,
        domain: res.scraped_data?.domain || res.target_url,
        niche: res.audit_report?.detected_niche || "General",
        seo_score: res.audit_report?.seo_score || 0,
        aeo_score: res.audit_report?.aeo_score || 0,
        geo_score: res.audit_report?.geo_score || 0,
        timestamp: new Date().toLocaleTimeString(),
        fullResult: res,
      };
      const updated = [entry, ...history.filter((h) => h.target_url !== entry.target_url)].slice(0, 8);
      setHistory(updated);
      localStorage.setItem("searchpulse_v5_history", JSON.stringify(updated));
    } catch {}
  };

  const runAutonomousAudit = async (overrideUrl?: string, overrideNiche?: string) => {
    const scanUrl = overrideUrl || url;
    const scanNiche = overrideNiche !== undefined ? overrideNiche : niche;
    if (!scanUrl.trim()) return;

    setLoading(true);
    setError(null);
    setLogs([]);
    setActiveNode("recon");

    try {
      const response = await fetch(`${API_BASE}/api/audit/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_url: scanUrl, target_niche: scanNiche }),
      });

      if (!response.body) throw new Error("Streaming connection unavailable.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const evt = JSON.parse(part.slice(6));
          if (evt.type === "progress") {
            setActiveNode(evt.node);
            setLogs(evt.logs || []);
          } else if (evt.type === "complete") {
            setResult(evt.result);
            setLogs(evt.result.logs || []);
            setActiveNode("done");
            persistScan(evt.result);
          } else if (evt.type === "error") {
            setError(evt.message);
            setActiveNode("error");
          }
        }
      }
    } catch (e: any) {
      setError(e.message || "Execution failed.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const exportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `searchpulse-audit-${result.scraped_data?.domain || "report"}.json`;
    a.click();
  };

  const nodes = [
    { id: "recon", step: "01", title: "Multi-Page Crawler", sub: "DOM, Subpages & Lighthouse" },
    { id: "auditor", step: "02", title: "Forensic Auditor", sub: "SEO / AEO / GEO Scoring" },
    { id: "visibility", step: "03", title: "AI Citation Engine", sub: "Buyer Prompt Simulation" },
    { id: "strategist", step: "04", title: "Schema & Code Gen", sub: "JSON-LD, /llms.txt & Plan" },
    { id: "critic", step: "05", title: "Critic Reflection", sub: "Autonomous Quality Gate" },
  ];

  const forensics = result?.scraped_data?.forensics;
  const lighthouse = result?.scraped_data?.lighthouse;
  const security = result?.scraped_data?.seo_signals?.security_headers;

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 selection:bg-cyan-500/30 relative overflow-x-hidden">
      {/* 3D Ambient Spatial Grid Background */}
      <div
        className="pointer-events-none fixed inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.12) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at center, black 40%, transparent 85%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Top Command Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-700 p-[1px] shadow-lg shadow-cyan-500/20">
              <div className="h-full w-full rounded-2xl bg-slate-950 flex items-center justify-center font-black text-cyan-400 text-lg">
                SP
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-white">SearchPulse AI</h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Enterprise v5.0 Agentic
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400">
                Autonomous Multi-Page Crawler · 5-Agent Reasoning Graph · Forensic SEO, AEO & GEO Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {result && (
              <button
                onClick={exportJson}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 transition"
              >
                Export Forensic JSON
              </button>
            )}
            <div className="px-3.5 py-2 rounded-xl text-xs font-medium bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              5-Agent Autonomous Graph Online
            </div>
          </div>
        </header>

        {/* Control Deck + Saved History */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Tilt3DCard className="lg:col-span-2 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Autonomous Mission Control
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Portfolio Demo", u: "https://umarilyas803-hub.github.io/", n: "Web & AI Automation" },
                  { label: "Linear SaaS", u: "https://linear.app", n: "Product Management SaaS" },
                  { label: "Vercel Cloud", u: "https://vercel.com", n: "Frontend Cloud Infrastructure" },
                ].map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setUrl(p.u);
                      setNiche(p.n);
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700/70 transition"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Target Domain URL
                </label>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Industry / Commercial Niche
                </label>
                <input
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="e.g. AI Automation Agency, Fintech SaaS"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <p className="text-xs text-slate-400">
                Crawls homepage + internal subpages, Lighthouse Core Web Vitals, link graph & generates production JSON-LD / llms.txt.
              </p>
              <button
                onClick={() => runAutonomousAudit()}
                disabled={loading}
                className="px-6 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:brightness-110 disabled:opacity-50 text-white shadow-lg shadow-cyan-500/25 transition"
              >
                {loading ? "Executing 5-Agent Graph..." : "Launch Autonomous Audit"}
              </button>
            </div>
          </Tilt3DCard>

          {/* Persistent Audit History */}
          <Tilt3DCard className="p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
                Saved Forensic Audits ({history.length})
              </h2>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  No saved audits yet. Run your first autonomous multi-page scan to store full forensic snapshots locally.
                </p>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setResult(item.fullResult)}
                      className="w-full text-left p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800 flex items-center justify-between transition"
                    >
                      <div className="truncate pr-2">
                        <div className="text-xs font-semibold text-slate-200 truncate">{item.domain}</div>
                        <div className="text-[11px] text-slate-500">{item.timestamp}</div>
                      </div>
                      <div className="flex gap-1.5 text-[11px] font-bold shrink-0">
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">S:{item.seo_score}</span>
                        <span className="px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300">A:{item.aeo_score}</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">G:{item.geo_score}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400">
              Critic Gate + Auto-Model Fallback Active
            </div>
          </Tilt3DCard>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-mono">
            <strong>Autonomous Pipeline Alert:</strong> {error}
          </div>
        )}

        {/* 5-Agent Live Neural Pipeline */}
        <Tilt3DCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Live 5-Agent Autonomous Pipeline
            </span>
            <span className="text-xs text-slate-400">
              {loading ? "Agents executing sequentially..." : activeNode === "done" ? "Critic Gate Approved" : "Standby"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {nodes.map((n) => {
              const isCurrent = activeNode === n.id;
              const isDone = activeNode === "done";
              return (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-xl border transition ${
                    isCurrent
                      ? "bg-cyan-500/15 border-cyan-400 shadow-lg shadow-cyan-500/15"
                      : isDone
                      ? "bg-emerald-500/10 border-emerald-500/30"
                      : "bg-slate-950/70 border-slate-800"
                  }`}
                >
                  <div className="text-[10px] font-bold text-cyan-400">AGENT {n.step}</div>
                  <div className="text-xs font-bold text-white mt-0.5">{n.title}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{n.sub}</div>
                </div>
              );
            })}
          </div>

          {logs.length > 0 && (
            <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 font-mono text-xs text-slate-300 space-y-1 max-h-36 overflow-y-auto">
              {logs.map((l, idx) => (
                <div key={idx} className="leading-relaxed">
                  <span className="text-cyan-400 mr-2">&gt;</span>
                  {l}
                </div>
              ))}
            </div>
          )}
        </Tilt3DCard>

        {/* Full Enterprise Report View */}
        {result && (
          <div className="space-y-6">
            {/* 5 Spatial Score Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: "SEO Authority", val: result.audit_report?.seo_score, color: "text-cyan-400" },
                { label: "AEO Answer Score", val: result.audit_report?.aeo_score, color: "text-purple-400" },
                { label: "GEO AI Readiness", val: result.audit_report?.geo_score, color: "text-emerald-400" },
                { label: "Technical Health", val: result.audit_report?.technical_score ?? 80, color: "text-amber-400" },
                {
                  label: "AI Citation Odds",
                  val: `${result.visibility_report?.ai_citation_probability ?? 0}%`,
                  color: "text-pink-400",
                },
              ].map((m) => (
                <Tilt3DCard key={m.label} className="p-5 text-center">
                  <div className="text-xs uppercase tracking-wider text-slate-400">{m.label}</div>
                  <div className={`text-3xl font-black mt-2 ${m.color}`}>{m.val ?? 0}</div>
                </Tilt3DCard>
              ))}
            </div>

            {/* Executive Summary + Critic Gate Verdict */}
            <Tilt3DCard className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Executive Diagnosis · Niche: {result.audit_report?.detected_niche}
                </span>
                <span className="px-3 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {result.critique_feedback}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{result.audit_report?.executive_summary}</p>
            </Tilt3DCard>

            {/* Interactive Deep Analysis Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
              {[
                { id: "forensics", label: "Deep On-Page & Lighthouse Forensics" },
                { id: "crawl", label: `Multi-Page Crawl (${result.scraped_data?.crawled_pages?.length || 1} Pages)` },
                { id: "citations", label: "AI Citation Sim & Competitor Matrix" },
                { id: "artifacts", label: "Production Code (JSON-LD & /llms.txt)" },
                { id: "roadmap", label: "3-Week Execution Roadmap" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === t.id
                      ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20"
                      : "bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: Deep Forensics */}
            {activeTab === "forensics" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    DOM, Headings & Link Architecture
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Title Length</span>
                      <span className="font-semibold">{forensics?.title_length} chars</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Meta Description</span>
                      <span className="font-semibold">{forensics?.meta_length} chars</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Heading Tree</span>
                      <span className="font-semibold">
                        H1: {forensics?.h1_count} · H2: {forensics?.h2_count} · H3: {forensics?.h3_count}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Word Count</span>
                      <span className="font-semibold">{forensics?.word_count} words</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Internal / External Links</span>
                      <span className="font-semibold">
                        {forensics?.internal_links} int / {forensics?.external_links} ext
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-800">
                      <span className="text-slate-400">Images Missing Alt</span>
                      <span className="font-semibold text-amber-300">
                        {forensics?.images_missing_alt} / {forensics?.total_images}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">Canonical / Sitemap / llms.txt</span>
                      <span className="font-semibold">
                        {forensics?.has_canonical ? "Yes" : "No"} · {forensics?.has_sitemap_xml ? "Yes" : "No"} ·{" "}
                        {result.scraped_data?.geo_signals?.has_llms_txt ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </Tilt3DCard>

                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    Google Lighthouse & Security Headers
                  </h3>
                  {lighthouse?.available ? (
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">Performance</div>
                        <div className="text-lg font-bold text-cyan-300">{lighthouse.performance}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">Lighthouse SEO</div>
                        <div className="text-lg font-bold text-emerald-300">{lighthouse.seo}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">LCP / FCP</div>
                        <div className="font-semibold text-slate-200">
                          {lighthouse.lcp} / {lighthouse.fcp}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">CLS / TBT</div>
                        <div className="font-semibold text-slate-200">
                          {lighthouse.cls} / {lighthouse.tbt}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      Direct DOM latency: {result.scraped_data?.seo_signals?.latency_ms}ms (Lighthouse rate-limited on target).
                    </p>
                  )}

                  <div className="pt-2 space-y-1.5 text-xs">
                    <div className="text-slate-400 font-semibold">Security Headers:</div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { k: "HTTPS", ok: security?.https },
                        { k: "HSTS", ok: security?.hsts },
                        { k: "CSP", ok: security?.csp },
                        { k: "X-Frame", ok: security?.x_frame },
                      ].map((h) => (
                        <span
                          key={h.k}
                          className={`px-2.5 py-1 rounded-lg border ${
                            h.ok
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                          }`}
                        >
                          {h.k}: {h.ok ? "Pass" : "Missing"}
                        </span>
                      ))}
                    </div>
                  </div>
                </Tilt3DCard>

                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                    Prioritized Forensic Issues
                  </h3>
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {(result.audit_report?.issues || []).map((iss: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-cyan-300">{iss.category}</span>
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">{iss.severity}</span>
                        </div>
                        <div className="text-xs font-semibold text-white">{iss.finding}</div>
                        <div className="text-[11px] text-slate-400">Fix: {iss.fix}</div>
                      </div>
                    ))}
                  </div>
                </Tilt3DCard>
              </div>
            )}

            {/* TAB 2: Multi-Page Crawl */}
            {activeTab === "crawl" && (
              <Tilt3DCard className="p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Autonomous Multi-Page Crawl Matrix
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-4">Crawled URL</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Words</th>
                        <th className="py-2 pr-4">Title</th>
                        <th className="py-2">Detected Issues</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(result.scraped_data?.crawled_pages || []).map((p: any, idx: number) => (
                        <tr key={idx} className="border-b border-slate-800/60">
                          <td className="py-3 pr-4 font-mono text-cyan-300">{p.url}</td>
                          <td className="py-3 pr-4">{p.status_code}</td>
                          <td className="py-3 pr-4">{p.word_count}</td>
                          <td className="py-3 pr-4 max-w-xs truncate">{p.title || "Missing"}</td>
                          <td className="py-3 text-amber-300">{(p.issues || []).join(", ") || "Clean"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Tilt3DCard>
            )}

            {/* TAB 3: AI Citation & Competitors */}
            {activeTab === "citations" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    Buyer Prompt AI Citation Simulations
                  </h3>
                  {(result.visibility_report?.prompt_simulations || []).map((sim: any, idx: number) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                      <div className="text-xs font-bold text-white">&ldquo;{sim.buyer_prompt}&rdquo;</div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={sim.brand_mentioned ? "text-emerald-400" : "text-rose-400"}>
                          {sim.brand_mentioned ? "Brand Cited" : "Not Cited"} · Winner: {sim.likely_winner}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{sim.win_strategy}</p>
                    </div>
                  ))}
                </Tilt3DCard>

                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Competitive Intelligence Matrix
                  </h3>
                  {(result.audit_report?.competitors || []).map((c: any, idx: number) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{c.competitor_name}</span>
                        <span className="text-[11px] text-cyan-300">
                          SEO {c.estimated_seo_score} · AEO {c.estimated_aeo_score} · GEO {c.estimated_geo_score}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">Edge: {c.strength_summary}</p>
                      <p className="text-[11px] text-emerald-300">Wedge: {c.opportunity_gap}</p>
                    </div>
                  ))}
                </Tilt3DCard>
              </div>
            )}

            {/* TAB 4: Production Code Artifacts */}
            {activeTab === "artifacts" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {[
                  { key: "llms", title: "Generated /llms.txt", code: result.strategy_report?.generated_llms_txt },
                  { key: "jsonld", title: "Schema.org JSON-LD", code: result.strategy_report?.generated_json_ld },
                  { key: "robots", title: "AI-Ready robots.txt", code: result.strategy_report?.generated_robots_txt },
                ].map((art) => (
                  <Tilt3DCard key={art.key} className="p-5 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-cyan-400">{art.title}</span>
                      <button
                        onClick={() => copyText(art.key, art.code || "")}
                        className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-800 hover:bg-slate-700 text-white"
                      >
                        {copiedKey === art.key ? "Copied!" : "Copy"}
                      </button>
                    </div>
                    <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 overflow-x-auto whitespace-pre-wrap max-h-64">
                      {art.code}
                    </pre>
                  </Tilt3DCard>
                ))}
              </div>
            )}

            {/* TAB 5: Rewrites & 3-Week Roadmap */}
            {activeTab === "roadmap" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    High-CTR Metadata & H1 Rewrites
                  </h3>
                  {(result.strategy_report?.rewrites || []).map((rw: any, idx: number) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                      <div className="font-bold text-purple-300">{rw.element}</div>
                      <div className="text-slate-500 line-through">{rw.current_text}</div>
                      <div className="text-emerald-300 font-semibold">{rw.optimized_text}</div>
                      <div className="text-[11px] text-slate-400">{rw.why_it_works}</div>
                    </div>
                  ))}
                </Tilt3DCard>

                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    3-Week Autonomous Execution Roadmap
                  </h3>
                  {(result.strategy_report?.roadmap || []).map((rm: any, idx: number) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-cyan-300">
                          {rm.week}: {rm.action_title}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                          {rm.priority}
                        </span>
                      </div>
                      <p className="text-slate-300">{rm.implementation_details}</p>
                      <p className="text-[11px] text-emerald-400">Impact: {rm.expected_impact}</p>
                    </div>
                  ))}
                </Tilt3DCard>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}