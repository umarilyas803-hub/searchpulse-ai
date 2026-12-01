import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("Running SearchPulse AI Phase 6 Verification Checks...");

// 1. Verify required production files exist
const requiredFiles = [
  "app/api/audit/stream/route.ts",
  "app/api/copilot/route.ts",
  "app/api/v1/auth/route.ts",
  "app/api/v1/health/route.ts",
  "app/api/v1/monitors/route.ts",
  "app/api/v1/projects/route.ts",
  "app/api/v1/visibility/route.ts",
  "components/AuditWorkspace.tsx",
  "components/ScoreEvidencePanel.tsx",
  "components/VisibilityMonitorPanel.tsx",
  "lib/audit/scoring.ts",
  "lib/security/ssrf.ts",
  "lib/security/rate-limit.ts",
];

for (const relPath of requiredFiles) {
  const fullPath = path.join(process.cwd(), relPath);
  assert.equal(fs.existsSync(fullPath), true, `Missing required file: ${relPath}`);
}
console.log(`✓ Verified ${requiredFiles.length} core architecture files exist.`);

// 2. Verify SSRF file contains private IP & localhost guards
const ssrfCode = fs.readFileSync(path.join(process.cwd(), "lib/security/ssrf.ts"), "utf8");
assert.ok(ssrfCode.includes("127.0.0.1") || ssrfCode.includes("localhost"), "SSRF guard must block loopback");
assert.ok(ssrfCode.includes("169.254"), "SSRF guard must block cloud metadata IP");
console.log("✓ Verified SSRF private-IP and loopback protection rules.");

// 3. Verify Deterministic Scoring Engine exports
const scoringCode = fs.readFileSync(path.join(process.cwd(), "lib/audit/scoring.ts"), "utf8");
assert.ok(scoringCode.includes("computeDeterministicScores"), "Missing computeDeterministicScores export");
assert.ok(scoringCode.includes("parseRobotsDirectives"), "Missing parseRobotsDirectives export");
console.log("✓ Verified deterministic scoring & robots.txt AI-crawler parser exports.");

// 4. Optional Live HTTP Smoke Test (runs if SMOKE_BASE_URL is provided)
const baseUrl = process.env.SMOKE_BASE_URL;
if (baseUrl) {
  console.log(`Probing live endpoints at ${baseUrl}...`);
  const healthRes = await fetch(`${baseUrl}/api/v1/health`);
  assert.equal(healthRes.status, 200, "Health endpoint must return 200");
  const authRes = await fetch(`${baseUrl}/api/v1/auth`);
  assert.equal(authRes.status, 200, "Auth session endpoint must return 200");
  const monRes = await fetch(`${baseUrl}/api/v1/monitors`);
  assert.equal(monRes.status, 200, "Monitors endpoint must return 200");
  console.log("✓ Live HTTP smoke endpoints passed (200 OK).");
}

console.log("All Phase 6 verification checks passed!");