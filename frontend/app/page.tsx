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
    if (typeof window !== "undefined" && window.innerWidth < 1024) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 6;
    const rotateX = ((y / rect.height) - 0.5) * -6;
    setTransform(
      `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.005,1.005,1.005)`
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
        transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        backgroundImage: `radial-gradient(circle at ${glow}, rgba(56, 189, 248, 0.12), transparent 65%)`,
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
  const maxR = 92;

  const toPoints = (vals: number[]) =>
    vals
      .map((v, i) => {
        const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
        const r = (Math.max(0, Math.min(100, v)) / 100) * maxR;
        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
      })
      .join(" ");

  return (
    <div className="flex flex-col items-center w-full">
      <svg viewBox="0 0 300 280" className="w-full max-w-[290px] overflow-visible">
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
        <polygon points={toPoints(compScores)} fill="rgba(244, 63, 94, 0.18)" stroke="#fb7185" strokeWidth="2" />
        <polygon points={toPoints(targetScores)} fill="rgba(34, 211, 238, 0.26)" stroke="#22d3ee" strokeWidth="2.5" />
      </svg>
      <div className="flex flex-wrap justify-center items-center gap-4 text-xs mt-1">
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

export default function SearchPulseApexSuite() {
  const [url, setUrl] = useState("https://umarilyas803-hub.github.io/");
  const [competitorUrl, setCompetitorUrl] = useState("");
  const [niche, setNiche] = useState("Full-Stack Web & AI Automation");
  const [loading, setLoading] = useState(false);
  const [activeNode, setActiveNode] = useState<string>("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [previousScan, setPreviousScan] = useState<SavedScan | null>(null);
  const [history, setHistory] = useState<SavedScan[]>([]);
  const [activeTab, setActiveTab] = useState<
    "bugs" | "competitors" | "simulator" | "keywords" | "artifacts" | "roadmap"
  >("bugs");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Interactive SERP & AI Preview Sandbox
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("desktop");
  const [simTitle, setSimTitle] = useState("");
  const [simDesc, setSimDesc] = useState("");

  // Co-Pilot Chat
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: "user" | "ai"; text: string }>>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("searchpulse_v7_history");
      if (stored) setHistory(JSON.parse(stored));
    } catch {}
  }, []);

  useEffect(() => {
    if (result) {
      setSimTitle(
        result.strategy_report?.rewrites?.[0]?.optimized_text ||
          result.scraped_data?.seo_signals?.title ||
          ""
      );
      setSimDesc(
        result.strategy_report?.rewrites?.[1]?.optimized_text ||
          result.scraped_data?.seo_signals?.meta_description ||
          ""
      );
    }
  }, [result]);

  const persistScan = (res: any) => {
    try {
      const existing = history.find((h) => h.target_url === res.target_url) || null;
      setPreviousScan(existing);

      const entry: SavedScan = {
        id: Date.now().toString(),
        target_url: res.target_url,
        domain: res.scraped_data?.domain || res.target_url,
        niche: res.audit_report?.detected_niche || "General",
        seo_score: res.audit_report?.seo_score || 0,
        aeo_score: res.audit_report?.aeo_score || 0,
        geo_score: res.audit_report?.geo_score || 0,
        bugs_count: res.scraped_data?.detected_bugs?.length || 0,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        fullResult: res,
      };
      const updated = [entry, ...history.filter((h) => h.target_url !== entry.target_url)].slice(0, 10);
      setHistory(updated);
      localStorage.setItem("searchpulse_v7_history", JSON.stringify(updated));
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
    a.download = `searchpulse-v7-${result.scraped_data?.domain || "audit"}.json`;
    a.click();
  };

  const nodes = [
    { id: "recon", step: "01", title: "Bug & Swarm Crawler", sub: "DOM Bugs, Rival & Vitals" },
    { id: "auditor", step: "02", title: "Forensic Auditor", sub: "6-Axis Calibrated Rubric" },
    { id: "visibility", step: "03", title: "AI Citation Engine", sub: "Buyer Intent Simulation" },
    { id: "strategist", step: "04", title: "Schema & Patch Gen", sub: "JSON-LD, llms.txt & Plan" },
    { id: "critic", step: "05", title: "Critic Reflection", sub: "Self-Correction Gate" },
  ];

  const forensics = result?.scraped_data?.forensics;
  const lighthouse = result?.scraped_data?.lighthouse;
  const security = result?.scraped_data?.seo_signals?.security_headers;
  const bugs = result?.scraped_data?.detected_bugs || [];
  const liveComp = result?.scraped_data?.live_competitor_benchmark;
  const topAiComp = result?.audit_report?.competitors?.[0];
  const keywords = result?.strategy_report?.keyword_opportunities || [];

  const getDelta = (curr?: number, prev?: number) => {
    if (curr === undefined || prev === undefined) return null;
    const diff = curr - prev;
    if (diff === 0) return null;
    return diff > 0 ? `+${diff}` : `${diff}`;
  };

  return (
    <div className="min-h-screen bg-[#040711] text-slate-100 selection:bg-cyan-500/30 relative overflow-x-hidden">
      {/* Ambient Spatial Grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-25 print:hidden"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(34,211,238,0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.13) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at center, black 42%, transparent 88%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {/* Responsive Top Navigation Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 sm:h-12 sm:w-12 shrink-0 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-700 p-[1px] shadow-lg shadow-cyan-500/25">
              <div className="h-full w-full rounded-2xl bg-slate-950 flex items-center justify-center font-black text-cyan-400 text-base sm:text-lg tracking-tighter">
                SP
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white">SearchPulse AI</h1>
                <span className="px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-500/40">
                  Apex Suite v7.0
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
                Autonomous Swarm · Bug Scanner · Live SERP & AI Preview · Competitor Radar
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {result && (
              <>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600/20 border border-indigo-500/40 hover:bg-indigo-600/30 text-indigo-200 transition"
                >
                  Export Executive PDF
                </button>
                <button
                  onClick={exportJson}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 transition"
                >
                  JSON
                </button>
              </>
            )}
            <div className="px-3 py-2 rounded-xl text-xs font-medium bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Swarm Online
            </div>
          </div>
        </header>

        {/* Mission Control + Saved History */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 print:hidden">
          <Tilt3DCard className="lg:col-span-2 p-4 sm:p-6 space-y-4">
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
                    n: "Web & AI Automation",
                  },
                  {
                    label: "Vercel vs Netlify",
                    u: "https://vercel.com",
                    c: "https://www.netlify.com",
                    n: "Cloud Platform",
                  },
                  {
                    label: "SearchPulse Self-Audit",
                    u: "https://searchpulse-ai.vercel.app",
                    c: "",
                    n: "AI SEO & GEO SaaS",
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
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
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Competitor URL (Optional)
                </label>
                <input
                  value={competitorUrl}
                  onChange={(e) => setCompetitorUrl(e.target.value)}
                  placeholder="https://competitor.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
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

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-400">
                Audits DOM bugs, mobile/desktop previews, keyword gaps, rival radar & generates JSON-LD / llms.txt.
              </p>
              <button
                onClick={runAutonomousAudit}
                disabled={loading}
                className="w-full sm:w-auto shrink-0 px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:brightness-110 disabled:opacity-50 text-white shadow-lg shadow-cyan-500/25 transition"
              >
                {loading ? "Executing Swarm..." : "Launch Apex Audit"}
              </button>
            </div>
          </Tilt3DCard>

          <Tilt3DCard className="p-4 sm:p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                Saved Progress Snapshots ({history.length})
              </h2>
              {history.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Run your first audit to save snapshots and track score improvements over time.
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
              Multi-Run Delta Tracking + Co-Pilot Ready
            </div>
          </Tilt3DCard>
        </section>

        {/* Error Banner */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-mono">
            <strong>Swarm Execution Alert:</strong> {error}
          </div>
        )}

        {/* 5-Agent Live Pipeline */}
        <Tilt3DCard className="p-4 sm:p-6 space-y-4 print:hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Live 5-Agent Autonomous Swarm
            </span>
            <span className="text-xs text-slate-400">
              {loading ? "Running parallel reasoning..." : activeNode === "done" ? "Critic Approved" : "Standby"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {nodes.map((n) => {
              const isCurrent = activeNode === n.id;
              const isDone = activeNode === "done";
              return (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-xl border transition-all duration-300 ${
                    isCurrent
                      ? "bg-cyan-500/15 border-cyan-400 shadow-lg shadow-cyan-500/15"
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
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 font-mono text-[11px] sm:text-xs text-slate-300 space-y-1 max-h-36 overflow-y-auto">
              {logs.map((l, idx) => (
                <div key={idx} className="leading-relaxed">
                  <span className="text-cyan-400 mr-2">&gt;</span>
                  {l}
                </div>
              ))}
            </div>
          )}
        </Tilt3DCard>

        {/* Results Dashboard */}
        {result && (
          <div className="space-y-6">
            {/* 6 Score Cards with Re-Scan Delta Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                {
                  label: "SEO Authority",
                  val: result.audit_report?.seo_score,
                  delta: getDelta(result.audit_report?.seo_score, previousScan?.seo_score),
                  color: "text-cyan-400",
                },
                {
                  label: "AEO Answer",
                  val: result.audit_report?.aeo_score,
                  delta: getDelta(result.audit_report?.aeo_score, previousScan?.aeo_score),
                  color: "text-purple-400",
                },
                {
                  label: "GEO AI Ready",
                  val: result.audit_report?.geo_score,
                  delta: getDelta(result.audit_report?.geo_score, previousScan?.geo_score),
                  color: "text-emerald-400",
                },
                { label: "Tech & Bugs", val: result.audit_report?.technical_score ?? 80, delta: null, color: "text-amber-400" },
                { label: "EEAT Trust", val: result.audit_report?.eeat_score ?? 75, delta: null, color: "text-blue-400" },
                {
                  label: "AI Citation Odds",
                  val: `${result.visibility_report?.ai_citation_probability ?? 0}%`,
                  delta: null,
                  color: "text-pink-400",
                },
              ].map((m) => (
                <Tilt3DCard key={m.label} className="p-4 text-center relative">
                  {m.delta && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                      {m.delta}
                    </span>
                  )}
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

            {/* Responsive Scrollable / Wrapped Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3 print:hidden">
              {[
                { id: "bugs", label: `Website Bugs (${bugs.length})` },
                { id: "simulator", label: "Mobile & Desktop SERP/AI Preview" },
                { id: "competitors", label: "Competitor Radar" },
                { id: "keywords", label: `Keyword & AI Triggers (${keywords.length})` },
                { id: "artifacts", label: "JSON-LD & /llms.txt Code" },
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
                <Tilt3DCard className="lg:col-span-2 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                      Detected Website Bugs, Layout Shifts & DOM Faults
                    </h3>
                    <span className="text-xs text-slate-400">DOM: {forensics?.html_size_kb} KB</span>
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

                <Tilt3DCard className="p-5 sm:p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Telemetry & Security Hygiene
                  </h3>
                  <div className="space-y-2 text-xs">
                    {[
                      { k: "Pages Crawled", v: forensics?.pages_crawled ?? 1 },
                      { k: "Word Count", v: forensics?.word_count ?? 0 },
                      { k: "Internal / External Links", v: `${forensics?.internal_links ?? 0} / ${forensics?.external_links ?? 0}` },
                      { k: "Images Missing Alt", v: `${forensics?.images_missing_alt ?? 0} / ${forensics?.total_images ?? 0}` },
                      { k: "Render-Blocking Scripts", v: forensics?.blocking_scripts ?? 0 },
                      { k: "HTTPS / HSTS / CSP", v: `${security?.https ? "Yes" : "No"} · ${security?.hsts ? "Yes" : "No"} · ${security?.csp ? "Yes" : "No"}` },
                      { k: "Lighthouse Perf / SEO", v: lighthouse?.available ? `${lighthouse.performance} / ${lighthouse.seo}` : `${result.scraped_data?.seo_signals?.latency_ms}ms` },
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

            {/* TAB 2: Interactive Mobile & Desktop SERP + AI Citation Preview Sandbox */}
            {activeTab === "simulator" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Tilt3DCard className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Interactive Title & Meta Sandbox
                    </h3>
                    <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs">
                      <button
                        onClick={() => setPreviewDevice("desktop")}
                        className={`px-3 py-1 rounded-lg font-semibold ${
                          previewDevice === "desktop" ? "bg-cyan-500 text-slate-950" : "text-slate-400"
                        }`}
                      >
                        Desktop
                      </button>
                      <button
                        onClick={() => setPreviewDevice("mobile")}
                        className={`px-3 py-1 rounded-lg font-semibold ${
                          previewDevice === "mobile" ? "bg-cyan-500 text-slate-950" : "text-slate-400"
                        }`}
                      >
                        Mobile
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Title Tag</span>
                        <span className={simTitle.length > 60 ? "text-amber-400" : "text-emerald-400"}>
                          {simTitle.length} / 60 chars
                        </span>
                      </div>
                      <input
                        value={simTitle}
                        onChange={(e) => setSimTitle(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                        <span>Meta Description</span>
                        <span className={simDesc.length > 158 ? "text-amber-400" : "text-emerald-400"}>
                          {simDesc.length} / 155 chars
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={simDesc}
                        onChange={(e) => setSimDesc(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Live Google SERP Preview Box */}
                  <div
                    className={`mx-auto p-4 rounded-2xl bg-white text-slate-900 shadow-inner transition-all ${
                      previewDevice === "mobile" ? "max-w-[360px]" : "w-full"
                    }`}
                  >
                    <div className="text-[11px] text-slate-500 truncate">{result.target_url}</div>
                    <div className="text-base font-medium text-[#1a0dab] leading-snug mt-0.5 line-clamp-2">
                      {simTitle || "Your Optimized Page Title"}
                    </div>
                    <div className="text-xs text-[#4d5156] mt-1 line-clamp-3">
                      {simDesc || "Your high-converting meta description preview appears here."}
                    </div>
                  </div>
                </Tilt3DCard>

                <Tilt3DCard className="p-5 sm:p-6 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    ChatGPT / Perplexity Answer Engine Citation Preview
                  </h3>
                  <div className="space-y-3">
                    {(result.visibility_report?.prompt_simulations || []).map((sim: any, idx: number) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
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
              </div>
            )}

            {/* TAB 3: Competitor Radar & Head-to-Head */}
            {activeTab === "competitors" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Tilt3DCard className="p-5 sm:p-6 flex flex-col items-center justify-center">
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

                <Tilt3DCard className="lg:col-span-2 p-5 sm:p-6 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                    {liveComp
                      ? `Live Head-to-Head Crawl: ${result.scraped_data?.domain} vs ${liveComp.domain}`
                      : "Industry Competitor Gap Intelligence"}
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
                            <td className="py-2 text-slate-400">Latency</td>
                            <td className="py-2">{result.scraped_data?.seo_signals?.latency_ms} ms</td>
                            <td className="py-2">{liveComp.latency_ms} ms</td>
                          </tr>
                          <tr className="border-b border-slate-800/60">
                            <td className="py-2 text-slate-400">Word Count</td>
                            <td className="py-2">{forensics?.word_count}</td>
                            <td className="py-2">{liveComp.word_count}</td>
                          </tr>
                          <tr className="border-b border-slate-800/60">
                            <td className="py-2 text-slate-400">/llms.txt</td>
                            <td className="py-2">{result.scraped_data?.geo_signals?.has_llms_txt ? "Yes" : "No"}</td>
                            <td className="py-2">{liveComp.has_llms_txt ? "Yes" : "No"}</td>
                          </tr>
                          <tr>
                            <td className="py-2 text-slate-400">DOM Bugs</td>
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
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-xs font-bold text-white">{c.competitor_name}</span>
                          <span className="text-[11px] text-cyan-300">
                            SEO {c.estimated_seo_score} · AEO {c.estimated_aeo_score} · GEO {c.estimated_geo_score}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">Edge: {c.strength_summary}</p>
                        <p className="text-[11px] text-emerald-300">Wedge: {c.opportunity_gap}</p>
                      </div>
                    ))}
                  </div>
                </Tilt3DCard>
              </div>
            )}

            {/* TAB 4: Keyword & AI Prompt Opportunities */}
            {activeTab === "keywords" && (
              <Tilt3DCard className="p-5 sm:p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  High-Intent Keyword & AI Prompt Opportunity Matrix
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-4">Target Keyword</th>
                        <th className="py-2 pr-4">Search Intent</th>
                        <th className="py-2 pr-4">AI Prompt Trigger</th>
                        <th className="py-2">Priority</th>
                      </tr>
                    </thead>
                    <tbody>
                      {keywords.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-4 text-slate-400">
                            Re-run scan to populate keyword & AI prompt triggers.
                          </td>
                        </tr>
                      ) : (
                        keywords.map((kw: any, i: number) => (
                          <tr key={i} className="border-b border-slate-800/60">
                            <td className="py-3 pr-4 font-semibold text-white">{kw.keyword}</td>
                            <td className="py-3 pr-4 text-cyan-300">{kw.intent}</td>
                            <td className="py-3 pr-4 text-slate-300">&ldquo;{kw.ai_prompt_trigger}&rdquo;</td>
                            <td className="py-3">
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                                {kw.priority}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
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
                <Tilt3DCard className="p-5 sm:p-6 space-y-3">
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

                <Tilt3DCard className="p-5 sm:p-6 space-y-3">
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

            {/* Interactive Co-Pilot */}
            <Tilt3DCard className="p-5 sm:p-6 space-y-4 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  SearchPulse Apex Co-Pilot
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Generate exact code patches for all detected bugs",
                    "Write a persuasive client outreach email from this audit",
                    "Give me a 14-day plan to outrank the top competitor",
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

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && askCoPilot()}
                  placeholder="Ask Co-Pilot to fix a bug, rewrite copy, or build an outreach pitch..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  onClick={() => askCoPilot()}
                  disabled={chatLoading}
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs disabled:opacity-50"
                >
                  {chatLoading ? "Thinking..." : "Ask Co-Pilot"}
                </button>
              </div>
            </Tilt3DCard>
          </div>
        )}

        {/* Semantic SEO/AEO/GEO Platform Overview & FAQ (Makes SearchPulse AI itself rank #1) */}
        <footer className="border-t border-slate-800/80 pt-8 pb-4 space-y-6 print:hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2">
              <h2 className="font-bold text-white text-sm">Autonomous SEO & Core Web Vitals</h2>
              <p className="text-slate-400 leading-relaxed">
                SearchPulse AI performs multi-page DOM crawling, canonical verification, internal link graph mapping, and Google Lighthouse performance diagnostics.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="font-bold text-white text-sm">Answer Engine Optimization (AEO)</h2>
              <p className="text-slate-400 leading-relaxed">
                Extracts and validates Schema.org JSON-LD entities and question-led heading hierarchies so answer engines cite your brand directly.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="font-bold text-white text-sm">Generative Engine Optimization (GEO)</h2>
              <p className="text-slate-400 leading-relaxed">
                Audits and generates AI-crawler manifests (/llms.txt and GPTBot/PerplexityBot robots rules) to maximize visibility across ChatGPT, Perplexity, and Google AI Overviews.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-2">
            <span>SearchPulse AI · Autonomous Web Intelligence Platform</span>
            <span>Built with Next.js, Multi-Agent Swarm & Schema.org Graph</span>
          </div>
        </footer>
      </div>
    </div>
  );
}