import { kvGetJson, kvSetJson } from "../db/kv-adapter";

export type PlanTier = "free" | "pro" | "agency";

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  priceMonthlyUsd: number;
  auditsPerMonth: number;
  probesPerMonth: number;
  maxMonitors: number;
  whiteLabelReports: boolean;
}

export const PLAN_CATALOG: Record<PlanTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Starter Sandbox",
    priceMonthlyUsd: 0,
    auditsPerMonth: 15,
    probesPerMonth: 25,
    maxMonitors: 2,
    whiteLabelReports: true,
  },
  pro: {
    id: "pro",
    name: "Growth Pro",
    priceMonthlyUsd: 49,
    auditsPerMonth: 150,
    probesPerMonth: 300,
    maxMonitors: 15,
    whiteLabelReports: true,
  },
  agency: {
    id: "agency",
    name: "Agency Unlimited",
    priceMonthlyUsd: 149,
    auditsPerMonth: 1000,
    probesPerMonth: 2500,
    maxMonitors: 100,
    whiteLabelReports: true,
  },
};

export interface OrgUsageRecord {
  organizationId: string;
  plan: PlanTier;
  periodMonth: string; // YYYY-MM
  auditsUsed: number;
  probesUsed: number;
  reportsPublished: number;
  updatedAt: string;
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function getOrgUsage(organizationId: string): Promise<{
  usage: OrgUsageRecord;
  plan: PlanDefinition;
}> {
  const key = `searchpulse:usage:${organizationId}`;
  const period = currentMonthKey();
  const existing = await kvGetJson<OrgUsageRecord | null>(key, null);

  if (!existing) {
    const fresh: OrgUsageRecord = {
      organizationId,
      plan: "free",
      periodMonth: period,
      auditsUsed: 0,
      probesUsed: 0,
      reportsPublished: 0,
      updatedAt: new Date().toISOString(),
    };
    await kvSetJson(key, fresh);
    return { usage: fresh, plan: PLAN_CATALOG.free };
  }

  // Auto-reset monthly counters on new calendar month while preserving plan tier
  if (existing.periodMonth !== period) {
    existing.periodMonth = period;
    existing.auditsUsed = 0;
    existing.probesUsed = 0;
    existing.updatedAt = new Date().toISOString();
    await kvSetJson(key, existing);
  }

  const planDef = PLAN_CATALOG[existing.plan] || PLAN_CATALOG.free;
  return { usage: existing, plan: planDef };
}

export async function incrementOrgUsage(
  organizationId: string,
  metric: "auditsUsed" | "probesUsed" | "reportsPublished"
) {
  const { usage, plan } = await getOrgUsage(organizationId);
  usage[metric] = (usage[metric] || 0) + 1;
  usage.updatedAt = new Date().toISOString();
  await kvSetJson(`searchpulse:usage:${organizationId}`, usage);
  return { usage, plan };
}

export async function setOrgPlan(organizationId: string, newPlan: PlanTier) {
  const { usage } = await getOrgUsage(organizationId);
  usage.plan = PLAN_CATALOG[newPlan] ? newPlan : "free";
  usage.updatedAt = new Date().toISOString();
  await kvSetJson(`searchpulse:usage:${organizationId}`, usage);
  return { usage, plan: PLAN_CATALOG[usage.plan] };
}