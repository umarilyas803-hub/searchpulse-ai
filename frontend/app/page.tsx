"use client";

import React, { useState } from "react";
import { MarketingLanding } from "../components/MarketingLanding";
import { AuditWorkspace } from "../components/AuditWorkspace";

export default function HomePage() {
  const [view, setView] = useState<"landing" | "workspace">("landing");
  const [preset, setPreset] = useState<{
    url: string;
    competitor: string;
    niche: string;
  } | null>(null);

  const handleLaunch = (selectedPreset?: {
    url: string;
    competitor: string;
    niche: string;
  }) => {
    setPreset(selectedPreset || null);
    setView("workspace");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (view === "workspace") {
    return (
      <AuditWorkspace
        initialPreset={preset}
        onBackToLanding={() => setView("landing")}
      />
    );
  }

  return <MarketingLanding onLaunchApp={handleLaunch} />;
}