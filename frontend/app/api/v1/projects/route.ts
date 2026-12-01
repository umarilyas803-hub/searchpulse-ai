import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "../../../../lib/auth/session";
import { assertSafePublicUrl } from "../../../../lib/security/ssrf";
import { sanitizeText } from "../../../../lib/security/validation";
import { createProjectForOrg, listProjectsForOrg } from "../../../../lib/db/store";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const projects = listProjectsForOrg(session.organizationId);
  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "client_viewer") {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const rawUrl = sanitizeText(body?.target_url, 2048);
    const safeUrl = await assertSafePublicUrl(rawUrl);
    const name = sanitizeText(body?.name, 100) || safeUrl.hostname;
    const target_niche = sanitizeText(body?.target_niche, 120) || "General";

    const project = createProjectForOrg({
      organizationId: session.organizationId,
      name,
      target_url: safeUrl.toString(),
      target_niche,
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to create project." },
      { status: 400 }
    );
  }
}