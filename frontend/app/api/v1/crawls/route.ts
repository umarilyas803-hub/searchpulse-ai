import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "../../../../lib/auth/session";
import { listCrawlsForOrg, saveCrawlForOrg } from "../../../../lib/db/store";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const crawls = listCrawlsForOrg(session.organizationId).map(({ raw_report, ...summary }) => summary);
  return NextResponse.json({ crawls });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (!body?.result) {
      return NextResponse.json({ error: "result payload is required." }, { status: 400 });
    }
    const saved = saveCrawlForOrg({
      organizationId: session.organizationId,
      projectId: body.project_id,
      result: body.result,
    });
    return NextResponse.json({ id: saved.id, created_at: saved.created_at }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to persist crawl session." },
      { status: 400 }
    );
  }
}