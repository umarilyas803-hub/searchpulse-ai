import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { kvGetJson, kvSetJson } from "../../../../lib/db/kv-adapter";

export interface SharedAuditReport {
  id: string;
  agencyName: string;
  agencyTagline: string;
  accentColor: string;
  createdAt: string;
  targetUrl: string;
  domain: string;
  niche: string;
  scores: {
    seo: number;
    aeo: number;
    geo: number;
    technical: number;
    content: number;
    eeat: number;
    aiCitationProbability: number;
  };
  executiveSummary: string;
  bugs: Array<{ type: string; severity: string; detail: string; fix: string }>;
  roadmap: Array<{
    week: string;
    priority: string;
    action_title: string;
    implementation_details: string;
    expected_impact: string;
  }>;
  rewrites: Array<{
    element: string;
    current_text: string;
    optimized_text: string;
    why_it_works: string;
  }>;
}

const REPORT_KEY_PREFIX = "searchpulse:report:";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id || !/^[a-zA-Z0-9_-]{6,32}$/.test(id)) {
    return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  }

  const report = await kvGetJson<SharedAuditReport | null>(
    `${REPORT_KEY_PREFIX}${id}`,
    null
  );
  if (!report) {
    return NextResponse.json({ error: "Report not found or expired." }, { status: 404 });
  }

  return NextResponse.json({ report });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = body?.result;
    if (!res || !res.target_url || !res.audit_report) {
      return NextResponse.json(
        { error: "Valid audit result payload required." },
        { status: 400 }
      );
    }

    const id = `rpt_${crypto.randomBytes(6).toString("hex")}`;
    const agencyName =
      String(body?.agencyName || "ILYVANTA Digital").trim().slice(0, 60) ||
      "SearchPulse AI";
    const agencyTagline =
      String(
        body?.agencyTagline || "AI Search, AEO & Technical Growth Intelligence"
      )
        .trim()
        .slice(0, 100);
    const rawColor = String(body?.accentColor || "#22D3EE").trim();
    const accentColor = /^#[0-9A-Fa-f]{6}$/.test(rawColor)
      ? rawColor
      : "#22D3EE";

    const report: SharedAuditReport = {
      id,
      agencyName,
      agencyTagline,
      accentColor,
      createdAt: new Date().toISOString(),
      targetUrl: String(res.target_url),
      domain: String(res.scraped_data?.domain || res.target_url),
      niche: String(res.audit_report?.detected_niche || "General"),
      scores: {
        seo: Number(res.audit_report?.seo_score ?? 0),
        aeo: Number(res.audit_report?.aeo_score ?? 0),
        geo: Number(res.audit_report?.geo_score ?? 0),
        technical: Number(res.audit_report?.technical_score ?? 0),
        content: Number(res.audit_report?.content_score ?? 0),
        eeat: Number(res.audit_report?.eeat_score ?? 0),
        aiCitationProbability: Number(
          res.visibility_report?.ai_citation_probability ?? 0
        ),
      },
      executiveSummary: String(res.audit_report?.executive_summary || ""),
      bugs: Array.isArray(res.scraped_data?.detected_bugs)
        ? res.scraped_data.detected_bugs.slice(0, 12)
        : [],
      roadmap: Array.isArray(res.strategy_report?.roadmap)
        ? res.strategy_report.roadmap.slice(0, 6)
        : [],
      rewrites: Array.isArray(res.strategy_report?.rewrites)
        ? res.strategy_report.rewrites.slice(0, 6)
        : [],
    };

    await kvSetJson(`${REPORT_KEY_PREFIX}${id}`, report);

    return NextResponse.json(
      {
        id,
        sharePath: `/report/${id}`,
        report,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to publish shareable report." },
      { status: 500 }
    );
  }
}