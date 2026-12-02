import { NextResponse } from "next/server";
import { getCurrentSession } from "../../../../lib/auth/session";
import { getOrgUsage, PLAN_CATALOG } from "../../../../lib/billing/plans";

export async function GET() {
  const session = await getCurrentSession();
  const orgId = session?.organizationId || "guest_sandbox";
  const { usage, plan } = await getOrgUsage(orgId);

  return NextResponse.json({
    organizationId: orgId,
    usage,
    activePlan: plan,
    catalog: Object.values(PLAN_CATALOG),
  });
}