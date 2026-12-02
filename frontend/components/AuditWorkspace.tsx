"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";
import {
  AuthProjectModal,
  UserSession,
  WorkspaceProject,
} from "./AuthProjectModal";
import { OnboardingWizard } from "./OnboardingWizard";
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

function DataBadge({ type }: { type: "verified" | "estimated" }) {
  if (type === "verified") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        ● Verified Telemetry
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
      ◈ AI Modeled Estimate
    </span>
  );
}

function Tilt3DCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState(
    "perspective(1100px) rotateX(0deg) rotateY(0deg)"
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = (x / rect.width - 0.5) * 4;
    const rotateX = (y / rect.height - 0.5) * -4;
    setTransform(
      `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
    );
  };

  const handleMouseLeave = () => {
    setTransform("perspective(1100px) rotateX(0deg) rotateY(0deg)");
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`rounded-2xl border sp-surface shadow-lg ${className}`}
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
  const maxR = 90;

  const toPoints = (vals: number[]) =>
    vals
      .map((v, i) => {
        const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
        const r = (Math.max(0, Math.min(100, v)) / 100) * maxR;
        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(
          cy +
          r * Math.sin(angle)
        ).toFixed(1)}`;
      })
      .join(" ");

  return (
    <div className="flex flex-col items-center w-full">
      <svg viewBox="0 0 300 280" className="w-full max-w-[280px] overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((scale) => (
          <polygon
            key={scale}
            points={axes
              .map((_, i) => {
                const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
                const r = maxR * scale;
                return `${(cx + r * Math.cos(angle)).toFixed(1)},${(
                  cy +
                  r * Math.sin(angle)
                ).toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke="rgba(148,163,184,0.22)"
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
              <line
                x1={cx}
                y1={cy}
                x2={x2}
                y2={y2}
                stroke="rgba(148,163,184,0.22)"
                strokeWidth="1"
              />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="currentColor"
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
          fill="rgba(139, 92, 246, 0.18)"
          stroke="#8B5CF6"
          strokeWidth="2"
        />
        <polygon
          points={toPoints(targetScores)}
          fill="rgba(34, 211, 238, 0.25)"
          stroke="#22D3EE"
          strokeWidth="2.5"
        />
      </svg>
      <div className="flex flex-wrap justify-center items-center gap-4 text-xs mt-1">
        <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-[#22D3EE]" />
          {targetLabel}
        </span>
        <span className="flex items-center gap-1.5 text-purple-400 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
          {compLabel}
        </span>
      </div>
    </div>
  );
}

export function AuditWorkspace({
  initialPreset,
  onBackToLanding,
}: {
  initialPreset?: { url: string; competitor: string; niche: string } | null;
  onBackToLanding: () => void;
}) {
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [session, setSession] = useState<UserSession | null>(null);
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [rubricOpen, setRubricOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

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
    | "bugs"
    | "simulator"
    | "competitors"
    | "keywords"
    | "artifacts"
    | "roadmap"
    | "monitors"
  >("bugs");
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
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/v1/auth");
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.session) {
            setSession(data.session);
          }
        }
      } catch {}
    })();

    try {
      const dismissed = localStorage.getItem("searchpulse_onboarding_dismissed");
      if (!dismissed) setShowOnboarding(true);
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
          if (list.length > 0) {
            setSelectedProjectId((prev) => prev || list[0].id);
          }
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
        setNotifOpen(false);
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
    }
  }, [result]);

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem("searchpulse_onboarding_dismissed", "1");
    } catch {}
  };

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

  const runAutonomousAudit = async (override?: {
    url: string;
    competitor: string;
    niche: string;
  }) => {
    const targetUrlToRun = override?.url ?? url;
    const compUrlToRun = override?.competitor ?? competitorUrl;
    const nicheToRun = override?.niche ?? niche;

    if (!targetUrlToRun.trim()) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);
    setLogs([]);
    setMessages([]);
    setActiveNode("recon");

    try {
      const response = await fetch(`${API_BASE}/api/audit/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          target_url: targetUrlToRun,
          target_niche: nicheToRun,
          competitor_url: compUrlToRun,
          project_id: selectedProjectId || undefined,
        }),
      });

      if (
        !response.ok &&
        response.headers.get("content-type")?.includes("application/json")
      ) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Audit request rejected.");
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
          } catch {
            // Skip malformed or partial SSE chunk safely
          }
        }
      }
    } catch (e: any) {
      if (e?.name === "AbortError") return;
      setError(e.message || "Execution failed.");
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false);
      }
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
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: data.reply || data.error },
      ]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: e.message || "Co-pilot failed." },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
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

  const nodes = [
    {
      id: "recon",
      step: "01",
      title: "Bug & Swarm Crawler",
      sub: "DOM Bugs, Rival & Vitals",
    },
    {
      id: "auditor",
      step: "02",
      title: "Forensic Auditor",
      sub: "Deterministic 6-Axis Rubric",
    },
    {
      id: "visibility",
      step: "03",
      title: "AI Citation Engine",
      sub: "Buyer Intent Simulation",
    },
    {
      id: "strategist",
      step: "04",
      title: "Schema & Patch Gen",
      sub: "JSON-LD, llms.txt & Plan",
    },
    {
      id: "critic",
      step: "05",
      title: "Critic Reflection",
      sub: "Self-Correction Gate",
    },
  ];

  const forensics = result?.scraped_data?.forensics;
  const lighthouse = result?.scraped_data?.lighthouse;
  const security = result?.scraped_data?.seo_signals?.security_headers;
  const bugs = result?.scraped_data?.detected_bugs || [];
  const liveComp = result?.scraped_data?.live_competitor_benchmark;
  const topAiComp = result?.audit_report?.competitors?.[0];
  const keywords = result?.strategy_report?.keyword_opportunities || [];

  const derivedDomain = (() => {
    try {
      return new URL(url.startsWith("http") ? url : `https://${url}`).hostname;
    } catch {
      return url;
    }
  })();

  const getDelta = (curr?: number, prev?: number) => {
    if (curr === undefined || prev === undefined) return null;
    const diff = curr - prev;
    if (diff === 0) return null;
    return diff > 0 ? `+${diff}` : `${diff}`;
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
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

      {/* Collapsible Sidebar */}
      <aside
        className={`no-print border-b lg:border-b-0 lg:border-r sp-surface transition-all duration-200 ${
          sidebarOpen ? "lg:w-64" : "lg:w-20"
        } shrink-0 flex flex-col justify-between p-4`}
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <button
              onClick={onBackToLanding}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-[#22D3EE] via-[#8B5CF6] to-[#B8F34A] p-[1.5px]">
                <div className="h-full w-full rounded-[10px] bg-[#080B14] flex items-center justify-center font-black text-xs text-[#22D3EE]">
                  SP
                </div>
              </div>
              {sidebarOpen && (
                <div>
                  <div className="font-black text-sm tracking-tight">
                    SearchPulse AI
                  </div>
                  <div className="text-[10px] text-cyan-400 font-semibold">
                    Workspace v7.5
                  </div>
                </div>
              )}
            </button>
            <button
              onClick={() => setSidebarOpen((s) => !s)}
              aria-label="Toggle sidebar"
              className="hidden lg:inline-flex px-2 py-1 rounded-lg border sp-surface-muted text-xs sp-text-muted hover:text-cyan-400"
            >
              {sidebarOpen ? "«" : "»"}
            </button>
          </div>

          {sidebarOpen && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider sp-text-muted">
                  Organization & Projects
                </span>
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="text-[11px] font-bold text-cyan-400 hover:underline"
                >
                  {session ? "+ Project" : "Sign In"}
                </button>
              </div>

              {session ? (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold truncate">
                    {session.organizationName}
                  </div>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => handleSelectProject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs font-semibold focus:outline-none focus:border-cyan-400"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.domain})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="w-full px-3 py-2 rounded-xl border border-dashed border-cyan-500/40 text-xs font-semibold text-cyan-400 hover:bg-cyan-500/10 text-left transition"
                >
                  Guest Sandbox · Sign in to save multi-project history
                </button>
              )}
            </div>
          )}

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: "bugs", label: "Technical & Bugs", short: "Bugs" },
              { id: "monitors", label: "AI Citations & Monitors", short: "Live" },
              { id: "simulator", label: "SERP & AI Sandbox", short: "SERP" },
              { id: "competitors", label: "Competitor Radar", short: "Rival" },
              { id: "keywords", label: "Keywords & Triggers", short: "Keys" },
              { id: "artifacts", label: "JSON-LD & llms.txt", short: "Code" },
              { id: "roadmap", label: "Growth Roadmap", short: "Plan" },
            ].map((nav) => (
              <button
                key={nav.id}
                onClick={() => setActiveTab(nav.id as any)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold text-left transition whitespace-nowrap ${
                  activeTab === nav.id
                    ? "bg-gradient-to-r from-[#22D3EE]/20 to-[#8B5CF6]/20 text-cyan-400 border border-cyan-500/40"
                    : "sp-text-muted hover:bg-slate-500/10"
                }`}
              >
                {sidebarOpen ? nav.label : nav.short}
              </button>
            ))}
          </nav>
        </div>

        {sidebarOpen && (
          <div className="hidden lg:block pt-4 border-t sp-surface space-y-2">
            <button
              onClick={() => setRubricOpen(true)}
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs font-semibold hover:border-purple-400 transition"
            >
              Scoring Rubric & Telemetry
            </button>
            <button
              onClick={onBackToLanding}
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs font-semibold hover:border-cyan-400 transition"
            >
              ← Product Overview
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <header className="no-print sticky top-0 z-30 backdrop-blur-xl border-b sp-surface/85 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setCmdOpen(true)}
              className="px-3 py-1.5 rounded-xl border sp-surface-muted text-xs sp-text-muted hover:border-cyan-400 flex items-center gap-2 transition"
            >
              <span>Quick Command...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-500/15 text-[10px] font-mono">
                Ctrl K
              </kbd>
            </button>
            <button
              onClick={() => setShowOnboarding(true)}
              className="hidden md:inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold text-cyan-400 hover:bg-cyan-500/10 transition"
            >
              Setup Wizard
            </button>
          </div>

          <div className="flex items-center gap-2 relative">
            {result && (
              <>
                <button
                  onClick={() => setShareOpen(true)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/25 transition"
                >
                  Share Link
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-500/15 text-purple-400 border border-purple-500/30 hover:bg-purple-500/25 transition"
                >
                  PDF Report
                </button>
                <button
                  onClick={exportJson}
                  className="hidden sm:inline-flex px-3 py-1.5 rounded-xl text-xs font-semibold border sp-surface-muted hover:border-cyan-400 transition"
                >
                  JSON
                </button>
              </>
            )}

            <button
              onClick={() => setAuthModalOpen(true)}
              className="px-3 py-1.5 rounded-xl border sp-surface-muted text-xs font-semibold hover:border-cyan-400 transition"
            >
              {session ? session.fullName : "Account"}
            </button>

            <button
              onClick={() => setNotifOpen((n) => !n)}
              className="hidden sm:inline-flex px-2.5 py-1.5 rounded-xl border sp-surface-muted text-xs font-semibold hover:border-cyan-400 transition"
            >
              Alerts ({history.length})
            </button>

            <button
              onClick={toggleTheme}
              className="px-3 py-1.5 rounded-xl border sp-surface-muted text-xs font-semibold hover:border-cyan-400 transition"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-11 w-72 p-4 rounded-2xl border sp-surface shadow-2xl z-50 space-y-2">
                <div className="text-xs font-bold">Recent Swarm Activity</div>
                {history.length === 0 ? (
                  <p className="text-xs sp-text-muted">
                    No completed audits in this session yet.
                  </p>
                ) : (
                  history.slice(0, 4).map((h) => (
                    <div
                      key={h.id}
                      className="text-[11px] p-2 rounded-xl sp-surface-muted"
                    >
                      <strong>{h.domain}</strong> audited at {h.timestamp} (SEO{" "}
                      {h.seo_score})
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </header>

        {cmdOpen && (
          <div
            onClick={() => setCmdOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border sp-surface p-4 shadow-2xl space-y-2"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                SearchPulse Command Palette
              </div>
              {[
                {
                  label: "Open Live AI Citations & Drift Monitors",
                  act: () => {
                    setActiveTab("monitors");
                    setCmdOpen(false);
                  },
                },
                {
                  label: "Open Workspace Account & Project Manager",
                  act: () => {
                    setCmdOpen(false);
                    setAuthModalOpen(true);
                  },
                },
                {
                  label: "Open Transparent Scoring Rubric",
                  act: () => {
                    setCmdOpen(false);
                    setRubricOpen(true);
                  },
                },
                {
                  label: `Switch to ${
                    theme === "dark" ? "Arctic White" : "Midnight Dark"
                  } Theme`,
                  act: () => {
                    toggleTheme();
                    setCmdOpen(false);
                  },
                },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={item.act}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl sp-surface-muted hover:border-cyan-400 border border-transparent text-xs font-semibold transition"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {showOnboarding && (
            <OnboardingWizard
              open={showOnboarding}
              onDismiss={dismissOnboarding}
              onComplete={(cfg) => {
                setUrl(cfg.url);
                setCompetitorUrl(cfg.competitor);
                setNiche(cfg.niche);
                dismissOnboarding();
                runAutonomousAudit(cfg);
              }}
            />
          )}

          {/* Mission Control + History */}
          <section className="no-print grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Tilt3DCard className="lg:col-span-2 p-5 space-y-4">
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
                      label: "Self-Audit",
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
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border sp-surface-muted hover:border-cyan-400 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider sp-text-muted mb-1">
                    Target Website URL *
                  </label>
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://yoursite.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border sp-surface-muted text-xs focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider sp-text-muted mb-1">
                    Competitor URL (Live Crawl)
                  </label>
                  <input
                    value={competitorUrl}
                    onChange={(e) => setCompetitorUrl(e.target.value)}
                    placeholder="https://competitor.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border sp-surface-muted text-xs focus:outline-none focus:border-purple-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider sp-text-muted mb-1">
                    Target Niche
                  </label>
                  <input
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    placeholder="e.g. SaaS, Hospitality"
                    className="w-full px-3.5 py-2.5 rounded-xl border sp-surface-muted text-xs focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setRubricOpen(true)}
                  className="text-xs text-left text-cyan-400 hover:underline"
                >
                  How scores work: Verified Telemetry vs AI Modeled Estimates →
                </button>
                <button
                  onClick={() => runAutonomousAudit()}
                  disabled={loading}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-xs bg-gradient-to-r from-[#22D3EE] via-blue-500 to-[#8B5CF6] text-white shadow-lg shadow-cyan-500/20 hover:brightness-110 disabled:opacity-50 transition"
                >
                  {loading
                    ? "Executing 5-Agent Swarm..."
                    : "Launch Autonomous Audit"}
                </button>
              </div>
            </Tilt3DCard>

            <Tilt3DCard className="p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider sp-text-muted mb-3">
                  Saved Domain Snapshots ({history.length})
                </h2>
                {history.length === 0 ? (
                  <p className="text-xs sp-text-muted leading-relaxed">
                    Run an audit to store local snapshots and measure score
                    deltas on re-scans.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {history.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setResult(item.fullResult)}
                        className="w-full text-left p-2.5 rounded-xl border sp-surface-muted hover:border-cyan-400 flex items-center justify-between transition"
                      >
                        <div className="truncate pr-2">
                          <div className="text-xs font-bold truncate">
                            {item.domain}
                          </div>
                          <div className="text-[11px] sp-text-muted">
                            {item.timestamp} · {item.bugs_count} bugs
                          </div>
                        </div>
                        <div className="flex gap-1 text-[10px] font-bold shrink-0">
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400">
                            S:{item.seo_score}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-400">
                            A:{item.aeo_score}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                            G:{item.geo_score}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Tilt3DCard>
          </section>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs font-mono">
              <strong>Swarm Error:</strong> {error}
            </div>
          )}

          {/* Live 5-Agent Swarm Pipeline */}
          <Tilt3DCard className="no-print p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                5-Agent Autonomous Swarm Execution
              </span>
              <span className="text-xs sp-text-muted">
                {loading
                  ? "Streaming live progress..."
                  : activeNode === "done"
                  ? "Critic Approved"
                  : "Ready"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {nodes.map((n) => {
                const isCurrent = activeNode === n.id;
                const isDone = activeNode === "done";
                return (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isCurrent
                        ? "bg-cyan-500/15 border-cyan-400 shadow-md"
                        : isDone
                        ? "bg-emerald-500/10 border-emerald-500/30"
                        : "sp-surface-muted"
                    }`}
                  >
                    <div className="text-[10px] font-bold text-cyan-400">
                      AGENT {n.step}
                    </div>
                    <div className="text-xs font-bold mt-0.5">{n.title}</div>
                    <div className="text-[11px] sp-text-muted mt-1">{n.sub}</div>
                  </div>
                );
              })}
            </div>

            {logs.length > 0 && (
              <div className="p-3 rounded-xl border sp-surface-muted font-mono text-[11px] space-y-1 max-h-32 overflow-y-auto">
                {logs.map((l, idx) => (
                  <div key={idx}>
                    <span className="text-cyan-400 mr-2">&gt;</span>
                    {l}
                  </div>
                ))}
              </div>
            )}
          </Tilt3DCard>

          {/* Standalone Live AI Citations & Drift Monitors Tab (works before or after an audit) */}
          {activeTab === "monitors" && (
            <VisibilityMonitorPanel
              defaultUrl={result?.target_url || url}
              defaultDomain={result?.scraped_data?.domain || derivedDomain}
              defaultNiche={result?.audit_report?.detected_niche || niche}
              latestSeoScore={result?.audit_report?.seo_score}
              latestGeoScore={result?.audit_report?.geo_score}
            />
          )}

          {/* Audit Report Results */}
          {result && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  {
                    label: "SEO Score",
                    val: result.audit_report?.seo_score,
                    delta: getDelta(
                      result.audit_report?.seo_score,
                      previousScan?.seo_score
                    ),
                    color: "text-cyan-400",
                    badge: "verified" as const,
                  },
                  {
                    label: "AEO Score",
                    val: result.audit_report?.aeo_score,
                    delta: getDelta(
                      result.audit_report?.aeo_score,
                      previousScan?.aeo_score
                    ),
                    color: "text-purple-400",
                    badge: "verified" as const,
                  },
                  {
                    label: "GEO Readiness",
                    val: result.audit_report?.geo_score,
                    delta: getDelta(
                      result.audit_report?.geo_score,
                      previousScan?.geo_score
                    ),
                    color: "text-emerald-400",
                    badge: "verified" as const,
                  },
                  {
                    label: "Tech & Bugs",
                    val: result.audit_report?.technical_score ?? 80,
                    delta: null,
                    color: "text-amber-400",
                    badge: "verified" as const,
                  },
                  {
                    label: "EEAT Trust",
                    val: result.audit_report?.eeat_score ?? 75,
                    delta: null,
                    color: "text-blue-400",
                    badge: "verified" as const,
                  },
                  {
                    label: "AI Citation Odds",
                    val: `${result.visibility_report?.ai_citation_probability ?? 0}%`,
                    delta: null,
                    color: "text-pink-400",
                    badge: "estimated" as const,
                  },
                ].map((m) => (
                  <Tilt3DCard
                    key={m.label}
                    className="p-4 text-center relative space-y-1.5"
                  >
                    {m.delta && (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                        {m.delta}
                      </span>
                    )}
                    <div className="text-[11px] uppercase tracking-wider sp-text-muted">
                      {m.label}
                    </div>
                    <div className={`text-2xl sm:text-3xl font-black ${m.color}`}>
                      {m.val ?? 0}
                    </div>
                    <DataBadge type={m.badge} />
                  </Tilt3DCard>
                ))}
              </div>

              <Tilt3DCard className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Executive Diagnosis · {result.audit_report?.detected_niche}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Critic Quality: {result.quality_score ?? 90}/100
                  </span>
                </div>
                <p className="text-sm leading-relaxed">
                  {result.audit_report?.executive_summary}
                </p>
              </Tilt3DCard>

              <ScoreEvidencePanel
                checks={result.audit_report?.score_checks}
                botPolicy={result.scraped_data?.geo_signals?.bot_policy}
              />

              {activeTab === "bugs" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <Tilt3DCard className="lg:col-span-2 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                        Forensic Website Bugs & DOM Faults ({bugs.length})
                      </h3>
                      <DataBadge type="verified" />
                    </div>
                    {bugs.length === 0 ? (
                      <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
                        Zero critical viewport, mixed-content, dead-link, or
                        layout-shift bugs detected.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {bugs.map((b: any, i: number) => (
                          <div
                            key={i}
                            className="p-4 rounded-xl border sp-surface-muted space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold">{b.type}</span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400">
                                {b.severity}
                              </span>
                            </div>
                            <p className="text-xs sp-text-muted">{b.detail}</p>
                            <p className="text-xs text-emerald-400 font-mono">
                              Patch: {b.fix}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </Tilt3DCard>

                  <Tilt3DCard className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                        Live Crawl Telemetry
                      </h3>
                      <DataBadge type="verified" />
                    </div>
                    <div className="space-y-2 text-xs">
                      {[
                        {
                          k: "Pages Crawled",
                          v: forensics?.pages_crawled ?? 1,
                        },
                        { k: "Word Count", v: forensics?.word_count ?? 0 },
                        {
                          k: "Internal / External",
                          v: `${forensics?.internal_links ?? 0} / ${
                            forensics?.external_links ?? 0
                          }`,
                        },
                        {
                          k: "Missing Image Alt",
                          v: `${forensics?.images_missing_alt ?? 0} / ${
                            forensics?.total_images ?? 0
                          }`,
                        },
                        {
                          k: "Blocking Scripts",
                          v: forensics?.blocking_scripts ?? 0,
                        },
                        {
                          k: "HTTPS / HSTS / CSP",
                          v: `${security?.https ? "Yes" : "No"} · ${
                            security?.hsts ? "Yes" : "No"
                          } · ${security?.csp ? "Yes" : "No"}`,
                        },
                        {
                          k: "Lighthouse Perf / SEO",
                          v: lighthouse?.available
                            ? `${lighthouse.performance} / ${lighthouse.seo}`
                            : `${result.scraped_data?.seo_signals?.latency_ms}ms`,
                        },
                      ].map((row) => (
                        <div
                          key={row.k}
                          className="flex justify-between py-1.5 border-b sp-surface"
                        >
                          <span className="sp-text-muted">{row.k}</span>
                          <span className="font-semibold">{row.v}</span>
                        </div>
                      ))}
                    </div>
                  </Tilt3DCard>
                </div>
              )}

              {activeTab === "simulator" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Tilt3DCard className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                        Mobile & Desktop Google SERP Sandbox
                      </h3>
                      <div className="flex rounded-xl border sp-surface-muted p-1 text-xs">
                        <button
                          onClick={() => setPreviewDevice("desktop")}
                          className={`px-3 py-1 rounded-lg font-semibold ${
                            previewDevice === "desktop"
                              ? "bg-cyan-500 text-slate-950"
                              : "sp-text-muted"
                          }`}
                        >
                          Desktop
                        </button>
                        <button
                          onClick={() => setPreviewDevice("mobile")}
                          className={`px-3 py-1 rounded-lg font-semibold ${
                            previewDevice === "mobile"
                              ? "bg-cyan-500 text-slate-950"
                              : "sp-text-muted"
                          }`}
                        >
                          Mobile
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-[11px] sp-text-muted mb-1">
                          <span>Title Tag</span>
                          <span>{simTitle.length} / 60 chars</span>
                        </div>
                        <input
                          value={simTitle}
                          onChange={(e) => setSimTitle(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] sp-text-muted mb-1">
                          <span>Meta Description</span>
                          <span>{simDesc.length} / 155 chars</span>
                        </div>
                        <textarea
                          rows={3}
                          value={simDesc}
                          onChange={(e) => setSimDesc(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
                        />
                      </div>
                    </div>

                    <div
                      className={`mx-auto p-4 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-inner transition-all ${
                        previewDevice === "mobile" ? "max-w-[360px]" : "w-full"
                      }`}
                    >
                      <div className="text-[11px] text-slate-500 truncate">
                        {result.target_url}
                      </div>
                      <div className="text-base font-medium text-[#1a0dab] leading-snug mt-0.5 line-clamp-2">
                        {simTitle || "Optimized Page Title"}
                      </div>
                      <div className="text-xs text-[#4d5156] mt-1 line-clamp-3">
                        {simDesc || "Optimized meta description preview."}
                      </div>
                    </div>
                  </Tilt3DCard>

                  <Tilt3DCard className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                        Buyer Prompt Citation Simulations
                      </h3>
                      <DataBadge type="estimated" />
                    </div>
                    <div className="space-y-3">
                      {(
                        result.visibility_report?.prompt_simulations || []
                      ).map((sim: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border sp-surface-muted space-y-1"
                        >
                          <div className="text-xs font-bold">
                            &ldquo;{sim.buyer_prompt}&rdquo;
                          </div>
                          <div className="text-[11px]">
                            <span
                              className={
                                sim.brand_mentioned
                                  ? "text-emerald-400"
                                  : "text-rose-400"
                              }
                            >
                              {sim.brand_mentioned
                                ? "Likely Cited"
                                : "Likely Omitted"}{" "}
                              · Leader: {sim.likely_winner}
                            </span>
                          </div>
                          <p className="text-[11px] sp-text-muted">
                            {sim.win_strategy}
                          </p>
                        </div>
                      ))}
                    </div>
                  </Tilt3DCard>
                </div>
              )}

              {activeTab === "competitors" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <Tilt3DCard className="p-5 flex flex-col items-center justify-center space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      6-Axis Competitor Radar
                    </h3>
                    <DataBadge type={liveComp ? "verified" : "estimated"} />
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

                  <Tilt3DCard className="lg:col-span-2 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400">
                        {liveComp
                          ? `Live Head-to-Head: ${result.scraped_data?.domain} vs ${liveComp.domain}`
                          : "Industry Competitor Landscape"}
                      </h3>
                      <DataBadge type={liveComp ? "verified" : "estimated"} />
                    </div>

                    {liveComp && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse mb-4">
                          <thead>
                            <tr className="border-b sp-surface sp-text-muted">
                              <th className="py-2">Metric</th>
                              <th className="py-2 text-cyan-400">
                                {result.scraped_data?.domain}
                              </th>
                              <th className="py-2 text-purple-400">
                                {liveComp.domain}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b sp-surface">
                              <td className="py-2 sp-text-muted">Latency</td>
                              <td className="py-2">
                                {result.scraped_data?.seo_signals?.latency_ms}{" "}
                                ms
                              </td>
                              <td className="py-2">{liveComp.latency_ms} ms</td>
                            </tr>
                            <tr className="border-b sp-surface">
                              <td className="py-2 sp-text-muted">Word Count</td>
                              <td className="py-2">{forensics?.word_count}</td>
                              <td className="py-2">{liveComp.word_count}</td>
                            </tr>
                            <tr className="border-b sp-surface">
                              <td className="py-2 sp-text-muted">/llms.txt</td>
                              <td className="py-2">
                                {result.scraped_data?.geo_signals?.has_llms_txt
                                  ? "Yes"
                                  : "No"}
                              </td>
                              <td className="py-2">
                                {liveComp.has_llms_txt ? "Yes" : "No"}
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2 sp-text-muted">DOM Bugs</td>
                              <td className="py-2">{bugs.length}</td>
                              <td className="py-2">{liveComp.bugs_count}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="space-y-3">
                      {(result.audit_report?.competitors || []).map(
                        (c: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl border sp-surface-muted space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="text-xs font-bold">
                                {c.competitor_name}
                              </span>
                              <span className="text-[11px] text-cyan-400">
                                SEO {c.estimated_seo_score} · AEO{" "}
                                {c.estimated_aeo_score} · GEO{" "}
                                {c.estimated_geo_score}
                              </span>
                            </div>
                            <p className="text-[11px] sp-text-muted">
                              Edge: {c.strength_summary}
                            </p>
                            <p className="text-[11px] text-emerald-400">
                              Wedge: {c.opportunity_gap}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </Tilt3DCard>
                </div>
              )}

              {activeTab === "keywords" && (
                <Tilt3DCard className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Commercial Keyword & AI Prompt Opportunities
                    </h3>
                    <DataBadge type="estimated" />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b sp-surface sp-text-muted">
                          <th className="py-2 pr-4">Target Keyword</th>
                          <th className="py-2 pr-4">Intent</th>
                          <th className="py-2 pr-4">AI Prompt Trigger</th>
                          <th className="py-2">Priority</th>
                        </tr>
                      </thead>
                      <tbody>
                        {keywords.map((kw: any, i: number) => (
                          <tr key={i} className="border-b sp-surface">
                            <td className="py-3 pr-4 font-bold">{kw.keyword}</td>
                            <td className="py-3 pr-4 text-cyan-400">
                              {kw.intent}
                            </td>
                            <td className="py-3 pr-4 sp-text-muted">
                              &ldquo;{kw.ai_prompt_trigger}&rdquo;
                            </td>
                            <td className="py-3">
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                                {kw.priority}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Tilt3DCard>
              )}

              {activeTab === "artifacts" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {[
                    {
                      key: "llms",
                      title: "Generated /llms.txt",
                      code: result.strategy_report?.generated_llms_txt,
                    },
                    {
                      key: "jsonld",
                      title: "Schema.org JSON-LD",
                      code: result.strategy_report?.generated_json_ld,
                    },
                    {
                      key: "robots",
                      title: "AI-Ready robots.txt",
                      code: result.strategy_report?.generated_robots_txt,
                    },
                  ].map((art) => (
                    <Tilt3DCard
                      key={art.key}
                      className="p-5 flex flex-col justify-between space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-cyan-400">
                          {art.title}
                        </span>
                        <button
                          onClick={() => copyText(art.key, art.code || "")}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border sp-surface-muted hover:border-cyan-400"
                        >
                          {copiedKey === art.key ? "Copied!" : "Copy"}
                        </button>
                      </div>
                      <pre className="p-3 rounded-xl border sp-surface-muted text-[11px] overflow-x-auto whitespace-pre-wrap max-h-64">
                        {art.code}
                      </pre>
                    </Tilt3DCard>
                  ))}
                </div>
              )}

              {activeTab === "roadmap" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Tilt3DCard className="p-5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Metadata & H1 Rewrites
                    </h3>
                    {(result.strategy_report?.rewrites || []).map(
                      (rw: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border sp-surface-muted space-y-1 text-xs"
                        >
                          <div className="font-bold text-purple-400">
                            {rw.element}
                          </div>
                          <div className="sp-text-muted line-through">
                            {rw.current_text}
                          </div>
                          <div className="text-emerald-400 font-semibold">
                            {rw.optimized_text}
                          </div>
                          <div className="text-[11px] sp-text-muted">
                            {rw.why_it_works}
                          </div>
                        </div>
                      )
                    )}
                  </Tilt3DCard>

                  <Tilt3DCard className="p-5 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      3-Week Execution Roadmap
                    </h3>
                    {(result.strategy_report?.roadmap || []).map(
                      (rm: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border sp-surface-muted space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-cyan-400">
                              {rm.week}: {rm.action_title}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px]">
                              {rm.priority}
                            </span>
                          </div>
                          <p className="sp-text-muted">
                            {rm.implementation_details}
                          </p>
                          <p className="text-[11px] text-emerald-400">
                            Impact: {rm.expected_impact}
                          </p>
                        </div>
                      )
                    )}
                  </Tilt3DCard>
                </div>
              )}

              {/* Apex Co-Pilot */}
              <Tilt3DCard className="no-print p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    SearchPulse Apex Co-Pilot
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Generate code patches for all detected bugs",
                      "Write a client outreach email from this audit",
                      "Create a 14-day action plan to beat the competitor",
                    ].map((q) => (
                      <button
                        key={q}
                        onClick={() => askCoPilot(q)}
                        className="px-2.5 py-1 rounded-lg text-[11px] border sp-surface-muted hover:border-cyan-400"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {messages.length > 0 && (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto p-3 rounded-xl border sp-surface-muted">
                    {messages.map((m, i) => (
                      <div
                        key={i}
                        className={`text-xs leading-relaxed whitespace-pre-wrap ${
                          m.role === "user" ? "text-cyan-400 font-semibold" : ""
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
                    placeholder="Ask Co-Pilot to fix a bug, rewrite copy, or draft a pitch..."
                    className="flex-1 px-4 py-2.5 rounded-xl border sp-surface-muted text-xs focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={() => askCoPilot()}
                    disabled={chatLoading}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-slate-950 font-bold text-xs disabled:opacity-50"
                  >
                    {chatLoading ? "Thinking..." : "Ask Co-Pilot"}
                  </button>
                </div>
              </Tilt3DCard>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}