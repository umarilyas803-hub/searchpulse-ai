"use client";

import React, { useState } from "react";

export interface UserSession {
  userId: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  role: "owner" | "admin" | "member" | "client_viewer";
}

export interface WorkspaceProject {
  id: string;
  name: string;
  domain: string;
  target_url: string;
  target_niche: string;
}

interface AuthProjectModalProps {
  open: boolean;
  onClose: () => void;
  session: UserSession | null;
  onSessionChange: (session: UserSession | null) => void;
  onProjectCreated: (project: WorkspaceProject) => void;
}

export function AuthProjectModal({
  open,
  onClose,
  session,
  onSessionChange,
  onProjectCreated,
}: AuthProjectModalProps) {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");

  const [projName, setProjName] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [projNiche, setProjNiche] = useState("SaaS & Technology");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          email,
          password,
          full_name: fullName,
          organization_name: orgName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed.");
      onSessionChange(data.session);
      setFeedback({ type: "ok", text: `Signed in to ${data.session.organizationName}.` });
    } catch (err: any) {
      setFeedback({ type: "err", text: err.message || "Request failed." });
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      onSessionChange(null);
      setFeedback({ type: "ok", text: "Signed out of workspace." });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: projName,
          target_url: projUrl,
          target_niche: projNiche,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create project.");
      onProjectCreated(data.project);
      setProjName("");
      setProjUrl("");
      setFeedback({ type: "ok", text: `Project "${data.project.name}" added to workspace.` });
    } catch (err: any) {
      setFeedback({ type: "err", text: err.message || "Project creation failed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border sp-surface p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Multi-Tenant Workspace & Projects
            </span>
            <h2 className="text-lg font-black">
              {session ? session.organizationName : "Workspace Account"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-xl border sp-surface-muted text-xs font-semibold hover:border-cyan-400"
          >
            Close
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs border ${
              feedback.type === "ok"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/30 text-rose-400"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {!session ? (
          <form onSubmit={handleAuthSubmit} className="space-y-3">
            <div className="flex gap-2 p-1 rounded-xl border sp-surface-muted text-xs">
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`flex-1 py-1.5 rounded-lg font-bold ${
                  mode === "register" ? "bg-cyan-500 text-slate-950" : "sp-text-muted"
                }`}
              >
                Create Workspace
              </button>
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 py-1.5 rounded-lg font-bold ${
                  mode === "login" ? "bg-cyan-500 text-slate-950" : "sp-text-muted"
                }`}
              >
                Sign In
              </button>
            </div>

            {mode === "register" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold sp-text-muted mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Umar Ilyas"
                    className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold sp-text-muted mb-1">
                    Organization Name
                  </label>
                  <input
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="ILYVANTA Digital"
                    className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold sp-text-muted mb-1">
                Email Address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold sp-text-muted mb-1">
                Password (min 8 characters)
              </label>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-slate-950 disabled:opacity-50"
            >
              {busy
                ? "Authenticating..."
                : mode === "register"
                ? "Create Free Organization"
                : "Sign In to Workspace"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl border sp-surface-muted flex items-center justify-between text-xs">
              <div>
                <div className="font-bold">{session.fullName}</div>
                <div className="sp-text-muted">
                  {session.email} · Role: <span className="text-cyan-400 uppercase">{session.role}</span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                disabled={busy}
                className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-semibold hover:bg-rose-500/10"
              >
                Sign Out
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3 border-t sp-surface pt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-purple-400">
                Add New Domain Project
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold sp-text-muted mb-1">
                    Project Label
                  </label>
                  <input
                    required
                    value={projName}
                    onChange={(e) => setProjName(e.target.value)}
                    placeholder="Client Storefront"
                    className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold sp-text-muted mb-1">
                    Target Niche
                  </label>
                  <input
                    value={projNiche}
                    onChange={(e) => setProjNiche(e.target.value)}
                    placeholder="Hospitality / SaaS"
                    className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold sp-text-muted mb-1">
                  Root Website URL (SSRF-Verified)
                </label>
                <input
                  required
                  value={projUrl}
                  onChange={(e) => setProjUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3.5 py-2 rounded-xl border sp-surface-muted text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 hover:brightness-110 disabled:opacity-50"
              >
                {busy ? "Adding Project..." : "Save Project to Workspace"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}