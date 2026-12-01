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
  bugs_count: number;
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
  const [transform, setTransform] = useState("perspective(1100px) rotateX(0deg) rotateY(0deg)");
  const [glow, setGlow] = useState("50% 50%");

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== "undefined" && window.innerWidth < 768) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 8;
    const rotateX = ((y / rect.height) - 0.5) * -8;
    setTransform(
      `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.008,1.008,1.008)`
    );
    setGlow(`${Math.round((x / rect.width) * 100)}% ${Math.round((y / rect.height) * 100)}%`);
  };

  const handleMouseLeave = () => {
    setTransform("perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)");
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        backgroundImage: `radial-gradient(circle at ${glow}, rgba(56, 189, 248, 0.13), transparent 62%)`,
      }}
      className={`rounded-2xl border border-slate-800/80 bg-slate-900/75 backdrop-blur-xl shadow-2xl ${className}`}
    >
      {children}
    </div>
  );
}

function CompetitorRadarChart({
  targetScores,
  compScores,
  targetLabel,
  compLabel,
}: {
  targetScores: number[];
  compScores: number[];
  targetLabel: string;
  compLabel: string;
}) {
  const axes = ["SEO", "AEO", "GEO", "Technical", "Content", "EEAT"];
  const cx = 150;
  const cy = 140;
  const maxR = 95;

  const toPoints = (vals: number[]) =>
    vals
      .map((v, i) => {
        const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
        const r = (Math.max(0, Math.min(100, v)) / 100) * maxR;
        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
      })
      .join(" ");

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 300 285" className="w-full max-w-[310px] overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((scale) => (
          <polygon
            key={scale}
            points={axes
              .map((_, i) => {
                const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                const r = maxR * scale;
                return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="1"
          />
        ))}

        {axes.map((label, i) => {
          const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
          const x2 = cx + maxR * Math.cos(angle);
          const y2 = cy + maxR * Math.sin(angle);
          const lx = cx + (maxR + 22) * Math.cos(angle);
          const ly = cy + (maxR + 22) * Math.sin(angle);
          return (
            <g key={label}>
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="rgba(148,163,184,0.2)" strokeWidth="1" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#cbd5e1"
                fontSize="10"
                fontWeight="600"
              >
                {label}
              </text>
            </g>
          );
        })}

        <polygon
          points={toPoints(compScores)}
          fill="rgba(244, 63, 94, 0.18)"
          stroke="#fb7185"
          strokeWidth="2"
        />
        <polygon
          points={toPoints(targetScores)}
          fill="rgba(34, 211, 238, 0.25)"
          stroke="#22d3ee"
          strokeWidth="2.5"
        />
      </svg>

      <div className="flex items-center gap-5 text-xs mt-1">
        <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
          {targetLabel}
        </span>
        <span className="flex items-center gap-1.5 text-rose-300 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          {compLabel}
        </span>
      </div>
    </div>
  );
}

export default function SearchPulseUltraProMax() {
  const [url, setUrl] = useState("https://umarilyas803-hub.github.io/");
  const [competitorUrl, setCompetitorUrl] = useState("");
  const [niche, setNiche] = useState("Full-Stack Web & AI Automation");
  const [loading, setLoading] = useState(false);
  const [activeNode, setActiveNode] = useState<string>("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<SavedScan[]>([]);
  const [activeTab, setActiveTab] = useState<
    "bugs" | "forensics" | "competitors" | "citations" | "artifacts" | "roadmap"
  >("bugs");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Co-Pilot Chat State
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: "user" | "ai"; text: string }>>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("searchpulse_v6_history");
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
        bugs_count: res.scraped_data?.detected_bugs?.length || 0,
        timestamp: new Date().toLocaleTimeString(),
        fullResult: res,
      };
      const updated = [entry, ...history.filter((h) => h.target_url !== entry.target_url)].slice(0, 8);
      setHistory(updated);
      localStorage.setItem("searchpulse_v6_history", JSON.stringify(updated));
    } catch {}
  };

  const runAutonomousAudit = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    setLogs([]);
    setMessages([]);
    setActiveNode("recon");

    try {
      const response = await fetch(`${API_BASE}/api/audit/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_url: url,
          target_niche: niche,
          competitor_url: competitorUrl,
        }),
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

  const askCoPilot = async (promptOverride?: string) => {
    const q = promptOverride || chatInput;
    if (!q.trim() || !result) return;
    setChatInput("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setChatLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/copilot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          auditContext: {
            domain: result.scraped_data?.domain,
            scores: result.audit_report,
            bugs: result.scraped_data?.detected_bugs,
            forensics: result.scraped_data?.forensics,
            liveCompetitor: result.scraped_data?.live_competitor_benchmark,
          },
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "ai", text: data.reply || data.error }]);
    } catch (e: any) {
      setMessages((prev) => [...prev, { role: "ai", text: e.message || "Co-pilot failed." }]);
    } finally {
      setChatLoading(false);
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
    a.download = `searchpulse-ultra-audit-${result.scraped_data?.domain || "report"}.json`;
    a.click();
  };

  const nodes = [
    { id: "recon", step: "01", title: "Bug & Swarm Crawler", sub: "DOM Bugs, Rival & Vitals" },
    { id: "auditor", step: "02", title: "Forensic Auditor", sub: "6-Axis Calibrated Rubric" },
    { id: "visibility", step: "03", title: "AI Citation Engine", sub: "Buyer Intent Simulation" },
    { id: "strategist", step: "04", title: "Schema & Patch Gen", sub: "JSON-LD, llms.txt & Fixes" },
    { id: "critic", step: "05", title: "Critic Reflection", sub: "Self-Correction Gate" },
  ];

  const forensics = result?.scraped_data?.forensics;
  const lighthouse = result?.scraped_data?.lighthouse;
  const security = result?.scraped_data?.seo_signals?.security_headers;
  const bugs = result?.scraped_data?.detected_bugs || [];
  const liveComp = result?.scraped_data?.live_competitor_benchmark;
  const topAiComp = result?.audit_report?.competitors?.[0];

  return (
    <div className="min-h-screen bg-[#040711] text-slate-100 selection:bg-cyan-500/30 relative overflow-x-hidden">
      {/* 3D Animated Ambient Spatial Grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-25 print:hidden"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(34,211,238,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.14) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at center, black 42%, transparent 88%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-700 p-[1px] shadow-lg shadow-cyan-500/25">
              <div className="h-full w-full rounded-2xl bg-slate-950 flex items-center justify-center font-black text-cyan-400 text-lg tracking-tighter">
                SP
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">SearchPulse AI</h1>
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-500/40">
                  Ultra Pro Max v6.0
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Autonomous Swarm · Website Bug Detector · Head-to-Head Competitor Radar · SEO / AEO / GEO
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            {result && (
              <>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600/20 border border-indigo-500/40 hover:bg-indigo-600/30 text-indigo-200 transition"
                >
                  Print / Save Executive PDF
                </button>
                <button
                  onClick={exportJson}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 transition"
                >
                  Export JSON
                </button>
              </>
            )}
            <div className="px-3 py-2 rounded-xl text-xs font-medium bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Swarm Active
            </div>
          </div>
        </header>

        {/* Control Deck + Saved Audits */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
          <Tilt3DCard className="lg:col-span-2 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Autonomous Mission Control
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    label: "Portfolio vs Linear",
                    u: "https://umarilyas803-hub.github.io/",
                    c: "https://linear.app",
                    n: "Web & AI Engineering",
                  },
                  {
                    label: "Vercel vs Netlify",
                    u: "https://vercel.com",
                    c: "https://www.netlify.com",
                    n: "Cloud Deployment Platform",
                  },
                  {
                    label: "Stripe SaaS",
                    u: "https://stripe.com",
                    c: "",
                    n: "Fintech Payments Infrastructure",
                  },
                ].map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setUrl(p.u);
                      setCompetitorUrl(p.c);
                      setNiche(p.n);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700/70 transition"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Target Website URL *
                </label>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://yoursite.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Live Competitor URL (Optional)
                </label>
                <input
                  value={competitorUrl}
                  onChange={(e) => setCompetitorUrl(e.target.value)}
                  placeholder="https://competitor.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Commercial Niche
                </label>
                <input
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="e.g. AI Agency, SaaS"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <p className="text-xs text-slate-400">
                Scans DOM & layout bugs, multi-page links, Lighthouse vitals, live competitor delta & generates schema/llms.txt.
              </p>
              <button
                onClick={runAutonomousAudit}
                disabled={loading}
                className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:brightness-110 disabled:opacity-50 text-white shadow-lg shadow-cyan-500/25 transition"
              >
                {loading ? "Executing Swarm Agents..." : "Launch Ultra Audit"}
              </button>
            </div>
          </Tilt3DCard>

          <Tilt3DCard className="p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                Saved Forensic Snapshots ({history.length})
              </h2>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  No scans saved yet. Run an Ultra Audit to store complete bug, radar, and schema reports locally.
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
                        <div className="text-[11px] text-slate-500">
                          {item.timestamp} · {item.bugs_count} bugs
                        </div>
                      </div>
                      <div className="flex gap-1 text-[10px] font-bold shrink-0">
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
              Self-Correction Loop + Co-Pilot Ready
            </div>
          </Tilt3DCard>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-mono">
            <strong>Swarm Execution Alert:</strong> {error}
          </div>
        )}

        {/* 5-Agent Live Pipeline */}
        <Tilt3DCard className="p-5 sm:p-6 space-y-4 print:hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Live 5-Agent Autonomous Swarm
            </span>
            <span className="text-xs text-slate-400">
              {loading
                ? "Agents executing in parallel & reflection..."
                : activeNode === "done"
                ? `Verified (${result?.revision_count || 1} pass)`
                : "Standby"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {nodes.map((n) => {
              const isCurrent = activeNode === n.id;
              const isDone = activeNode === "done";
              return (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-xl border transition-all duration-300 ${
                    isCurrent
                      ? "bg-cyan-500/15 border-cyan-400 shadow-lg shadow-cyan-500/15 scale-[1.02]"
                      : isDone
                      ? "bg-emerald-500/10 border-emerald-500/30"
                      : "bg-slate-950/70 border-slate-800"
                  }`}
                >
                  <div className="text-[10px] font-bold text-cyan-400">SWARM {n.step}</div>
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

        {/* Comprehensive Forensic Results */}
        {result && (
          <div className="space-y-6">
            {/* 6 Spatial Score Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {[
                { label: "SEO Authority", val: result.audit_report?.seo_score, color: "text-cyan-400" },
                { label: "AEO Answer", val: result.audit_report?.aeo_score, color: "text-purple-400" },
                { label: "GEO AI Ready", val: result.audit_report?.geo_score, color: "text-emerald-400" },
                { label: "Tech & Bugs", val: result.audit_report?.technical_score ?? 80, color: "text-amber-400" },
                { label: "EEAT Trust", val: result.audit_report?.eeat_score ?? 75, color: "text-blue-400" },
                {
                  label: "AI Citation Odds",
                  val: `${result.visibility_report?.ai_citation_probability ?? 0}%`,
                  color: "text-pink-400",
                },
              ].map((m) => (
                <Tilt3DCard key={m.label} className="p-4 text-center">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">{m.label}</div>
                  <div className={`text-2xl sm:text-3xl font-black mt-1.5 ${m.color}`}>{m.val ?? 0}</div>
                </Tilt3DCard>
              ))}
            </div>

            {/* Executive Summary */}
            <Tilt3DCard className="p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Executive Diagnosis · {result.audit_report?.detected_niche}
                </span>
                <span className="px-3 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Quality: {result.quality_score ?? 90}/100 · {result.critique_feedback}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{result.audit_report?.executive_summary}</p>
            </Tilt3DCard>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3 print:hidden">
              {[
                { id: "bugs", label: `Website Bugs & Layout (${bugs.length})` },
                { id: "competitors", label: "Competitor Radar & Head-to-Head" },
                { id: "forensics", label: "Deep Telemetry & Lighthouse" },
                { id: "citations", label: "AI Citation Simulations" },
                { id: "artifacts", label: "Production Code (JSON-LD & llms.txt)" },
                { id: "roadmap", label: "Rewrites & 3-Week Plan" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    activeTab === t.id
                      ? "bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/25"
                      : "bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: Website Bug & Layout Scanner */}
            {activeTab === "bugs" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Tilt3DCard className="lg:col-span-2 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                      Detected Website Bugs, Layout Shifts & DOM Faults
                    </h3>
                    <span className="text-xs text-slate-400">HTML Size: {forensics?.html_size_kb} KB</span>
                  </div>

                  {bugs.length === 0 ? (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                      Zero critical DOM, mixed-content, or layout-shift bugs detected on primary entry page.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {bugs.map((b: any, i: number) => (
                        <div key={i} className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{b.type}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                b.severity === "Critical"
                                  ? "bg-rose-500/20 text-rose-300"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}
                            >
                              {b.severity}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">{b.detail}</p>
                          <p className="text-xs text-emerald-400 font-mono">Patch: {b.fix}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Tilt3DCard>

                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Code Hygiene & EEAT Trust Signals
                  </h3>
                  <div className="space-y-2 text-xs">
                    {[
                      { k: "Dead '#' / Empty JS Links", v: forensics?.dead_hash_links ?? 0 },
                      { k: "Empty Anchor Text Links", v: forensics?.empty_anchor_text ?? 0 },
                      { k: "Render-Blocking Scripts", v: forensics?.blocking_scripts ?? 0 },
                      { k: "Images Missing Dimensions (CLS)", v: forensics?.images_missing_dimensions ?? 0 },
                      { k: "Duplicate DOM IDs", v: forensics?.duplicate_id_count ?? 0 },
                      { k: "Privacy Policy Link", v: forensics?.eeat?.has_privacy ? "Present" : "Missing" },
                      { k: "Contact / About Signals", v: `${forensics?.eeat?.has_contact ? "Contact" : "No Contact"} · ${forensics?.eeat?.has_about ? "About" : "No About"}` },
                      { k: "OpenGraph & Twitter Cards", v: `${forensics?.eeat?.has_og_tags ? "OG" : "No OG"} · ${forensics?.eeat?.has_twitter_card ? "Twitter" : "No Twitter"}` },
                    ].map((row) => (
                      <div key={row.k} className="flex justify-between py-1.5 border-b border-slate-800/80">
                        <span className="text-slate-400">{row.k}</span>
                        <span className="font-semibold text-slate-200">{row.v}</span>
                      </div>
                    ))}
                  </div>
                </Tilt3DCard>
              </div>
            )}

            {/* TAB 2: Competitor Radar & Head-to-Head */}
            {activeTab === "competitors" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Tilt3DCard className="p-6 flex flex-col items-center justify-center">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3">
                    6-Axis Competitor Radar Matrix
                  </h3>
                  <CompetitorRadarChart
                    targetLabel={result.scraped_data?.domain || "Target"}
                    compLabel={topAiComp?.competitor_name || "Top Rival"}
                    targetScores={[
                      result.audit_report?.seo_score || 60,
                      result.audit_report?.aeo_score || 55,
                      result.audit_report?.geo_score || 50,
                      result.audit_report?.technical_score || 70,
                      result.audit_report?.content_score || 65,
                      result.audit_report?.eeat_score || 65,
                    ]}
                    compScores={[
                      topAiComp?.estimated_seo_score || 85,
                      topAiComp?.estimated_aeo_score || 80,
                      topAiComp?.estimated_geo_score || 78,
                      topAiComp?.estimated_technical_score || 84,
                      topAiComp?.estimated_content_score || 82,
                      topAiComp?.estimated_eeat_score || 85,
                    ]}
                  />
                </Tilt3DCard>

                <Tilt3DCard className="lg:col-span-2 p-6 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    {liveComp
                      ? `Live Head-to-Head Crawl: ${result.scraped_data?.domain} vs ${liveComp.domain}`
                      : "Industry Rival Gap Intelligence"}
                  </h3>

                  {liveComp && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse mb-4">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2">Metric</th>
                            <th className="py-2 text-cyan-300">{result.scraped_data?.domain}</th>
                            <th className="py-2 text-rose-300">{liveComp.domain}</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-slate-800/60">
                            <td className="py-2 text-slate-400">Response Latency</td>
                            <td className="py-2">{result.scraped_data?.seo_signals?.latency_ms} ms</td>
                            <td className="py-2">{liveComp.latency_ms} ms</td>
                          </tr>
                          <tr className="border-b border-slate-800/60">
                            <td className="py-2 text-slate-400">Word Count</td>
                            <td className="py-2">{forensics?.word_count}</td>
                            <td className="py-2">{liveComp.word_count}</td>
                          </tr>
                          <tr className="border-b border-slate-800/60">
                            <td className="py-2 text-slate-400">Internal Links</td>
                            <td className="py-2">{forensics?.internal_links}</td>
                            <td className="py-2">{liveComp.internal_links}</td>
                          </tr>
                          <tr className="border-b border-slate-800/60">
                            <td className="py-2 text-slate-400">/llms.txt Manifest</td>
                            <td className="py-2">{result.scraped_data?.geo_signals?.has_llms_txt ? "Yes" : "No"}</td>
                            <td className="py-2">{liveComp.has_llms_txt ? "Yes" : "No"}</td>
                          </tr>
                          <tr>
                            <td className="py-2 text-slate-400">Detected DOM Bugs</td>
                            <td className="py-2">{bugs.length}</td>
                            <td className="py-2">{liveComp.bugs_count}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="space-y-3">
                    {(result.audit_report?.competitors || []).map((c: any, idx: number) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{c.competitor_name}</span>
                          <span className="text-[11px] text-cyan-300">
                            SEO {c.estimated_seo_score} · AEO {c.estimated_aeo_score} · GEO {c.estimated_geo_score}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">Strength: {c.strength_summary}</p>
                        <p className="text-[11px] text-emerald-300">Winning Wedge: {c.opportunity_gap}</p>
                      </div>
                    ))}
                  </div>
                </Tilt3DCard>
              </div>
            )}

            {/* TAB 3: Deep Telemetry & Lighthouse */}
            {activeTab === "forensics" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Google Lighthouse Core Web Vitals & Security
                  </h3>
                  {lighthouse?.available ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">Performance</div>
                        <div className="text-xl font-bold text-cyan-300">{lighthouse.performance}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">SEO</div>
                        <div className="text-xl font-bold text-emerald-300">{lighthouse.seo}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">Accessibility</div>
                        <div className="text-xl font-bold text-purple-300">{lighthouse.accessibility}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                        <div className="text-slate-400">Best Practices</div>
                        <div className="text-xl font-bold text-amber-300">{lighthouse.best_practices}</div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      Direct DOM Latency: {result.scraped_data?.seo_signals?.latency_ms} ms
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2 text-xs">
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
                </Tilt3DCard>

                <Tilt3DCard className="p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    Crawled Multi-Page Tree ({result.scraped_data?.crawled_pages?.length || 1} Pages)
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {(result.scraped_data?.crawled_pages || []).map((p: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                        <div className="font-mono text-cyan-300 truncate">{p.url}</div>
                        <div className="text-slate-400">
                          Status {p.status_code} · {p.word_count} words · {p.latency_ms}ms
                        </div>
                        <div className="text-amber-300">{(p.issues || []).join(", ") || "Zero on-page issues"}</div>
                      </div>
                    ))}
                  </div>
                </Tilt3DCard>
              </div>
            )}

            {/* TAB 4: AI Citations */}
            {activeTab === "citations" && (
              <Tilt3DCard className="p-6 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                  AI Search Engine Citation Simulations
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(result.visibility_report?.prompt_simulations || []).map((sim: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                      <div className="text-xs font-bold text-white">&ldquo;{sim.buyer_prompt}&rdquo;</div>
                      <div className="text-[11px]">
                        <span className={sim.brand_mentioned ? "text-emerald-400" : "text-rose-400"}>
                          {sim.brand_mentioned ? "Brand Cited" : "Not Cited"} · Winner: {sim.likely_winner}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{sim.win_strategy}</p>
                    </div>
                  ))}
                </div>
              </Tilt3DCard>
            )}

            {/* TAB 5: Production Code Artifacts */}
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

            {/* TAB 6: Rewrites & Roadmap */}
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

            {/* Interactive Audit Co-Pilot */}
            <Tilt3DCard className="p-5 sm:p-6 space-y-4 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  SearchPulse Ultra Co-Pilot (Ask Anything About This Audit)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Write exact HTML fixes for all detected bugs",
                    "Draft a client outreach email using these audit findings",
                    "How do I beat the #1 competitor in 14 days?",
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => askCoPilot(q)}
                      className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {messages.length > 0 && (
                <div className="space-y-2.5 max-h-64 overflow-y-auto p-3 rounded-xl bg-slate-950/90 border border-slate-800">
                  {messages.map((m, i) => (
                    <div
                      key={i}
                      className={`text-xs leading-relaxed whitespace-pre-wrap ${
                        m.role === "user" ? "text-cyan-300 font-semibold" : "text-slate-200"
                      }`}
                    >
                      <span className="uppercase text-[10px] mr-2 opacity-70">
                        {m.role === "user" ? "You:" : "Co-Pilot:"}
                      </span>
                      {m.text}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && askCoPilot()}
                  placeholder="Ask Co-Pilot to fix a bug, rewrite a section, or generate an agency pitch..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  onClick={() => askCoPilot()}
                  disabled={chatLoading}
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs disabled:opacity-50"
                >
                  {chatLoading ? "Thinking..." : "Ask"}
                </button>
              </div>
            </Tilt3DCard>
          </div>
        )}
      </div>
    </div>
  );
}