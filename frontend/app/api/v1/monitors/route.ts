import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getCurrentSession } from "../../../../lib/auth/session";
import { assertSafePublicUrl } from "../../../../lib/security/ssrf";

export interface DriftMonitor {
  id: string;
  organizationId: string;
  domain: string;
  targetUrl: string;
  cadence: "daily" | "weekly";
  minSeoThreshold: number;
  minGeoThreshold: number;
  webhookUrl?: string;
  lastCheckedAt?: string;
  lastSeoScore?: number;
  lastGeoScore?: number;
  status: "active" | "alerting";
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const MONITORS_FILE = path.join(DATA_DIR, "monitors.json");

function readMonitors(): DriftMonitor[] {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(MONITORS_FILE)) return [];
    return JSON.parse(fs.readFileSync(MONITORS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeMonitors(list: DriftMonitor[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(MONITORS_FILE, JSON.stringify(list, null, 2), "utf8");
  } catch {}
}

async function dispatchWebhook(webhookUrl: string, payload: Record<string, any>) {
  const safeUrl = await assertSafePublicUrl(webhookUrl);
  const res = await fetch(safeUrl.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: `[SearchPulse AI Drift Alert] ${payload.domain}: SEO ${payload.seoScore} (min ${payload.minSeoThreshold}), GEO ${payload.geoScore} (min ${payload.minGeoThreshold})`,
      ...payload,
    }),
    signal: AbortSignal.timeout(7000),
  });
  return res.ok;
}

export async function GET() {
  const session = await getCurrentSession();
  const orgId = session?.organizationId || "guest_sandbox";
  const all = readMonitors();
  return NextResponse.json({
    monitors: all.filter((m) => m.organizationId === orgId),
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  const orgId = session?.organizationId || "guest_sandbox";

  try {
    const body = await req.json();
    const action = body?.action || "create";

    if (action === "evaluate") {
      const domain = String(body?.domain || "").trim();
      const seoScore = Number(body?.seoScore ?? 0);
      const geoScore = Number(body?.geoScore ?? 0);
      const all = readMonitors();
      const matching = all.filter((m) => m.organizationId === orgId && m.domain === domain);
      const triggered: string[] = [];

      for (const mon of matching) {
        const breached = seoScore < mon.minSeoThreshold || geoScore < mon.minGeoThreshold;
        mon.lastCheckedAt = new Date().toISOString();
        mon.lastSeoScore = seoScore;
        mon.lastGeoScore = geoScore;
        mon.status = breached ? "alerting" : "active";

        if (breached) {
          triggered.push(mon.id);
          if (mon.webhookUrl) {
            try {
              await dispatchWebhook(mon.webhookUrl, {
                event: "searchpulse.drift_alert",
                domain: mon.domain,
                seoScore,
                geoScore,
                minSeoThreshold: mon.minSeoThreshold,
                minGeoThreshold: mon.minGeoThreshold,
                checkedAt: mon.lastCheckedAt,
              });
            } catch {}
          }
        }
      }

      writeMonitors(all);
      return NextResponse.json({ evaluated: matching.length, triggeredCount: triggered.length });
    }

    const rawUrl = String(body?.targetUrl || "").trim();
    const parsed = await assertSafePublicUrl(rawUrl);
    const webhookUrl = body?.webhookUrl ? String(body.webhookUrl).trim() : undefined;
    if (webhookUrl) {
      await assertSafePublicUrl(webhookUrl);
    }

    const monitor: DriftMonitor = {
      id: `mon_${crypto.randomBytes(6).toString("hex")}`,
      organizationId: orgId,
      domain: parsed.hostname,
      targetUrl: parsed.toString(),
      cadence: body?.cadence === "weekly" ? "weekly" : "daily",
      minSeoThreshold: Math.max(10, Math.min(100, Number(body?.minSeoThreshold ?? 75))),
      minGeoThreshold: Math.max(10, Math.min(100, Number(body?.minGeoThreshold ?? 65))),
      webhookUrl,
      status: "active",
      createdAt: new Date().toISOString(),
    };

    const all = readMonitors();
    all.unshift(monitor);
    writeMonitors(all.slice(0, 100));

    return NextResponse.json({ monitor }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Monitor request failed." },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentSession();
  const orgId = session?.organizationId || "guest_sandbox";
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Monitor id required." }, { status: 400 });
  }
  const all = readMonitors();
  const next = all.filter((m) => !(m.organizationId === orgId && m.id === id));
  writeMonitors(next);
  return NextResponse.json({ deleted: true });
}
