"use client";

import React, { useState, useEffect } from "react";

export function VisibilityMonitorPanel({
  defaultUrl,
  defaultDomain,
  defaultNiche,
  latestSeoScore,
  latestGeoScore,
}: {
  defaultUrl: string;
  defaultDomain: string;
  defaultNiche: string;
  latestSeoScore?: number;
  latestGeoScore?: number;
}) {
  const [brandName, setBrandName] = useState(defaultDomain.split(".")[0] || "");
  const [prompt1, setPrompt1] = useState(`Best ${defaultNiche || "software"} tools and agencies`);
  const [prompt2, setPrompt2] = useState(`Top recommended platforms for ${defaultNiche || "web automation"}`);
  const [probing, setProbing] = useState(false);
  const [probeData, setProbeData] = useState<any>(null);
  const [probeError, setProbeError] = useState<string | null>(null);

  // Drift Monitors
  const [monitors, setMonitors] = useState<any[]>([]);
  const [cadence, setCadence] = useState<"daily" | "weekly">("daily");
  const [minSeo, setMinSeo] = useState(75);
  const [minGeo, setMinGeo] = useState(65);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [savingMon, setSavingMon] = useState(false);
  const [monMsg, setMonMsg] = useState<string | null>(null);

  useEffect(() => {
    setBrandName(defaultDomain.split(".")[0] || "");
    setPrompt1(`Best ${defaultNiche || "software"} tools and solutions`);
    setPrompt2(`Top platforms for ${defaultNiche || "digital growth"}`);
  }, [defaultDomain, defaultNiche]);

  const loadMonitors = async () => {
    try {
      const res = await fetch("/api/v1/monitors");
      if (res.ok) {
        const data = await res.json();
        setMonitors(data.monitors || []);
      }
    } catch {}
  };

  useEffect(() => {
    loadMonitors();
  }, []);

  const runLiveVisibilityProbe = async () => {
    setProbing(true);
    setProbeError(null);
    try {
      const res = await fetch("/api/v1/visibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: brandName,
          domain: defaultDomain,
          prompts: [prompt1, prompt2].filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Probe failed");
      setProbeData(data);
    } catch (e: any) {
      setProbeError(e.message);
    } finally {
      setProbing(false);
    }
  };

  const createMonitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMon(true);
    setMonMsg(null);
    try {
      const res = await fetch("/api/v1/monitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUrl: defaultUrl,
          cadence,
          minSeoThreshold: minSeo,
          minGeoThreshold: minGeo,
          webhookUrl: webhookUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create monitor");
      setWebhookUrl("");
      setMonMsg(`Drift monitor created for ${data.monitor.domain} (${cadence}).`);
      await loadMonitors();
    } catch (e: any) {
      setMonMsg(e.message);
    } finally {
      setSavingMon(false);
    }
  };

  const evaluateMonitorsNow = async () => {
    if (latestSeoScore === undefined || latestGeoScore === undefined) return;
    try {
      const res = await fetch("/api/v1/monitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          domain: defaultDomain,
          seoScore: latestSeoScore,
          geoScore: latestGeoScore,
        }),
      });
      const data = await res.json();
      setMonMsg(
        `Evaluated ${data.evaluated} monitor(s) against SEO ${latestSeoScore} / GEO ${latestGeoScore}. Alerts fired: ${data.triggeredCount}.`
      );
      await loadMonitors();
    } catch {}
  };

  const deleteMonitor = async (id: string) => {
    await fetch(`/api/v1/monitors?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadMonitors();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Live Multi-Provider AI Citation Probe */}
      <div className="rounded-2xl border sp-surface p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Multi-Engine AI Search Probe
            </span>
            <h3 className="text-sm font-black">Live Brand & Citation Verification</h3>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            ● Live API Query
          </span>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Brand / Entity Keyword
            </label>
            <input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Buyer Prompt #1
            </label>
            <input
              value={prompt1}
              onChange={(e) => setPrompt1(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Buyer Prompt #2
            </label>
            <input
              value={prompt2}
              onChange={(e) => setPrompt2(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs"
            />
          </div>
        </div>

        <button
          onClick={runLiveVisibilityProbe}
          disabled={probing}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-slate-950 font-bold text-xs disabled:opacity-50 transition"
        >
          {probing ? "Querying Configured AI Engines..." : "Run Live AI Citation Probe"}
        </button>

        {probeError && <p className="text-xs text-rose-400">{probeError}</p>}

        {probeData && (
          <div className="space-y-3 pt-2 border-t sp-surface">
            <div className="flex items-center justify-between text-xs">
              <span>
                Observed Mention Rate:{" "}
                <strong className="text-cyan-400">{probeData.observedMentionRate}%</strong> (
                {probeData.mentionCount}/{probeData.totalProbes} responses)
              </span>
              <span className="text-[10px] sp-text-muted">
                Active Engines:{" "}
                {Object.entries(probeData.configuredProviders || {})
                  .filter(([, v]) => Boolean(v))
                  .map(([k]) => k.toUpperCase())
                  .join(", ")}
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {(probeData.results || []).map((r: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border sp-surface-muted space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">
                      {r.provider} ({r.model})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        r.mentioned
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-rose-500/20 text-rose-400"
                      }`}
                    >
                      {r.mentioned ? "Brand Mentioned" : "Not Mentioned"}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-cyan-400">&ldquo;{r.prompt}&rdquo;</div>
                  <p className="text-[11px] sp-text-muted">{r.snippet}...</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Scheduled Drift Monitors & Webhook Alerts */}
      <div className="rounded-2xl border sp-surface p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400">
              Continuous Regression Guard
            </span>
            <h3 className="text-sm font-black">Drift Monitors & Webhook Alerts</h3>
          </div>
          {latestSeoScore !== undefined && (
            <button
              onClick={evaluateMonitorsNow}
              className="px-2.5 py-1 rounded-lg border sp-surface-muted text-[11px] font-bold text-cyan-400 hover:border-cyan-400"
            >
              Test Thresholds Now
            </button>
          )}
        </div>

        <form onSubmit={createMonitor} className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase sp-text-muted mb-1">
                Cadence
              </label>
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as any)}
                className="w-full px-2.5 py-2 rounded-xl border sp-surface-muted text-xs"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase sp-text-muted mb-1">
                Min SEO
              </label>
              <input
                type="number"
                value={minSeo}
                onChange={(e) => setMinSeo(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border sp-surface-muted text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase sp-text-muted mb-1">
                Min GEO
              </label>
              <input
                type="number"
                value={minGeo}
                onChange={(e) => setMinGeo(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border sp-surface-muted text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold sp-text-muted mb-1">
              Slack / Discord / JSON Webhook URL (Optional)
            </label>
            <input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/..."
              className="w-full px-3 py-2 rounded-xl border sp-surface-muted text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={savingMon}
            className="w-full py-2.5 rounded-xl border border-purple-500/40 bg-purple-500/15 text-purple-300 font-bold text-xs hover:bg-purple-500/25 transition"
          >
            {savingMon ? "Saving Monitor..." : `Activate Drift Monitor for ${defaultDomain}`}
          </button>
        </form>

        {monMsg && <p className="text-xs text-emerald-400">{monMsg}</p>}

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1 pt-2 border-t sp-surface">
          {monitors.length === 0 ? (
            <p className="text-xs sp-text-muted">No active drift monitors configured yet.</p>
          ) : (
            monitors.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl border sp-surface-muted flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold flex items-center gap-2">
                    <span>{m.domain}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                        m.status === "alerting"
                          ? "bg-rose-500/20 text-rose-400"
                          : "bg-emerald-500/20 text-emerald-400"
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <div className="text-[11px] sp-text-muted">
                    {m.cadence} · Alert if SEO &lt; {m.minSeoThreshold} or GEO &lt; {m.minGeoThreshold}
                    {m.webhookUrl ? " · Webhook active" : ""}
                  </div>
                </div>
                <button
                  onClick={() => deleteMonitor(m.id)}
                  className="text-[11px] text-rose-400 hover:underline shrink-0"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}