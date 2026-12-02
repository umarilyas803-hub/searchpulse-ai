"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";
import {
  AuthProjectModal,
  UserSession,
  WorkspaceProject,
} from "./AuthProjectModal";
import { MetricExplainerModal } from "./MetricExplainerModal";
import { ShareReportModal } from "./ShareReportModal";
import { ScoreEvidencePanel } from "./ScoreEvidencePanel";
import { VisibilityMonitorPanel } from "./VisibilityMonitorPanel";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export interface SavedScan {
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

const normalizeUrl = (rawUrl: string) =>
  rawUrl.trim().replace(/\/+$/, "").toLowerCase();

function RadialGauge({
  value,
  label,
  sublabel,
  accent = "#22D3EE",
}: {
  value: number;
  label: string;
  sublabel: string;
  accent?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 36;
  const circumference = Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300">{label}</span>
        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-bold"
          style={{
            backgroundColor: `${accent}18`,
            color: accent,
          }}
        >
          {clamped >= 80 ? "Optimal" : clamped >= 60 ? "Moderate" : "Needs Fix"}
        </span>
      </div>

      <div className="flex items-center justify-between mt-3 gap-3">
        <div className="relative w-24 h-14 flex items-end justify-center">
          <svg viewBox="0 0 90 50" className="w-full h-full overflow-visible">
            <path
              d="M 9 45 A 36 36 0 0 1 81 45"
              fill="none"
              stroke="rgba(148,163,184,0.16)"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M 9 45 A 36 36 0 0 1 81 45"
              fill="none"
              stroke={accent}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 600ms ease" }}
            />
          </svg>
          <span className="absolute bottom-0 text-xl font-black text-white">
            {clamped}%
          </span>
        </div>

        <div className="text-right">
          <div className="text-xs font-medium text-slate-400">{sublabel}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Deterministic Rubric
          </div>
        </div>
      </div>
    </div>
  );
}

function MultiAxisBarChart({
  scores,
}: {
  scores: Array<{ label: string; value: number; gradient: string }>;
}) {
  return (
    <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-white">
            6-Axis Telemetry Distribution
          </h3>
          <p className="text-xs text-slate-400">
            Live forensic breakdown across search & AI surfaces
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/70 text-[11px] font-medium text-slate-300">
          Verified Signals
        </span>
      </div>

      <div className="grid grid-cols-6 gap-3 items-end h-40 pt-4 px-1">
        {scores.map((item) => {
          const pct = Math.max(8, Math.min(100, item.value));
          return (
            <div
              key={item.label}
              className="flex flex-col items-center h-full justify-end gap-2"
            >
              <span className="text-[11px] font-bold text-slate-200">
                {item.value}
              </span>
              <div className="w-full max-w-[34px] h-28 rounded-xl bg-slate-900/90 border border-slate-800/80 p-1 flex items-end">
                <div
                  className="w-full rounded-lg transition-all duration-500"
                  style={{
                    height: `${pct}%`,
                    background: item.gradient,
                  }}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AuditWorkspace({
  initialPreset,
  onBackToLanding,
}: {
  initialPreset?: { url: string; competitor: string; niche: string } | null;
  onBackToLanding?: () => void;
}) {
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);

  const [session, setSession] = useState<UserSession | null>(null);
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rubricOpen, setRubricOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const [url, setUrl] = useState(
    initialPreset?.url || "https://umarilyas803-hub.github.io/"
  );
  const [competitorUrl, setCompetitorUrl] = useState(
    initialPreset?.competitor || ""
  );
  const [niche, setNiche] = useState(
    initialPreset?.niche || "Full-Stack Web & AI Automation"
  );

  const [loading, setLoading] = useState(false);
  const [activeNode, setActiveNode] = useState<string>("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [previousScan, setPreviousScan] = useState<SavedScan | null>(null);
  const [history, setHistory] = useState<SavedScan[]>([]);
  const [activeTab, setActiveTab] = useState<
    | "overview"
    | "bugs"
    | "monitors"
    | "simulator"
    | "competitors"
    | "keywords"
    | "artifacts"
    | "roadmap"
  >("overview");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">(
    "desktop"
  );
  const [simTitle, setSimTitle] = useState("");
  const [simDesc, setSimDesc] = useState("");

  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<
    Array<{ role: "user" | "ai"; text: string }>
  >([]);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/v1/auth");
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.session) setSession(data.session);
        }
      } catch {}
    })();

    try {
      const stored = localStorage.getItem("searchpulse_v7_history");
      if (stored) setHistory(JSON.parse(stored));
    } catch {}
  }, []);

  useEffect(() => {
    if (!session) {
      setProjects([]);
      setSelectedProjectId("");
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/v1/projects");
        if (res.ok) {
          const data = await res.json();
          const list: WorkspaceProject[] = data.projects || [];
          setProjects(list);
          if (list.length > 0) setSelectedProjectId((prev) => prev || list[0].id);
        }
      } catch {}
    })();
  }, [session]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setAuthModalOpen(false);
        setRubricOpen(false);
        setShareOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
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
    } else {
      setSimTitle("SearchPulse AI — Autonomous SEO, AEO & GEO Intelligence");
      setSimDesc(
        "Audit technical DOM faults, AI citation visibility, and Schema.org readiness in real time."
      );
    }
  }, [result]);

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    const found = projects.find((p) => p.id === projectId);
    if (found) {
      setUrl(found.target_url);
      setNiche(found.target_niche);
    }
  };

  const persistScan = (res: any) => {
    try {
      const normalizedTarget = normalizeUrl(res.target_url || "");
      setHistory((prevHistory) => {
        const existing =
          prevHistory.find(
            (h) => normalizeUrl(h.target_url) === normalizedTarget
          ) || null;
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
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          fullResult: res,
        };

        const updated = [
          entry,
          ...prevHistory.filter(
            (h) => normalizeUrl(h.target_url) !== normalizedTarget
          ),
        ].slice(0, 10);

        try {
          localStorage.setItem("searchpulse_v7_history", JSON.stringify(updated));
        } catch {}

        return updated;
      });
    } catch {}
  };

  const runAutonomousAudit = async () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError("Please enter a valid website URL before launching an audit.");
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);
    setLogs([]);
    setActiveNode("recon");

    try {
      const response = await fetch(`${API_BASE}/api/audit/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          target_url: trimmedUrl,
          target_niche: niche,
          competitor_url: competitorUrl.trim(),
          project_id: selectedProjectId || undefined,
        }),
      });

      if (
        !response.ok &&
        response.headers.get("content-type")?.includes("application/json")
      ) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Invalid or unreachable URL.");
      }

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
          const dataLines = part
            .split("\n")
            .filter((line) => line.startsWith("data: "))
            .map((line) => line.slice(6));

          if (dataLines.length === 0) continue;

          try {
            const evt = JSON.parse(dataLines.join("\n"));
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
          } catch {}
        }
      }
    } catch (e: any) {
      if (e?.name === "AbortError") return;
      setError(e.message || "Execution failed.");
      setActiveNode("error");
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const askCoPilot = async (promptOverride?: string) => {
    const q = (promptOverride || chatInput).trim();
    if (!q) return;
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
            domain: result?.scraped_data?.domain || derivedDomain,
            scores: result?.audit_report || {
              seo_score: 0,
              aeo_score: 0,
              geo_score: 0,
            },
            bugs: result?.scraped_data?.detected_bugs || [],
            forensics: result?.scraped_data?.forensics || {},
          },
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: data.reply || data.error || "No response." },
      ]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: e.message || "Co-pilot request failed." },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const exportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], {
      type: "application/json",
    });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = `searchpulse-${result.scraped_data?.domain || "audit"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const derivedDomain = (() => {
    try {
      return new URL(url.startsWith("http") ? url : `https://${url}`).hostname;
    } catch {
      return url || "example.com";
    }
  })();

  const seoScore = result?.audit_report?.seo_score ?? 0;
  const aeoScore = result?.audit_report?.aeo_score ?? 0;
  const geoScore = result?.audit_report?.geo_score ?? 0;
  const techScore = result?.audit_report?.technical_score ?? 0;
  const contentScore = result?.audit_report?.content_score ?? 0;
  const eeatScore = result?.audit_report?.eeat_score ?? 0;

  const forensics = result?.scraped_data?.forensics;
  const security = result?.scraped_data?.seo_signals?.security_headers;
  const bugs = result?.scraped_data?.detected_bugs || [];
  const liveComp = result?.scraped_data?.live_competitor_benchmark;
  const keywords = result?.strategy_report?.keyword_opportunities || [];

  const nodes = [
    { id: "recon", step: "01", title: "Forensic Crawler", sub: "DOM & Headers" },
    { id: "auditor", step: "02", title: "6-Axis Auditor", sub: "Deterministic Score" },
    { id: "visibility", step: "03", title: "AI Citation Probe", sub: "LLM Retrieval" },
    { id: "strategist", step: "04", title: "Patch Generator", sub: "Schema & llms.txt" },
    { id: "critic", step: "05", title: "Critic Gate", sub: "Quality Verification" },
  ];

  return (
    <div className="min-h-screen bg-[#080B12] text-slate-100 flex flex-col lg:flex-row selection:bg-cyan-500/30">
      <AuthProjectModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        session={session}
        onSessionChange={setSession}
        onProjectCreated={(p) => {
          setProjects((prev) => [...prev, p]);
          setSelectedProjectId(p.id);
          setUrl(p.target_url);
          setNiche(p.target_niche);
        }}
      />
      <MetricExplainerModal
        open={rubricOpen}
        onClose={() => setRubricOpen(false)}
      />
      <ShareReportModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        auditResult={result}
      />

      {/* Quantix-Style Executive Sidebar */}
      <aside
        className={`no-print border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#0B0F19] transition-all duration-200 ${
          sidebarOpen ? "lg:w-64" : "lg:w-20"
        } shrink-0 flex flex-col justify-between p-4`}
      >
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center font-black text-sm text-white shadow-lg shadow-indigo-500/20">
                SP
              </div>
              {sidebarOpen && (
                <div>
                  <div className="font-bold text-sm tracking-tight text-white">
                    SearchPulse
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Intelligence OS
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() => setSidebarOpen((s) => !s)}
              aria-label="Toggle sidebar"
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-xs text-slate-400 hover:text-white"
            >
              {sidebarOpen ? "«" : "»"}
            </button>
          </div>

          {/* Navigation Group: GENERAL */}
          <div className="space-y-1">
            {sidebarOpen && (
              <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                General
              </div>
            )}
            {[
              { id: "overview", label: "Dashboard Overview", short: "Home" },
              { id: "bugs", label: "Technical & Bugs", short: "Bugs" },
              { id: "monitors", label: "AI Citations & Monitors", short: "Live" },
            ].map((nav) => (
              <button
                key={nav.id}
                onClick={() => setActiveTab(nav.id as any)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                  activeTab === nav.id
                    ? "bg-indigo-500/15 text-white border border-indigo-500/30 shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                }`}
              >
                <span>{sidebarOpen ? nav.label : nav.short}</span>
                {sidebarOpen && nav.id === "bugs" && bugs.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400">
                    {bugs.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Navigation Group: INTELLIGENCE TOOLS */}
          <div className="space-y-1">
            {sidebarOpen && (
              <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Tools
              </div>
            )}
            {[
              { id: "simulator", label: "SERP & AI Sandbox", short: "SERP" },
              { id: "competitors", label: "Competitor Radar", short: "Rival" },
              { id: "keywords", label: "Keywords & Triggers", short: "Keys" },
              { id: "artifacts", label: "JSON-LD & llms.txt", short: "Code" },
              { id: "roadmap", label: "Growth Roadmap", short: "Plan" },
            ].map((nav) => (
              <button
                key={nav.id}
                onClick={() => setActiveTab(nav.id as any)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                  activeTab === nav.id
                    ? "bg-indigo-500/15 text-white border border-indigo-500/30 shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                }`}
              >
                <span>{sidebarOpen ? nav.label : nav.short}</span>
                {sidebarOpen && nav.id === "artifacts" && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-500/15 text-cyan-400">
                    AI
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Workspace Projects */}
          {sidebarOpen && (
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Workspace
                </span>
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="text-[11px] font-semibold text-indigo-400 hover:underline"
                >
                  {session ? "+ Project" : "Sign In"}
                </button>
              </div>
              {session ? (
                <select
                  value={selectedProjectId}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/90 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.domain})
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-900/60 text-[11px] text-slate-400 hover:border-slate-700 text-left transition"
                >
                  Guest Mode · Sign in to sync projects
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Card */}
        {sidebarOpen && (
          <div className="hidden lg:block pt-4 space-y-2">
            <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-b from-indigo-950/40 to-slate-900/80 p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white">
                Scoring Methodology
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Inspect deterministic telemetry weights and AI bot directives.
              </p>
              <button
                onClick={() => setRubricOpen(true)}
                className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
              >
                Inspect Rubric
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Executive Canvas */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Telemetry Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-800/80 bg-[#080B12]/90 backdrop-blur-xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCmdOpen(true)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-800 bg-[#0F1420] text-xs text-slate-400 hover:border-slate-700 flex items-center gap-3 transition"
            >
              <span>Search commands or views...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                Ctrl K
              </kbd>
            </button>

            <div className="hidden md:flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/25">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
                {loading ? "Swarm Streaming" : "5-Agent Engine Ready"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live System Health
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {result && (
              <>
                <button
                  onClick={() => setShareOpen(true)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition"
                >
                  Share Client Link
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 bg-[#0F1420] text-slate-200 hover:border-slate-600 transition"
                >
                  Export PDF
                </button>
                <button
                  onClick={exportJson}
                  className="hidden sm:inline-flex px-2.5 py-1.5 rounded-xl text-xs font-medium border border-slate-800 bg-[#0F1420] text-slate-400 hover:text-white transition"
                >
                  JSON
                </button>
              </>
            )}

            <button
              onClick={() => setAuthModalOpen(true)}
              className="px-3 py-1.5 rounded-xl border border-slate-800 bg-[#0F1420] text-xs font-medium text-slate-200 hover:border-slate-700 transition"
            >
              {session ? session.fullName : "Account"}
            </button>
          </div>
        </header>

        {/* Command Palette Modal */}
        {cmdOpen && (
          <div
            onClick={() => setCmdOpen(false)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0F1420] p-4 shadow-2xl space-y-2"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 px-1">
                Quick Navigation
              </div>
              {[
                { label: "Dashboard Overview", tab: "overview" },
                { label: "Technical & DOM Bugs", tab: "bugs" },
                { label: "AI Citations & Drift Monitors", tab: "monitors" },
                { label: "SERP & AI Sandbox", tab: "simulator" },
                { label: "Competitor Radar", tab: "competitors" },
                { label: "JSON-LD & llms.txt Artifacts", tab: "artifacts" },
                { label: "3-Week Growth Roadmap", tab: "roadmap" },
              ].map((item) => (
                <button
                  key={item.tab}
                  onClick={() => {
                    setActiveTab(item.tab as any);
                    setCmdOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-900/80 hover:bg-indigo-500/15 border border-transparent hover:border-indigo-500/30 text-xs font-medium text-slate-200 transition"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Bento Workspace */}
        <main className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Page Title & Quick Presets Row */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Dashboard
              </h1>
              <p className="text-xs text-slate-400">
                Real-time technical SEO, Answer Engine (AEO), and Generative
                Visibility (GEO) telemetry
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                {
                  label: "Portfolio Audit",
                  u: "https://umarilyas803-hub.github.io/",
                  c: "https://linear.app",
                  n: "Web & AI Automation",
                },
                {
                  label: "Vercel Benchmark",
                  u: "https://vercel.com",
                  c: "https://www.netlify.com",
                  n: "Cloud Infrastructure",
                },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setUrl(p.u);
                    setCompetitorUrl(p.c);
                    setNiche(p.n);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-800 bg-[#0F1420] text-slate-300 hover:border-indigo-500/50 transition"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Audit Target Input Bar */}
          <section className="no-print rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-4 sm:p-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4">
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Target Website URL
                </label>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#080B12] text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Competitor URL (Optional)
                </label>
                <input
                  value={competitorUrl}
                  onChange={(e) => setCompetitorUrl(e.target.value)}
                  placeholder="https://competitor.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#080B12] text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                  Industry / Niche
                </label>
                <input
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  placeholder="e.g. Hospitality, SaaS"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#080B12] text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  onClick={runAutonomousAudit}
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 disabled:opacity-50 transition"
                >
                  {loading ? "Scanning..." : "Run Audit"}
                </button>
              </div>
            </div>

            {/* Compact 5-Agent Pipeline Strip */}
            <div className="mt-4 pt-4 border-t border-slate-800/70 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {nodes.map((n) => {
                const isCurrent = activeNode === n.id;
                const isDone = activeNode === "done";
                return (
                  <div
                    key={n.id}
                    className={`px-3 py-2 rounded-xl border text-xs transition ${
                      isCurrent
                        ? "bg-indigo-500/15 border-indigo-500/50 text-white"
                        : isDone
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-[#080B12]/80 border-slate-800/70 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span>STEP {n.step}</span>
                      <span>{isDone ? "✓" : isCurrent ? "●" : ""}</span>
                    </div>
                    <div className="font-semibold mt-0.5 truncate">{n.title}</div>
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                <strong>Validation / Crawl Error:</strong> {error}
              </div>
            )}
          </section>

          {/* TAB 1: EXECUTIVE OVERVIEW (Always visible & populated) */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Top 3 Quantix-Style Radial Gauge KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <RadialGauge
                  value={seoScore}
                  label="Technical SEO Health"
                  sublabel={result ? derivedDomain : "Awaiting Scan"}
                  accent="#22D3EE"
                />
                <RadialGauge
                  value={aeoScore}
                  label="Answer Engine (AEO)"
                  sublabel="Schema & Entity Clarity"
                  accent="#818CF8"
                />
                <RadialGauge
                  value={geoScore}
                  label="Generative GEO Index"
                  sublabel="AI Crawler & llms.txt"
                  accent="#34D399"
                />
              </div>

              {/* Middle Bento Row: 6-Axis Bar Chart + Live System & History Connections */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7">
                  <MultiAxisBarChart
                    scores={[
                      {
                        label: "SEO",
                        value: seoScore,
                        gradient: "linear-gradient(180deg, #22D3EE, #3B82F6)",
                      },
                      {
                        label: "AEO",
                        value: aeoScore,
                        gradient: "linear-gradient(180deg, #818CF8, #6366F1)",
                      },
                      {
                        label: "GEO",
                        value: geoScore,
                        gradient: "linear-gradient(180deg, #34D399, #10B981)",
                      },
                      {
                        label: "Tech",
                        value: techScore,
                        gradient: "linear-gradient(180deg, #FBBF24, #F59E0B)",
                      },
                      {
                        label: "Content",
                        value: contentScore,
                        gradient: "linear-gradient(180deg, #C084FC, #9333EA)",
                      },
                      {
                        label: "EEAT",
                        value: eeatScore,
                        gradient: "linear-gradient(180deg, #38BDF8, #0284C7)",
                      },
                    ]}
                  />
                </div>

                {/* System & Audit Connections Table (Quantix Bottom-Right Style) */}
                <div className="lg:col-span-5 rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-white">
                      Recent Domain Audits ({history.length})
                    </h3>
                    <button
                      onClick={() => setActiveTab("monitors")}
                      className="text-xs font-semibold text-indigo-400 hover:underline"
                    >
                      Monitors →
                    </button>
                  </div>

                  {history.length === 0 ? (
                    <div className="p-4 rounded-xl border border-slate-800 bg-[#080B12] text-xs text-slate-400 leading-relaxed">
                      Enter any live public URL above and click{" "}
                      <strong className="text-white">Run Audit</strong> to
                      populate telemetry gauges, DOM diagnostics, and AI
                      citation benchmarks.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {history.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setResult(item.fullResult)}
                          className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-800/80 bg-[#080B12]/90 hover:border-indigo-500/40 text-left transition"
                        >
                          <div className="truncate pr-2">
                            <div className="text-xs font-semibold text-white truncate">
                              {item.domain}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {item.timestamp} · {item.bugs_count} bugs
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] font-bold shrink-0">
                            <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                              SEO {item.seo_score}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                              GEO {item.geo_score}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Executive Diagnosis & Evidence (when scan exists) */}
              {result && (
                <>
                  <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                        Executive Summary · {result.audit_report?.detected_niche}
                      </span>
                      <span className="text-xs text-emerald-400 font-semibold">
                        Critic Quality: {result.quality_score ?? 90}/100
                      </span>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {result.audit_report?.executive_summary}
                    </p>
                  </div>

                  <ScoreEvidencePanel
                    checks={result.audit_report?.score_checks}
                    botPolicy={result.scraped_data?.geo_signals?.bot_policy}
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 2: TECHNICAL & BUGS (Works before and after audit) */}
          {activeTab === "bugs" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">
                    Forensic DOM & Technical Faults ({bugs.length})
                  </h2>
                  <span className="text-xs text-slate-400">
                    {result ? derivedDomain : "Run audit to inspect live DOM"}
                  </span>
                </div>

                {!result ? (
                  <div className="p-6 rounded-xl border border-slate-800 bg-[#080B12] text-center space-y-3">
                    <p className="text-xs text-slate-400">
                      No active DOM crawl loaded yet. Click below to scan{" "}
                      <strong className="text-white">{derivedDomain}</strong>.
                    </p>
                    <button
                      onClick={runAutonomousAudit}
                      disabled={loading}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                    >
                      {loading ? "Scanning..." : "Scan Domain Now"}
                    </button>
                  </div>
                ) : bugs.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                    Zero critical viewport, mixed-content, or dead-link faults
                    detected on {derivedDomain}.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {bugs.map((b: any, i: number) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl border border-slate-800 bg-[#080B12] space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">
                            {b.type}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400">
                            {b.severity}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{b.detail}</p>
                        <p className="text-xs text-emerald-400 font-mono">
                          Fix: {b.fix}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Crawl Telemetry</h3>
                <div className="space-y-2.5 text-xs">
                  {[
                    { k: "Pages Crawled", v: forensics?.pages_crawled ?? "—" },
                    { k: "Word Count", v: forensics?.word_count ?? "—" },
                    {
                      k: "Missing Alt Tags",
                      v: result
                        ? `${forensics?.images_missing_alt ?? 0} / ${
                            forensics?.total_images ?? 0
                          }`
                        : "—",
                    },
                    {
                      k: "HTTPS / HSTS / CSP",
                      v: result
                        ? `${security?.https ? "Yes" : "No"} · ${
                            security?.hsts ? "Yes" : "No"
                          } · ${security?.csp ? "Yes" : "No"}`
                        : "—",
                    },
                    {
                      k: "Response Latency",
                      v: result
                        ? `${result.scraped_data?.seo_signals?.latency_ms} ms`
                        : "—",
                    },
                  ].map((row) => (
                    <div
                      key={row.k}
                      className="flex justify-between py-2 border-b border-slate-800/80"
                    >
                      <span className="text-slate-400">{row.k}</span>
                      <span className="font-semibold text-slate-200">
                        {row.v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE AI CITATIONS & MONITORS */}
          {activeTab === "monitors" && (
            <VisibilityMonitorPanel
              defaultUrl={result?.target_url || url}
              defaultDomain={result?.scraped_data?.domain || derivedDomain}
              defaultNiche={result?.audit_report?.detected_niche || niche}
              latestSeoScore={result?.audit_report?.seo_score}
              latestGeoScore={result?.audit_report?.geo_score}
            />
          )}

          {/* TAB 4: SERP & AI SANDBOX (Works anytime) */}
          {activeTab === "simulator" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    Google SERP Snippet Simulator
                  </h3>
                  <div className="flex rounded-xl border border-slate-800 bg-[#080B12] p-1 text-xs">
                    <button
                      onClick={() => setPreviewDevice("desktop")}
                      className={`px-3 py-1 rounded-lg font-medium ${
                        previewDevice === "desktop"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400"
                      }`}
                    >
                      Desktop
                    </button>
                    <button
                      onClick={() => setPreviewDevice("mobile")}
                      className={`px-3 py-1 rounded-lg font-medium ${
                        previewDevice === "mobile"
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400"
                      }`}
                    >
                      Mobile
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>SEO Title Tag</span>
                      <span>{simTitle.length} / 60 chars</span>
                    </div>
                    <input
                      value={simTitle}
                      onChange={(e) => setSimTitle(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-[#080B12] text-xs text-white"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>Meta Description</span>
                      <span>{simDesc.length} / 155 chars</span>
                    </div>
                    <textarea
                      rows={3}
                      value={simDesc}
                      onChange={(e) => setSimDesc(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-800 bg-[#080B12] text-xs text-white"
                    />
                  </div>
                </div>

                <div
                  className={`mx-auto p-4 rounded-2xl bg-white text-slate-900 border border-slate-200 ${
                    previewDevice === "mobile" ? "max-w-[360px]" : "w-full"
                  }`}
                >
                  <div className="text-[11px] text-slate-500 truncate">
                    {url}
                  </div>
                  <div className="text-base font-medium text-[#1a0dab] leading-snug mt-0.5 line-clamp-2">
                    {simTitle}
                  </div>
                  <div className="text-xs text-[#4d5156] mt-1 line-clamp-3">
                    {simDesc}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Buyer Intent AI Citation Simulations
                </h3>
                {(result?.visibility_report?.prompt_simulations || []).length ===
                0 ? (
                  <p className="text-xs text-slate-400">
                    Run an audit to simulate buyer prompts across ChatGPT,
                    Perplexity, and Gemini for {derivedDomain}.
                  </p>
                ) : (
                  (result.visibility_report.prompt_simulations || []).map(
                    (sim: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-800 bg-[#080B12] space-y-1"
                      >
                        <div className="text-xs font-bold text-white">
                          &ldquo;{sim.buyer_prompt}&rdquo;
                        </div>
                        <div className="text-[11px] text-indigo-400">
                          {sim.brand_mentioned ? "Likely Cited" : "Omitted"} ·
                          Leader: {sim.likely_winner}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {sim.win_strategy}
                        </p>
                      </div>
                    )
                  )
                )}
              </div>
            </div>
          )}

          {/* TAB 5: COMPETITOR RADAR */}
          {activeTab === "competitors" && (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Competitive Benchmark & Market Gaps
                </h3>
                {liveComp && (
                  <span className="text-xs text-emerald-400 font-semibold">
                    Live Crawl vs {liveComp.domain}
                  </span>
                )}
              </div>

              {!result ? (
                <p className="text-xs text-slate-400">
                  Enter a target URL (and optional competitor URL) above and click{" "}
                  <strong className="text-white">Run Audit</strong> to generate a
                  head-to-head benchmark.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(result.audit_report?.competitors || []).map(
                    (c: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-800 bg-[#080B12] space-y-2"
                      >
                        <div className="text-xs font-bold text-white">
                          {c.competitor_name}
                        </div>
                        <div className="text-[11px] text-cyan-400 font-semibold">
                          SEO {c.estimated_seo_score} · AEO{" "}
                          {c.estimated_aeo_score} · GEO {c.estimated_geo_score}
                        </div>
                        <p className="text-xs text-slate-400">
                          {c.strength_summary}
                        </p>
                        <p className="text-xs text-emerald-400">
                          Opportunity: {c.opportunity_gap}
                        </p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: KEYWORDS */}
          {activeTab === "keywords" && (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">
                High-Intent Keywords & AI Prompt Triggers
              </h3>
              {keywords.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Run an audit on {derivedDomain} to extract commercial search
                  terms and generative AI prompt triggers.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-4">Keyword</th>
                        <th className="py-2 pr-4">Intent</th>
                        <th className="py-2 pr-4">AI Prompt Trigger</th>
                        <th className="py-2">Priority</th>
                      </tr>
                    </thead>
                    <tbody>
                      {keywords.map((kw: any, i: number) => (
                        <tr key={i} className="border-b border-slate-800/60">
                          <td className="py-3 pr-4 font-bold text-white">
                            {kw.keyword}
                          </td>
                          <td className="py-3 pr-4 text-indigo-400">
                            {kw.intent}
                          </td>
                          <td className="py-3 pr-4 text-slate-400">
                            &ldquo;{kw.ai_prompt_trigger}&rdquo;
                          </td>
                          <td className="py-3 text-emerald-400 font-semibold">
                            {kw.priority}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: JSON-LD & LLMS.TXT ARTIFACTS */}
          {activeTab === "artifacts" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {[
                {
                  key: "llms",
                  title: "Generated /llms.txt",
                  code:
                    result?.strategy_report?.generated_llms_txt ||
                    `# ${derivedDomain}\n> AI-readable site summary.\n\n## Core Pages\n- [Home](${url})`,
                },
                {
                  key: "jsonld",
                  title: "Schema.org JSON-LD",
                  code:
                    result?.strategy_report?.generated_json_ld ||
                    JSON.stringify(
                      {
                        "@context": "https://schema.org",
                        "@type": "Organization",
                        name: derivedDomain,
                        url,
                      },
                      null,
                      2
                    ),
                },
                {
                  key: "robots",
                  title: "AI-Ready robots.txt",
                  code:
                    result?.strategy_report?.generated_robots_txt ||
                    `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /`,
                },
              ].map((art) => (
                <div
                  key={art.key}
                  className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      {art.title}
                    </span>
                    <button
                      onClick={() => copyText(art.key, art.code)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-700 bg-[#080B12] text-slate-300 hover:border-indigo-500"
                    >
                      {copiedKey === art.key ? "Copied!" : "Copy"}
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl border border-slate-800 bg-[#080B12] text-[11px] text-slate-300 overflow-x-auto whitespace-pre-wrap max-h-64">
                    {art.code}
                  </pre>
                </div>
              ))}
            </div>
          )}

          {/* TAB 8: GROWTH ROADMAP */}
          {activeTab === "roadmap" && (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">
                3-Week Execution Roadmap
              </h3>
              {(result?.strategy_report?.roadmap || []).length === 0 ? (
                <p className="text-xs text-slate-400">
                  Run an audit on {derivedDomain} to generate a prioritized
                  week-by-week technical and AI visibility roadmap.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(result.strategy_report.roadmap || []).map(
                    (rm: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-800 bg-[#080B12] space-y-1.5 text-xs"
                      >
                        <div className="font-bold text-indigo-400">
                          {rm.week}: {rm.action_title}
                        </div>
                        <p className="text-slate-400">
                          {rm.implementation_details}
                        </p>
                        <p className="text-emerald-400 font-medium">
                          Impact: {rm.expected_impact}
                        </p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* Always-Active Apex Co-Pilot Panel */}
          <section className="no-print rounded-2xl border border-slate-800/80 bg-[#0F1420]/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">
                  SearchPulse Apex Co-Pilot
                </h3>
                <p className="text-xs text-slate-400">
                  Ask for code fixes, Schema patches, or a client outreach pitch
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Generate code patches for detected bugs",
                  "Write a client outreach email from this audit",
                  "How do I improve GEO score fast?",
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => askCoPilot(q)}
                    className="px-3 py-1.5 rounded-xl text-[11px] border border-slate-800 bg-[#080B12] text-slate-300 hover:border-indigo-500/50 transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {messages.length > 0 && (
              <div className="space-y-2.5 max-h-60 overflow-y-auto p-3.5 rounded-xl border border-slate-800 bg-[#080B12]">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`text-xs leading-relaxed whitespace-pre-wrap ${
                      m.role === "user"
                        ? "text-indigo-400 font-semibold"
                        : "text-slate-200"
                    }`}
                  >
                    <span className="uppercase text-[10px] mr-2 text-slate-500">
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
                placeholder="Ask Co-Pilot anything about your site or audit..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-800 bg-[#080B12] text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => askCoPilot()}
                disabled={chatLoading}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs disabled:opacity-50 transition"
              >
                {chatLoading ? "Thinking..." : "Ask Co-Pilot"}
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}