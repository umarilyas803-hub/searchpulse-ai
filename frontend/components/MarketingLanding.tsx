"use client";

import React from "react";
import { useTheme } from "./ThemeProvider";
import { Hero3DVisual } from "./Hero3DVisual";

interface MarketingLandingProps {
  onLaunchApp: (preset?: { url: string; competitor: string; niche: string }) => void;
}

export function MarketingLanding({ onLaunchApp }: MarketingLandingProps) {
  const { theme, toggleTheme } = useTheme();

  const pillars = [
    {
      tag: "SEO + Core Web Vitals",
      title: "Forensic DOM & Technical Crawler",
      desc: "Detects missing viewports, CLS image shifts, render-blocking scripts, dead links, duplicate IDs, and Google Lighthouse performance metrics.",
      accent: "border-cyan-500/40 text-cyan-400",
    },
    {
      tag: "AEO — Answer Engine",
      title: "Entity & Schema.org Validation",
      desc: "Extracts JSON-LD graphs, checks question-led headings, and generates validated Organization, SoftwareApplication, and FAQPage schemas.",
      accent: "border-purple-500/40 text-purple-400",
    },
    {
      tag: "GEO — Generative Engine",
      title: "/llms.txt & AI Crawler Readiness",
      desc: "Audits GPTBot, PerplexityBot, and ClaudeBot access rules and synthesizes structured /llms.txt manifests for AI search engines.",
      accent: "border-lime-500/40 text-lime-400",
    },
    {
      tag: "AIO — Autonomous Ops",
      title: "5-Agent Self-Correcting Swarm",
      desc: "Specialized crawler, auditor, citation simulator, architect, and critic agents verify evidence before outputting code patches.",
      accent: "border-cyan-500/40 text-cyan-400",
    },
  ];

  const pricingTiers = [
    {
      name: "Free Explorer",
      price: "$0",
      period: "/ forever",
      desc: "Live forensic audits, DOM bug scanning, and copy-ready /llms.txt + JSON-LD generation.",
      features: [
        "Up to 4-page live DOM & bug crawl per scan",
        "Google Lighthouse & Security header checks",
        "Head-to-head competitor URL comparison",
        "Copy-ready JSON-LD, /llms.txt & robots.txt",
      ],
      cta: "Start Free Audit",
      highlight: false,
    },
    {
      name: "Growth Pro",
      price: "$29",
      period: "/ month (Planned Phase 8)",
      desc: "For founders and growth teams tracking multi-domain search & AI citation shifts.",
      features: [
        "Multi-workspace project history & score deltas",
        "Scheduled automated weekly crawls & alerts",
        "Keyword & AI prompt opportunity tracking",
        "Branded Executive PDF & JSON exports",
      ],
      cta: "Preview Pro Workspace",
      highlight: true,
    },
    {
      name: "Agency Scale",
      price: "$99",
      period: "/ month (Planned Phase 8)",
      desc: "White-label client reporting, team roles, and multi-client audit pipelines.",
      features: [
        "Unlimited client workspaces & team seats",
        "White-label shareable client report links",
        "WordPress & Shopify draft optimization sync",
        "Priority batch crawling & API webhooks",
      ],
      cta: "Explore Agency Mode",
      highlight: false,
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Sticky Hybrid Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl border-b sp-surface/85">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#22D3EE] via-[#8B5CF6] to-[#B8F34A] p-[1.5px]">
              <div className="h-full w-full rounded-[10px] bg-[#080B14] flex items-center justify-center font-black text-xs text-[#22D3EE]">
                SP
              </div>
            </div>
            <span className="font-extrabold tracking-tight text-base sm:text-lg">
              SEARCHPULSE <span className="text-cyan-500">AI</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold sp-text-muted">
            <a href="#pillars" className="hover:text-cyan-400 transition">
              SEO · AEO · GEO · AIO
            </a>
            <a href="#workforce" className="hover:text-cyan-400 transition">
              Agent Workforce
            </a>
            <a href="#pricing" className="hover:text-cyan-400 transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-cyan-400 transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle Midnight Dark or Arctic White theme"
              className="px-3 py-1.5 rounded-xl border sp-surface text-xs font-semibold hover:border-cyan-400 transition"
            >
              {theme === "dark" ? "Arctic White" : "Midnight Dark"}
            </button>
            <button
              onClick={() => onLaunchApp()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
            >
              Open Workspace
            </button>
          </div>
        </div>
      </header>

      {/* Immersive 3D Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-xs font-semibold text-cyan-400">
              <span className="h-2 w-2 rounded-full bg-[#B8F34A] animate-pulse" />
              Discover. Analyze. Optimize. Dominate.
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12]">
              The Autonomous{" "}
              <span className="bg-gradient-to-r from-[#22D3EE] via-[#8B5CF6] to-[#B8F34A] bg-clip-text text-transparent">
                Search Growth
              </span>{" "}
              Intelligence Platform
            </h1>

            <p className="text-sm sm:text-base sp-text-muted max-w-2xl leading-relaxed">
              Audit technical SEO, DOM/layout bugs, Answer Engine schemas (AEO), and Generative Engine readiness (/llms.txt) in one autonomous multi-agent workflow — with live competitor benchmarking and copy-ready production patches.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onLaunchApp()}
                className="px-6 py-3.5 rounded-2xl text-sm font-bold bg-gradient-to-r from-[#22D3EE] via-blue-500 to-[#8B5CF6] text-white shadow-xl shadow-cyan-500/25 hover:brightness-110 transition"
              >
                Launch Live Audit Workspace
              </button>
              <button
                onClick={() =>
                  onLaunchApp({
                    url: "https://searchpulse-ai.vercel.app",
                    competitor: "",
                    niche: "AI Search Intelligence SaaS",
                  })
                }
                className="px-5 py-3.5 rounded-2xl text-sm font-semibold border sp-surface hover:border-cyan-400 transition"
              >
                Run Live Self-Audit Demo
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 max-w-lg">
              {[
                { label: "Autonomous Swarm", val: "5 Agents" },
                { label: "Telemetry Mode", val: "Live + Labeled" },
                { label: "Export Formats", val: "PDF · JSON · Code" },
              ].map((stat) => (
                <div key={stat.label} className="p-3 rounded-2xl border sp-surface">
                  <div className="text-sm sm:text-base font-black text-cyan-400">{stat.val}</div>
                  <div className="text-[11px] sp-text-muted">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <Hero3DVisual />
          </div>
        </div>
      </section>

      {/* SEO / AEO / GEO / AIO Pillars */}
      <section id="pillars" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t sp-surface/40">
        <div className="max-w-2xl mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
            Four-Pillar Search Intelligence
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-1">
            Engineered for Google Search & AI Answer Engines
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((p) => (
            <div key={p.tag} className="p-5 rounded-2xl border sp-surface shadow-sm space-y-2.5">
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${p.accent}`}>
                {p.tag}
              </span>
              <h3 className="text-base font-bold">{p.title}</h3>
              <p className="text-xs sp-text-muted leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* AI Agent Workforce Showcase */}
      <section id="workforce" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-6 sm:p-8 rounded-3xl border sp-surface space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Autonomous Agent Workforce
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1">
                Evidence-Verified Multi-Agent Pipeline with Critic Gate
              </h2>
            </div>
            <button
              onClick={() => onLaunchApp()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/25 transition self-start"
            >
              Inspect Live Execution
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { id: "01", name: "Bug & Recon Crawler", role: "Live HTML, DOM bugs, security headers & PSI telemetry" },
              { id: "02", name: "Forensic Auditor", role: "Calibrated 6-axis scoring grounded in crawled evidence" },
              { id: "03", name: "AI Citation Engine", role: "Modeled buyer-intent prompt simulations" },
              { id: "04", name: "Schema & Patch Gen", role: "Custom JSON-LD, /llms.txt, robots.txt & roadmap" },
              { id: "05", name: "Critic QA Gate", role: "Audits quality score and triggers revision if < 82/100" },
            ].map((ag) => (
              <div key={ag.id} className="p-4 rounded-2xl border sp-surface-muted space-y-1.5">
                <div className="text-[11px] font-black text-purple-400">AGENT {ag.id}</div>
                <div className="text-sm font-bold">{ag.name}</div>
                <p className="text-xs sp-text-muted leading-relaxed">{ag.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Pricing */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Free-First SaaS Tiers
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-1">
            Start Auditing Immediately — Scale When Ready
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pricingTiers.map((tier) => (
            <div
              key={tier.name}
              className={`p-6 rounded-3xl border flex flex-col justify-between space-y-6 ${
                tier.highlight
                  ? "border-cyan-400 shadow-xl shadow-cyan-500/10 sp-surface"
                  : "sp-surface"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{tier.name}</span>
                  {tier.highlight && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-400">
                      Most Popular
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black">{tier.price}</span>
                  <span className="text-xs sp-text-muted">{tier.period}</span>
                </div>
                <p className="text-xs sp-text-muted">{tier.desc}</p>
                <ul className="space-y-2 pt-2 text-xs">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <span className="text-cyan-400 font-bold">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => onLaunchApp()}
                className={`w-full py-3 rounded-xl text-xs font-bold transition ${
                  tier.highlight
                    ? "bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] text-slate-950"
                    : "border sp-surface-muted hover:border-cyan-400"
                }`}
              >
                {tier.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              q: "Which metrics are real live data vs. AI-modeled estimates?",
              a: "HTML status, response latency, DOM bugs, image attributes, security headers, schemas, /llms.txt, and Google Lighthouse scores are measured live. Buyer prompt simulations and un-crawled industry rival scores are explicitly labeled as AI Modeled Estimates.",
            },
            {
              q: "Does SearchPulse AI support both Dark and Light workspaces?",
              a: "Yes. Switch anytime between Midnight Dark (#080B14) and Arctic White (#F6F8FC) from the top bar or via the Command Palette (Ctrl+K).",
            },
          ].map((item) => (
            <div key={item.q} className="p-5 rounded-2xl border sp-surface space-y-2">
              <h3 className="text-sm font-bold">{item.q}</h3>
              <p className="text-xs sp-text-muted leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}