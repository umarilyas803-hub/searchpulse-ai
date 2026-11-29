"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Sparkles,
  ShieldCheck,
  Activity,
  Copy,
  Check,
  Download,
  ExternalLink,
  AlertTriangle,
  Cpu,
  Clock,
  ChevronRight,
  Globe,
  Terminal,
  FileText,
  ArrowRight,
  Printer,
  CheckCircle2,
  XCircle,
  Bot,
  BarChart3,
  Zap,
  Code2,
  Layers,
  Gauge,
  Lock,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface AuditIssue {
  category: string;
  severity: string;
  affected_url?: string;
  finding: string;
  fix: string;
}

interface CompetitorBenchmark {
  competitor_name: string;
  url: string;
  estimated_seo_score?: number;
  estimated_aeo_score?: number;
  estimated_geo_score?: number;
  strength_summary: string;
  opportunity_gap: string;
}

interface SimulatedPromptResult {
  buyer_prompt: string;
  brand_mentioned: boolean;
  likely_winner: string;
  win_strategy: string;
}

interface ContentRewrite {
  element: string;
  current_text: string;
  optimized_text: string;
  why_it_works: string;
}

interface RoadmapStep {
  week: string;
  priority: string;
  action_title: string;
  implementation_details: string;
  expected_impact: string;
}

interface CrawledPageItem {
  url: string;
  status_code: number;
  latency_ms: number;
  title: string;
  meta_description: string;
  h1: string;
  word_count: number;
  schemas: string[];
  issues: string[];
}

interface FullReportState {
  target_url: string;
  scraped_data: {
    domain: string;
    lighthouse?: {
      available: boolean;
      performance?: number;
      seo?: number;
      accessibility?: number;
      best_practices?: number;
      fcp?: string;
      lcp?: string;
      cls?: string;
    };
    deterministic_metrics?: {
      baseline_seo: number;
      baseline_aeo: number;
      baseline_geo: number;
      broken_links_count: number;
      total_pages_crawled: number;
    };
    crawled_pages?: CrawledPageItem[];
    seo_signals: Record<string, any>;
    aeo_signals: Record<string, any>;
    geo_signals: Record<string, any>;
  };
  audit_report: {
    detected_niche: string;
    seo_score: number;
    aeo_score: number;
    geo_score: number;
    executive_summary: string;
    issues: AuditIssue[];
    competitors: CompetitorBenchmark[];
  };
  visibility_report?: {
    ai_citation_probability: number;
    entity_clarity_rating: string;
    prompt_simulations: SimulatedPromptResult[];
  };
  strategy_report: {
    rewrites?: ContentRewrite[];
    roadmap: RoadmapStep[];
    generated_llms_txt: string;
    generated_json_ld: string;
    generated_robots_txt?: string;
    quick_wins: string[];
  };
  critique_feedback: string;
  revision_count: number;
  is_approved: boolean;
  logs: string[];
}

interface HistoryItem {
  id: number;
  target_url: string;
  domain: string;
  detected_niche: string;
  seo_score: number;
  aeo_score: number;
  geo_score: number;
  created_at: string;
}

/* 3D Spatial Neural Core Animation */
function NeuralOrb3D({ isRunning, activeNode }: { isRunning: boolean; activeNode: string }) {
  return (
    <div className="relative w-28 h-28 flex items-center justify-center [perspective:900px] shrink-0">
      {/* Outer 3D Orbit Ring */}
      <motion.div
        animate={{
          rotateX: [62, 68, 62],
          rotateY: [-18, 18, -18],
          rotateZ: [0, 360],
        }}
        transition={{
          rotateZ: { duration: isRunning ? 3.5 : 14, repeat: Infinity, ease: "linear" },
          rotateX: { duration: 4, repeat: Infinity, ease: "easeInOut" },
          rotateY: { duration: 5, repeat: Infinity, ease: "easeInOut" },
        }}
        className="absolute inset-0 rounded-full border-2 border-indigo-400/50 shadow-[0_0_25px_rgba(99,102,241,0.35)] [transform-style:preserve-3d]"
      />
      {/* Middle Counter-Rotating 3D Ring */}
      <motion.div
        animate={{
          rotateX: [-55, -65, -55],
          rotateY: [25, -25, 25],
          rotateZ: [360, 0],
        }}
        transition={{
          rotateZ: { duration: isRunning ? 2.5 : 10, repeat: Infinity, ease: "linear" },
          rotateX: { duration: 3.5, repeat: Infinity, ease: "easeInOut" },
          rotateY: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
        }}
        className="absolute inset-2.5 rounded-full border border-cyan-400/60 shadow-[0_0_20px_rgba(34,211,238,0.25)] [transform-style:preserve-3d]"
      />
      {/* Glowing Core Sphere */}
      <motion.div
        animate={{ scale: isRunning ? [1, 1.14, 1] : [1, 1.05, 1] }}
        transition={{ duration: isRunning ? 1.1 : 3, repeat: Infinity, ease: "easeInOut" }}
        className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-600 via-violet-500 to-cyan-400 flex items-center justify-center shadow-[0_0_30px_rgba(129,140,248,0.75)]"
      >
        <Cpu className="w-5 h-5 text-white" />
      </motion.div>
      <span className="absolute -bottom-2 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-900 border border-indigo-500/40 text-indigo-300">
        {isRunning ? activeNode || "ACTIVE" : "READY"}
      </span>
    </div>
  );
}

/* 3D Tilt Score Card */
function ScoreRing3D({ label, score, subtitle }: { label: string; score: number; subtitle: string }) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const strokeColor = score >= 80 ? "#34d399" : score >= 55 ? "#fbbf24" : "#fb7185";
  const textColor = score >= 80 ? "text-emerald-400" : score >= 55 ? "text-amber-400" : "text-rose-400";

  return (
    <motion.div
      whileHover={{ y: -4, rotateX: 3, rotateY: -3, scale: 1.015 }}
      transition={{ type: "spring", stiffness: 280, damping: 20 }}
      className="p-4 rounded-2xl bg-gradient-to-b from-slate-900/95 to-slate-950 border border-slate-800 hover:border-indigo-500/40 shadow-xl shadow-black/40 flex items-center gap-3.5 [transform-style:preserve-3d]"
    >
      <div className="relative w-18 h-18 shrink-0 flex items-center justify-center">
        <svg className="w-18 h-18 -rotate-90" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r={radius} stroke="#1e293b" strokeWidth="6.5" fill="transparent" />
          <motion.circle
            cx="40"
            cy="40"
            r={radius}
            stroke={strokeColor}
            strokeWidth="6.5"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <span className={`absolute text-base font-extrabold ${textColor}`}>{score}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-white truncate">{label}</p>
        <p className="text-[11px] text-slate-400 mt-0.5 truncate">{subtitle}</p>
        <span className={`inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-900 border border-slate-800 ${textColor}`}>
          {score >= 80 ? "Enterprise Ready" : score >= 55 ? "Needs Tuning" : "Critical Gap"}
        </span>
      </div>
    </motion.div>
  );
}

/* Multi-Axis SVG Competitor Radar Chart */
function CompetitorRadarSVG({
  yourScores,
  compScores,
  compName,
}: {
  yourScores: [number, number, number, number];
  compScores: [number, number, number, number];
  compName: string;
}) {
  const cx = 110;
  const cy = 110;
  const maxR = 78;
  const labels = ["SEO", "AEO", "GEO", "AI Citation"];
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  const toPoints = (vals: [number, number, number, number]) =>
    vals
      .map((v, i) => {
        const r = (Math.max(10, Math.min(100, v)) / 100) * maxR;
        const x = cx + r * Math.cos(angles[i]);
        const y = cy + r * Math.sin(angles[i]);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-950 border border-slate-800/90">
      <svg width="220" height="220" viewBox="0 0 220 220">
        {[0.25, 0.5, 0.75, 1].map((scale) => (
          <polygon
            key={scale}
            points={angles
              .map((a) => `${(cx + maxR * scale * Math.cos(a)).toFixed(1)},${(cy + maxR * scale * Math.sin(a)).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke="#1e293b"
            strokeWidth="1"
          />
        ))}
        {angles.map((a, idx) => (
          <g key={idx}>
            <line
              x1={cx}
              y1={cy}
              x2={cx + maxR * Math.cos(a)}
              y2={cy + maxR * Math.sin(a)}
              stroke="#1e293b"
              strokeWidth="1"
            />
            <text
              x={cx + (maxR + 18) * Math.cos(a)}
              y={cy + (maxR + 14) * Math.sin(a)}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-400 text-[9px] font-bold"
            >
              {labels[idx]}
            </text>
          </g>
        ))}
        <polygon points={toPoints(compScores)} fill="rgba(245, 158, 11, 0.16)" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points={toPoints(yourScores)} fill="rgba(99, 102, 241, 0.28)" stroke="#818cf8" strokeWidth="2" />
      </svg>
      <div className="flex items-center gap-4 text-[10px] mt-1">
        <span className="flex items-center gap-1 text-indigo-300 font-semibold">
          <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 inline-block" /> Your Domain
        </span>
        <span className="flex items-center gap-1 text-amber-300 font-semibold truncate max-w-[110px]">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> {compName}
        </span>
      </div>
    </div>
  );
}

export default function SearchPulseDashboard() {
  const [url, setUrl] = useState("https://umarilyas803-hub.github.io/");
  const [niche, setNiche] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [activeNode, setActiveNode] = useState<string>("");
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [report, setReport] = useState<FullReportState | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<
    "visibility" | "pages" | "rewrites" | "issues" | "competitors" | "roadmap" | "code"
  >("visibility");
  const [copiedKey, setCopiedKey] = useState<string>("");

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/audits`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.audits || []);
      }
    } catch {
      // Backend initializing
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const loadHistoricalAudit = async (id: number) => {
    try {
      setErrorMsg("");
      const res = await fetch(`${API_BASE}/api/audits/${id}`);
      if (!res.ok) throw new Error("Failed to load audit");
      const data = await res.json();
      setReport(data.report);
      setLiveLogs(data.report.logs || []);
      setActiveTab(data.report.visibility_report ? "visibility" : "pages");
    } catch (err: any) {
      setErrorMsg(err.message || "Error loading saved audit");
    }
  };

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || isRunning) return;

    setIsRunning(true);
    setErrorMsg("");
    setReport(null);
    setLiveLogs(["[System] Initializing 3D Spatial Orchestrator & Google Lighthouse Engine..."]);
    setActiveNode("recon");

    try {
      const response = await fetch(`${API_BASE}/api/audit/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_url: url.trim(), target_niche: niche.trim() }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Backend connection failed. Verify FastAPI server is running on port 8000.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const rawEvent of events) {
          if (!rawEvent.startsWith("data: ")) continue;
          const jsonStr = rawEvent.replace(/^data:\s*/, "");
          const payload = JSON.parse(jsonStr);

          if (payload.type === "start") {
            setLiveLogs((prev) => [...prev, `[Orchestrator] ${payload.message}`]);
          } else if (payload.type === "progress") {
            setActiveNode(payload.node);
            setLiveLogs(payload.logs || []);
          } else if (payload.type === "complete") {
            setReport(payload.result);
            setActiveNode("done");
            setActiveTab("visibility");
            fetchHistory();
          } else if (payload.type === "error") {
            setErrorMsg(payload.message);
          }
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Unexpected error during audit stream.");
    } finally {
      setIsRunning(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  };

  const downloadMarkdownReport = () => {
    if (!report) return;
    const { audit_report: a, strategy_report: s, scraped_data: sc, visibility_report: v } = report;
    const md = `# SearchPulse AI v4.0 — Enterprise SEO, AEO & GEO Audit
**Domain:** ${sc.domain}  
**Detected Niche:** ${a.detected_niche}  
**Scores:** SEO ${a.seo_score}/100 | AEO ${a.aeo_score}/100 | GEO ${a.geo_score}/100 | AI Citation Probability ${v?.ai_citation_probability ?? "N/A"}%  

## Executive Summary
${a.executive_summary}

## AI Prompt Citation Simulations
${(v?.prompt_simulations || []).map((p) => `- **Prompt:** "${p.buyer_prompt}" → Cited: ${p.brand_mentioned ? "Yes" : "No"} (Winner: ${p.likely_winner})\n  - *Strategy:* ${p.win_strategy}`).join("\n")}

## Before -> After Copy Rewrites
${(s.rewrites || []).map((rw) => `### ${rw.element}\n- **Current:** ${rw.current_text}\n- **Optimized:** ${rw.optimized_text}\n- **Why:** ${rw.why_it_works}`).join("\n\n")}

## Critical Issues & Page-Level Fixes
${a.issues.map((i) => `- **[${i.category} | ${i.severity}]** (${i.affected_url || "/"}) ${i.finding}\n  - *Fix:* ${i.fix}`).join("\n")}

## Competitor Intelligence
${a.competitors.map((c) => `- **${c.competitor_name}** (${c.url})\n  - *Strength:* ${c.strength_summary}\n  - *Gap:* ${c.opportunity_gap}`).join("\n")}

## 30-Day Growth Roadmap
${s.roadmap.map((r) => `### ${r.week} (${r.priority}) — ${r.action_title}\n- **Implementation:** ${r.implementation_details}\n- **Expected Impact:** ${r.expected_impact}`).join("\n\n")}

## Ready-to-Deploy /llms.txt
\`\`\`markdown
${s.generated_llms_txt}
\`\`\`

## Ready-to-Deploy JSON-LD Schema
\`\`\`json
${s.generated_json_ld}
\`\`\`
`;
    const blob = new Blob([md], { type: "text/markdown" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${sc.domain || "site"}-searchpulse-v4-report.md`;
    link.click();
  };

  const severityBadge = (sev: string) => {
    const s = sev.toLowerCase();
    if (s.includes("crit")) return "bg-rose-500/20 text-rose-300 border-rose-500/40";
    if (s.includes("high")) return "bg-amber-500/20 text-amber-300 border-amber-500/40";
    return "bg-sky-500/20 text-sky-300 border-sky-500/40";
  };

  const agentStages = [
    { id: "recon", label: "1. Lighthouse + Crawl", desc: "Real Vitals & Links" },
    { id: "auditor", label: "2. Forensic Auditor", desc: "Calibrated Scoring" },
    { id: "visibility", label: "3. AI Citation Sim", desc: "Buyer Prompt Share" },
    { id: "strategist", label: "4. Growth Strategist", desc: "Rewrites & Code" },
    { id: "critic", label: "5. Quality Critic", desc: "Reflection Gate" },
  ];

  const crawledPages = report?.scraped_data?.crawled_pages || [];
  const lh = report?.scraped_data?.lighthouse;
  const sec = report?.scraped_data?.seo_signals?.security_headers || {};

  const presets = [
    { label: "Portfolio Demo", url: "https://umarilyas803-hub.github.io/", niche: "AI Automation & Web Developer" },
    { label: "Linear SaaS", url: "https://linear.app", niche: "Project Management Software" },
    { label: "Vercel Cloud", url: "https://vercel.com", niche: "Frontend Cloud Platform" },
  ];

  return (
    <div className="min-h-screen bg-[#04060e] text-slate-100 font-sans selection:bg-indigo-500/30 relative overflow-x-hidden">
      {/* 3D Perspective Grid & Ambient Glows */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-35"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 0%, rgba(99,102,241,0.28), transparent 55%), linear-gradient(to right, rgba(30,41,59,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,41,59,0.35) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 44px 44px, 44px 44px",
        }}
      />

      {/* Glass Header */}
      <header className="border-b border-slate-800/80 bg-[#04060e]/85 backdrop-blur-xl sticky top-0 z-30 print:hidden">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-600/35 to-cyan-500/20 border border-indigo-400/40 text-indigo-300 shadow-[0_0_20px_rgba(99,102,241,0.25)]">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                SearchPulse AI
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-500/25 to-cyan-500/25 text-cyan-300 border border-indigo-400/30">
                  Flagship v4.0
                </span>
              </h1>
              <p className="text-xs text-slate-400">
                Autonomous SEO, Answer Engine (AEO) & Generative Engine (GEO) Intelligence Platform
              </p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-300 bg-slate-900/90 px-3.5 py-1.5 rounded-xl border border-slate-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Google Lighthouse + 5-Agent Neural Graph
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-9 space-y-6">
          {/* Hero Command Console with 3D Orbital Core */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 rounded-3xl bg-gradient-to-br from-slate-900/95 via-slate-900/85 to-indigo-950/35 backdrop-blur-xl border border-slate-800/90 shadow-[0_20px_60px_rgba(0,0,0,0.65)] print:hidden"
          >
            <div className="flex flex-col md:flex-row items-center gap-6">
              <NeuralOrb3D isRunning={isRunning} activeNode={activeNode} />

              <form onSubmit={handleRunAudit} className="flex-1 w-full space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" /> Instant Benchmark Presets:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {presets.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setUrl(p.url);
                          setNiche(p.niche);
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-950/90 hover:bg-indigo-600/20 text-slate-300 hover:text-white border border-slate-800 hover:border-indigo-500/40 transition cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                  <div className="md:col-span-7">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Target Domain URL
                    </label>
                    <div className="relative">
                      <Globe className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://yourcompany.com"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/90 text-sm text-white focus:outline-none focus:border-indigo-500 transition"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Industry / Target Niche
                    </label>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={niche}
                        onChange={(e) => setNiche(e.target.value)}
                        placeholder="e.g. AI Agency, Fintech SaaS"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/90 text-sm text-white focus:outline-none focus:border-indigo-500 transition"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="text-xs text-slate-400">
                    Runs Google Lighthouse Core Web Vitals, multi-page link audit, AI buyer prompt simulation & code generation.
                  </p>
                  <button
                    type="submit"
                    disabled={isRunning}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 hover:brightness-110 disabled:opacity-50 text-sm font-bold text-white flex items-center gap-2 transition cursor-pointer shadow-[0_0_25px_rgba(99,102,241,0.4)]"
                  >
                    <Sparkles className="w-4 h-4" />
                    {isRunning ? "Agents Executing..." : "Launch Deep Audit"}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>

          {/* Error Alert */}
          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-sm flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Audit Execution Alert</p>
                  <p className="text-xs mt-0.5 text-rose-300">{errorMsg}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 5-Agent Live Execution Pipeline */}
          {(isRunning || liveLogs.length > 0) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 print:hidden"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-cyan-400" />
                  Live Autonomous Agent Pipeline
                </h2>
                {report?.is_approved && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Critic Verified (Draft #{report.revision_count})
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {agentStages.map((stage) => {
                  const isCurrent = isRunning && activeNode === stage.id;
                  const isDone =
                    activeNode === "done" ||
                    liveLogs.some((l) => {
                      const lower = l.toLowerCase();
                      if (stage.id === "recon") return lower.includes("recon");
                      if (stage.id === "auditor") return lower.includes("audit agent");
                      if (stage.id === "visibility") return lower.includes("visibility");
                      if (stage.id === "strategist") return lower.includes("strategist");
                      return lower.includes("critic");
                    });
                  return (
                    <motion.div
                      key={stage.id}
                      animate={{ scale: isCurrent ? 1.03 : 1 }}
                      className={`p-3 rounded-xl border text-left transition ${
                        isCurrent
                          ? "border-cyan-400 bg-indigo-500/20 shadow-[0_0_20px_rgba(34,211,238,0.2)]"
                          : isDone
                          ? "border-emerald-500/35 bg-emerald-500/10"
                          : "border-slate-800 bg-slate-950/60 opacity-50"
                      }`}
                    >
                      <p className="text-[11px] font-bold text-white">{stage.label}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{stage.desc}</p>
                    </motion.div>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/90 font-mono text-xs text-slate-300 space-y-1.5 max-h-36 overflow-y-auto">
                {liveLogs.map((log, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <ChevronRight className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Complete Flagship Executive Report */}
          {report && report.audit_report && report.strategy_report && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Top Scoreboard + Google Lighthouse Card */}
              <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-5 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-cyan-400 font-bold">
                      {report.audit_report.detected_niche}
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-0.5">
                      {report.scraped_data.domain}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 print:hidden">
                    <button
                      onClick={() => window.print()}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-emerald-400" />
                      Save PDF
                    </button>
                    <button
                      onClick={downloadMarkdownReport}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Export .MD
                    </button>
                  </div>
                </div>

                {/* 4 3D Tilt Radial Score Rings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 [perspective:1000px]">
                  <ScoreRing3D
                    label="Traditional SEO"
                    score={report.audit_report.seo_score}
                    subtitle="Lighthouse + Crawl"
                  />
                  <ScoreRing3D
                    label="Answer (AEO)"
                    score={report.audit_report.aeo_score}
                    subtitle="JSON-LD & Snippets"
                  />
                  <ScoreRing3D
                    label="Generative (GEO)"
                    score={report.audit_report.geo_score}
                    subtitle="llms.txt & AI Bots"
                  />
                  <ScoreRing3D
                    label="AI Citation Prob."
                    score={report.visibility_report?.ai_citation_probability ?? report.audit_report.geo_score}
                    subtitle={`Entity: ${report.visibility_report?.entity_clarity_rating ?? "Moderate"}`}
                  />
                </div>

                {/* Google Lighthouse & Core Web Vitals Bento Strip */}
                {lh?.available && (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950/20 to-slate-950 border border-indigo-500/25 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                        <Gauge className="w-4 h-4 text-cyan-400" />
                        Official Google Lighthouse & Core Web Vitals (Mobile)
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        FCP: <strong className="text-white">{lh.fcp}</strong> • LCP:{" "}
                        <strong className="text-white">{lh.lcp}</strong> • CLS:{" "}
                        <strong className="text-white">{lh.cls}</strong>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        { label: "LH Performance", val: lh.performance ?? 0 },
                        { label: "LH SEO", val: lh.seo ?? 0 },
                        { label: "LH Accessibility", val: lh.accessibility ?? 0 },
                        { label: "LH Best Practices", val: lh.best_practices ?? 0 },
                      ].map((item) => (
                        <div key={item.label} className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
                          <span className="text-[11px] text-slate-400">{item.label}</span>
                          <span
                            className={`text-xs font-extrabold ${
                              item.val >= 85 ? "text-emerald-400" : item.val >= 60 ? "text-amber-400" : "text-rose-400"
                            }`}
                          >
                            {item.val}/100
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Technical & Security Telemetry Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] uppercase text-slate-400">Pages Crawled</p>
                    <p className="text-sm font-bold text-white mt-0.5">{crawledPages.length} URLs</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] uppercase text-slate-400">Server Latency</p>
                    <p className="text-sm font-bold text-white mt-0.5">
                      {report.scraped_data.seo_signals?.latency_ms || 0} ms
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] uppercase text-slate-400">/llms.txt Status</p>
                    <p className={`text-sm font-bold mt-0.5 ${report.scraped_data.geo_signals?.has_llms_txt ? "text-emerald-400" : "text-rose-400"}`}>
                      {report.scraped_data.geo_signals?.has_llms_txt ? "Detected" : "Missing"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] uppercase text-slate-400">Schemas Found</p>
                    <p className="text-sm font-bold text-indigo-300 mt-0.5">
                      {report.scraped_data.aeo_signals?.json_ld_schemas?.length || 0} Types
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-emerald-400" /> Security
                    </p>
                    <p className="text-xs font-bold text-slate-200 mt-1">
                      {sec.https ? "HTTPS" : "HTTP"} {sec.hsts ? "• HSTS" : ""}
                    </p>
                  </div>
                </div>

                {/* Executive Diagnosis */}
                <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 text-sm text-slate-300 leading-relaxed">
                  <span className="font-semibold text-white">Executive Diagnosis: </span>
                  {report.audit_report.executive_summary}
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2 print:hidden">
                {[
                  { id: "visibility", label: "AI Prompt Citations", icon: Bot },
                  { id: "competitors", label: "3D Competitor Radar", icon: BarChart3 },
                  { id: "pages", label: `Crawled Pages (${crawledPages.length})`, icon: Layers },
                  { id: "rewrites", label: `Before → After (${report.strategy_report.rewrites?.length || 0})`, icon: Sparkles },
                  { id: "issues", label: `Forensic Issues (${report.audit_report.issues.length})`, icon: AlertTriangle },
                  { id: "roadmap", label: "30-Day Roadmap", icon: Clock },
                  { id: "code", label: "3-File Code Studio", icon: Code2 },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                        activeTab === tab.id
                          ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25"
                          : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: AI Prompt Citation Simulator */}
              {activeTab === "visibility" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-indigo-950/25 border border-indigo-500/30 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Bot className="w-4 h-4 text-cyan-400" />
                        Generative Engine Buyer Prompt Simulation (ChatGPT / Perplexity / Gemini)
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Simulates high-intent buyer questions to measure whether AI assistants recommend your domain or competitors.
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      Entity Clarity: {report.visibility_report?.entity_clarity_rating ?? "Moderate"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(report.visibility_report?.prompt_simulations || []).map((sim, i) => (
                      <motion.div
                        key={i}
                        whileHover={{ y: -3 }}
                        className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-400">Buyer Query #{i + 1}</span>
                          {sim.brand_mentioned ? (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              Brand Cited
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                              Not Cited
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-white">&ldquo;{sim.buyer_prompt}&rdquo;</p>
                        <p className="text-xs text-slate-400">
                          <span className="text-amber-300 font-semibold">Current AI Winner: </span>
                          {sim.likely_winner}
                        </p>
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-emerald-300">
                          <span className="font-semibold">How to Capture This Prompt: </span>
                          {sim.win_strategy}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: Multi-Axis SVG Competitor Radar */}
              {activeTab === "competitors" && (
                <div className="space-y-4">
                  {report.audit_report.competitors.map((comp, i) => {
                    const cSeo = comp.estimated_seo_score ?? 78;
                    const cAeo = comp.estimated_aeo_score ?? 72;
                    const cGeo = comp.estimated_geo_score ?? 70;
                    const cCit = Math.round((cAeo + cGeo) / 2);
                    const yCit = report.visibility_report?.ai_citation_probability ?? report.audit_report.geo_score;

                    return (
                      <div key={i} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                        <div className="md:col-span-4">
                          <CompetitorRadarSVG
                            yourScores={[
                              report.audit_report.seo_score,
                              report.audit_report.aeo_score,
                              report.audit_report.geo_score,
                              yCit,
                            ]}
                            compScores={[cSeo, cAeo, cGeo, cCit]}
                            compName={comp.competitor_name}
                          />
                        </div>

                        <div className="md:col-span-8 space-y-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-white">{comp.competitor_name}</h3>
                            {comp.url && (
                              <a
                                href={comp.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-indigo-400 hover:underline flex items-center gap-1"
                              >
                                Visit <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                            {[
                              { label: "SEO", yours: report.audit_report.seo_score, theirs: cSeo },
                              { label: "AEO", yours: report.audit_report.aeo_score, theirs: cAeo },
                              { label: "GEO", yours: report.audit_report.geo_score, theirs: cGeo },
                            ].map((m) => (
                              <div key={m.label} className="space-y-1">
                                <div className="flex justify-between text-[11px]">
                                  <span className="font-bold text-slate-300">{m.label}</span>
                                  <span>
                                    <strong className="text-indigo-400">{m.yours}</strong> vs{" "}
                                    <strong className="text-amber-400">{m.theirs}</strong>
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                  <div className="bg-indigo-500 h-full" style={{ width: `${m.yours}%` }} />
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                  <div className="bg-amber-500 h-full" style={{ width: `${m.theirs}%` }} />
                                </div>
                              </div>
                            ))}
                          </div>

                          <p className="text-xs text-slate-300">
                            <span className="text-slate-400 font-semibold">Their Advantage: </span>
                            {comp.strength_summary}
                          </p>
                          <p className="text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-500/20 p-2.5 rounded-lg">
                            <span className="font-semibold">How to Outrank Them: </span>
                            {comp.opportunity_gap}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 3: Multi-Page Crawler Table */}
              {activeTab === "pages" && (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
                  <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-400" />
                      Site-Wide Link & Page Health Inspection
                    </h3>
                    <span className="text-xs text-slate-400">{crawledPages.length} internal pages analyzed</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
                        <tr>
                          <th className="px-4 py-3">Page URL</th>
                          <th className="px-4 py-3">HTTP</th>
                          <th className="px-4 py-3">Words</th>
                          <th className="px-4 py-3">Title & H1</th>
                          <th className="px-4 py-3">Page-Level Findings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {crawledPages.map((pg, idx) => (
                          <tr key={idx} className="hover:bg-slate-800/40">
                            <td className="px-4 py-3 font-mono text-indigo-300 max-w-[220px] truncate">
                              <a href={pg.url} target="_blank" rel="noreferrer" className="hover:underline">
                                {pg.url.replace(/^https?:\/\//, "")}
                              </a>
                            </td>
                            <td className="px-4 py-3">
                              {pg.status_code === 200 ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> 200
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                                  <XCircle className="w-3.5 h-3.5" /> {pg.status_code || "ERR"}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-300">{pg.word_count}</td>
                            <td className="px-4 py-3 max-w-[260px]">
                              <p className="font-semibold text-white truncate">{pg.title || "No Title"}</p>
                              <p className="text-[11px] text-slate-400 truncate">H1: {pg.h1 || "Missing H1"}</p>
                            </td>
                            <td className="px-4 py-3">
                              {pg.issues.length === 0 ? (
                                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                                  Clean
                                </span>
                              ) : (
                                <div className="flex flex-wrap gap-1">
                                  {pg.issues.map((iss, k) => (
                                    <span
                                      key={k}
                                      className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30"
                                    >
                                      {iss}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: Before -> After Copy Rewrites */}
              {activeTab === "rewrites" && (
                <div className="space-y-4">
                  {(report.strategy_report.rewrites || []).map((rw, idx) => (
                    <div key={idx} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                          {rw.element}
                        </span>
                        <button
                          onClick={() => copyText(`rw-${idx}`, rw.optimized_text)}
                          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedKey === `rw-${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === `rw-${idx}` ? "Copied" : "Copy Optimized"}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
                        <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/20 text-xs">
                          <p className="text-[10px] font-bold uppercase text-rose-400 mb-1">Current (Before)</p>
                          <p className="text-slate-300">{rw.current_text}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-xs">
                          <p className="text-[10px] font-bold uppercase text-emerald-400 mb-1 flex items-center gap-1">
                            Optimized (After) <ArrowRight className="w-3 h-3" />
                          </p>
                          <p className="text-white font-medium">{rw.optimized_text}</p>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400">{rw.why_it_works}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 5: Forensic Issues */}
              {activeTab === "issues" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {report.audit_report.issues.map((issue, i) => (
                    <div key={i} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                            {issue.category}
                          </span>
                          {issue.affected_url && (
                            <span className="text-[11px] font-mono text-slate-400 truncate max-w-[140px]">
                              {issue.affected_url}
                            </span>
                          )}
                        </div>
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${severityBadge(issue.severity)}`}>
                          {issue.severity}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white">{issue.finding}</p>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs text-slate-300">
                        <span className="text-emerald-400 font-semibold">Recommended Fix: </span>
                        {issue.fix}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 6: 30-Day Roadmap */}
              {activeTab === "roadmap" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/30">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-2">
                      30-Minute Quick Wins
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-200 list-disc list-inside">
                      {report.strategy_report.quick_wins.map((qw, idx) => (
                        <li key={idx}>{qw}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {report.strategy_report.roadmap.map((step, i) => (
                      <div key={i} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-400">{step.week}</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {step.priority}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white">{step.action_title}</h4>
                        <p className="text-xs text-slate-300">{step.implementation_details}</p>
                        <p className="text-[11px] text-emerald-400 pt-1">Impact: {step.expected_impact}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 7: 3-File Deployable Code Studio */}
              {activeTab === "code" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white">1. /llms.txt</h3>
                        <p className="text-[11px] text-slate-400">AI Discovery Manifest</p>
                      </div>
                      <button
                        onClick={() => copyText("llms", report.strategy_report.generated_llms_txt)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === "llms" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey === "llms" ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-emerald-300 font-mono whitespace-pre-wrap overflow-x-auto max-h-80">
                      {report.strategy_report.generated_llms_txt}
                    </pre>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white">2. JSON-LD Schema</h3>
                        <p className="text-[11px] text-slate-400">Paste inside &lt;head&gt;</p>
                      </div>
                      <button
                        onClick={() => copyText("jsonld", report.strategy_report.generated_json_ld)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === "jsonld" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey === "jsonld" ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-sky-300 font-mono whitespace-pre-wrap overflow-x-auto max-h-80">
                      {report.strategy_report.generated_json_ld}
                    </pre>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white">3. AI /robots.txt</h3>
                        <p className="text-[11px] text-slate-400">Allow GPTBot & ClaudeBot</p>
                      </div>
                      <button
                        onClick={() =>
                          copyText(
                            "robots",
                            report.strategy_report.generated_robots_txt ||
                              `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: https://${report.scraped_data.domain}/sitemap.xml`
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === "robots" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedKey === "robots" ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-amber-300 font-mono whitespace-pre-wrap overflow-x-auto max-h-80">
                      {report.strategy_report.generated_robots_txt ||
                        `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: https://${report.scraped_data.domain}/sitemap.xml`}
                    </pre>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Right Sidebar: Audit History */}
        <aside className="lg:col-span-3 space-y-4 print:hidden">
          <div className="p-5 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Saved Audit History
            </h2>

            {history.length === 0 ? (
              <p className="text-xs text-slate-500">
                No saved audits yet. Run your first scan to populate history.
              </p>
            ) : (
              <div className="space-y-2.5">
                {history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => loadHistoricalAudit(item.id)}
                    className="w-full text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-indigo-500/40 transition cursor-pointer space-y-1.5"
                  >
                    <p className="text-xs font-bold text-white truncate">{item.domain}</p>
                    <p className="text-[11px] text-slate-400 truncate">{item.detected_niche || "General Web"}</p>
                    <div className="flex items-center gap-2 text-[10px] font-semibold">
                      <span className="text-indigo-300">SEO {item.seo_score}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-emerald-300">AEO {item.aeo_score}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-amber-300">GEO {item.geo_score}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              Flagship v4.0 Stack
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Google Lighthouse Core Web Vitals, 3D spatial UI, SVG Radar Competitor Matrix, 5-Agent LangGraph, FastAPI SSE & Next.js.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}