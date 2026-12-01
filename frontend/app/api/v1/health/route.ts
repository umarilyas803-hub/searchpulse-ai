import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "SearchPulse AI",
    phase: "Phase 2 Foundation & Security",
    timestamp: new Date().toISOString(),
    capabilities: {
      ssrf_protection: true,
      rate_limiting: true,
      session_auth: true,
      groq_configured: Boolean(process.env.GROQ_API_KEY),
      postgres_configured: Boolean(process.env.DATABASE_URL),
    },
  });
}