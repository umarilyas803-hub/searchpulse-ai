import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { setOrgPlan, PlanTier } from "../../../../../lib/billing/plans";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const webhookSecret = process.env.BILLING_WEBHOOK_SECRET;

  if (webhookSecret) {
    const sig =
      req.headers.get("x-signature") ||
      req.headers.get("stripe-signature") ||
      "";
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (!sig.includes(expected)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }
  }

  try {
    const payload = JSON.parse(rawBody);
    const orgId = String(
      payload?.organizationId ||
        payload?.meta?.custom_data?.organization_id ||
        payload?.data?.object?.metadata?.organizationId ||
        ""
    ).trim();

    if (!orgId) {
      return NextResponse.json(
        { error: "Missing organizationId in webhook metadata." },
        { status: 400 }
      );
    }

    const eventName = String(
      payload?.event || payload?.meta?.event_name || payload?.type || ""
    ).toLowerCase();

    let targetTier: PlanTier = "pro";
    if (
      eventName.includes("cancel") ||
      eventName.includes("deleted") ||
      eventName.includes("expired")
    ) {
      targetTier = "free";
    } else if (
      String(payload?.plan || "").toLowerCase() === "agency" ||
      rawBody.toLowerCase().includes("agency")
    ) {
      targetTier = "agency";
    }

    const updated = await setOrgPlan(orgId, targetTier);

    return NextResponse.json({
      received: true,
      organizationId: orgId,
      plan: updated.plan.id,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Malformed billing webhook payload." },
      { status: 400 }
    );
  }
}