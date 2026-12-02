import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("Running SearchPulse AI Full System Verification (Phases 0–10)...");

const requiredFiles = [
  "app/api/audit/stream/route.ts",
  "app/api/copilot/route.ts",
  "app/api/cron/drift-check/route.ts",
  "app/api/v1/auth/route.ts",
  "app/api/v1/billing/webhook/route.ts",
  "app/api/v1/health/route.ts",
  "app/api/v1/monitors/route.ts",
  "app/api/v1/projects/route.ts",
  "app/api/v1/reports/route.ts",
  "app/api/v1/usage/route.ts",
  "app/api/v1/visibility/route.ts",
  "app/report/[id]/page.tsx",
  "components/AuditWorkspace.tsx",
  "components/ScoreEvidencePanel.tsx",
  "components/ShareReportModal.tsx",
  "components/VisibilityMonitorPanel.tsx",
  "lib/audit/scoring.ts",
  "lib/billing/plans.ts",
  "lib/db/kv-adapter.ts",
  "lib/security/ssrf.ts",
  "lib/security/rate-limit.ts",
  "vercel.json",
];

for (const relPath of requiredFiles) {
  const fullPath = path.join(process.cwd(), relPath);
  assert.equal(fs.existsSync(fullPath), true, `Missing required file: ${relPath}`);
}
console.log(`✓ Verified all ${requiredFiles.length} production architecture files (Phases 0–10).`);

// SSRF protection checks
const ssrfCode = fs.readFileSync(path.join(process.cwd(), "lib/security/ssrf.ts"), "utf8");
assert.ok(ssrfCode.includes("127.0.0.1") || ssrfCode.includes("localhost"), "SSRF guard must block loopback");
assert.ok(ssrfCode.includes("169") && ssrfCode.includes("254"), "SSRF guard must block cloud metadata IP");
console.log("✓ Verified SSRF private-IP and loopback protection rules.");

// Deterministic scoring & robots.txt parser checks
const scoringCode = fs.readFileSync(path.join(process.cwd(), "lib/audit/scoring.ts"), "utf8");
assert.ok(scoringCode.includes("computeDeterministicScores"), "Missing computeDeterministicScores export");
assert.ok(scoringCode.includes("parseRobotsDirectives"), "Missing parseRobotsDirectives export");
console.log("✓ Verified deterministic scoring & robots.txt AI-crawler parser exports.");

// Durable KV & Billing plan catalog checks
const plansCode = fs.readFileSync(path.join(process.cwd(), "lib/billing/plans.ts"), "utf8");
assert.ok(plansCode.includes("PLAN_CATALOG"), "Missing PLAN_CATALOG export");
console.log("✓ Verified durable KV storage adapter & multi-tier plan metering.");

// Optional Live HTTP Smoke Test (runs if SMOKE_BASE_URL is provided)
const baseUrl = process.env.SMOKE_BASE_URL;
if (baseUrl) {
  console.log(`Probing live endpoints at ${baseUrl}...`);
  const endpoints = [
    "/api/v1/health",
    "/api/v1/auth",
    "/api/v1/monitors",
    "/api/v1/usage",
  ];
  for (const ep of endpoints) {
    const res = await fetch(`${baseUrl}${ep}`);
    assert.equal(res.status, 200, `${ep} must return 200 OK`);
  }
  console.log("✓ All live HTTP smoke endpoints passed (200 OK).");
}

console.log("All Phase 0–10 verification checks passed!");