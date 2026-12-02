import { NextRequest, NextResponse } from "next/server";
import { assertSafePublicUrl, safeFetch } from "../../../../lib/security/ssrf";
import { kvGetJson, kvSetJson } from "../../../../lib/db/kv-adapter";
import {
  computeDeterministicScores,
  parseRobotsDirectives,
} from "../../../../lib/audit/scoring";
import type { DriftMonitor } from "../../v1/monitors/route";

export const maxDuration = 60;

const MONITORS_KEY = "searchpulse:monitors:v1";

async function runQuickDeterministicProbe(targetUrl: string) {
  const safeParsed = await assertSafePublicUrl(targetUrl);
  const start = Date.now();

  const [homeRes, robotsRes, llmsRes] = await Promise.allSettled([
    safeFetch(safeParsed.toString(), {
      headers: {
        "User-Agent": "SearchPulseBot/1.0 (+https://searchpulse-ai.vercel.app)",
      },
      signal: AbortSignal.timeout(8000),
    }),
    safeFetch(`${safeParsed.origin}/robots.txt`, {
      signal: AbortSignal.timeout(4000),
    }),
    safeFetch(`${safeParsed.origin}/llms.txt`, {
      signal: AbortSignal.timeout(4000),
    }),
  ]);

  if (homeRes.status !== "fulfilled" || !homeRes.value.ok) {
    throw new Error(`Probe failed for ${targetUrl}`);
  }

  const latency_ms = Date.now() - start;
  const html = await homeRes.value.text();
  const headersObj: Record<string, string> = {};
  homeRes.value.headers.forEach((v, k) => {
    headersObj[k.toLowerCase()] = v;
  });

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "")
    .replace(/\s+/g, " ")
    .trim();
  const meta_description = (
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ||
    ""
  ).trim();
  const canonical = (
    html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i)?.[1] ||
    ""
  ).trim();

  const h1Count = (html.match(/<h1\b/gi) || []).length;
  const h2Count = (html.match(/<h2\b/gi) || []).length;
  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsMissingAlt = imgTags.filter(
    (tag) => !/\balt=["'][^"']+["']/i.test(tag)
  ).length;

  const jsonLdScripts = [
    ...html.matchAll(
      /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ];
  const schemas: string[] = [];
  for (const s of jsonLdScripts) {
    const matches = [...s[1].matchAll(/"@type"\s*:\s*"([^"]+)"/g)];
    matches.forEach((tm) => schemas.push(tm[1]));
  }

  const textOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const robotsRaw =
    robotsRes.status === "fulfilled" && robotsRes.value.ok
      ? await robotsRes.value.text()
      : "";
  const has_robots_txt =
    Boolean(robotsRaw) && !robotsRaw.toLowerCase().includes("<html");
  const bot_policy = parseRobotsDirectives(has_robots_txt ? robotsRaw : "");

  const has_llms_txt =
    llmsRes.status === "fulfilled" &&
    llmsRes.value.ok &&
    !(await llmsRes.value.text()).toLowerCase().includes("<html");

  const scrapedSnapshot = {
    target_url: safeParsed.toString(),
    domain: safeParsed.hostname,
    detected_bugs: [],
    broken_links: [],
    forensics: {
      pages_crawled: 1,
      title_length: title.length,
      meta_length: meta_description.length,
      h1_count: h1Count,
      h2_count: h2Count,
      question_headings: 0,
      word_count: textOnly ? textOnly.split(" ").length : 0,
      total_images: imgTags.length,
      images_missing_alt: imgsMissingAlt,
      has_canonical: Boolean(canonical),
      eeat: {
        has_privacy: /privacy/i.test(html),
        has_contact: /contact/i.test(html),
        has_about: /about/i.test(html),
        has_viewport: /<meta[^>]*name=["']viewport["']/i.test(html),
      },
    },
    seo_signals: {
      title,
      meta_description,
      latency_ms,
      security_headers: {
        https: safeParsed.protocol === "https:",
        hsts: Boolean(headersObj["strict-transport-security"]),
        csp: Boolean(headersObj["content-security-policy"]),
      },
    },
    aeo_signals: {
      json_ld_schemas: schemas,
      valid_json_ld_count: jsonLdScripts.length,
    },
    geo_signals: {
      has_robots_txt,
      has_llms_txt,
      bot_policy,
    },
  };

  return computeDeterministicScores(scrapedSnapshot);
}

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized cron invocation" }, { status: 401 });
    }
  }

  const monitors = await kvGetJson<DriftMonitor[]>(MONITORS_KEY, []);
  if (monitors.length === 0) {
    return NextResponse.json({ checked: 0, alertsSent: 0, message: "No active monitors." });
  }

  let checked = 0;
  let alertsSent = 0;

  // Evaluate up to 10 monitors per cron execution window
  for (const mon of monitors.slice(0, 10)) {
    try {
      const scores = await runQuickDeterministicProbe(mon.targetUrl);
      checked++;

      const breached =
        scores.seo_score < mon.minSeoThreshold ||
        scores.geo_score < mon.minGeoThreshold;

      mon.lastCheckedAt = new Date().toISOString();
      mon.lastSeoScore = scores.seo_score;
      mon.lastGeoScore = scores.geo_score;
      mon.status = breached ? "alerting" : "active";

      if (breached && mon.webhookUrl) {
        const safeHook = await assertSafePublicUrl(mon.webhookUrl);
        const hookRes = await fetch(safeHook.toString(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `[SearchPulse Scheduled Drift Alert] ${mon.domain}: SEO ${scores.seo_score} (min ${mon.minSeoThreshold}), GEO ${scores.geo_score} (min ${mon.minGeoThreshold})`,
            event: "searchpulse.scheduled_drift_alert",
            domain: mon.domain,
            seoScore: scores.seo_score,
            geoScore: scores.geo_score,
            checkedAt: mon.lastCheckedAt,
          }),
          signal: AbortSignal.timeout(6000),
        });
        if (hookRes.ok) alertsSent++;
      }
    } catch {}
  }

  await kvSetJson(MONITORS_KEY, monitors);

  return NextResponse.json({
    checked,
    alertsSent,
    timestamp: new Date().toISOString(),
  });
}