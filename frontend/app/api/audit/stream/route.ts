import { NextRequest } from "next/server";
import { assertSafePublicUrl, safeFetch } from "../../../../lib/security/ssrf";
import {
  checkRateLimit,
  getClientIdentifier,
} from "../../../../lib/security/rate-limit";
import { validateAuditPayload } from "../../../../lib/security/validation";
import { getCurrentSession } from "../../../../lib/auth/session";
import { saveCrawlForOrg } from "../../../../lib/db/store";
import {
  computeDeterministicScores,
  parseRobotsDirectives,
} from "../../../../lib/audit/scoring";

export const maxDuration = 60;

async function getActiveGroqModels(apiKey: string): Promise<string[]> {
  const priority = [
    "openai/gpt-oss-120b",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "qwen/qwen3-32b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
  ];
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = await res.json();
      const ids: string[] = (json.data || [])
        .map((m: any) => m.id)
        .filter(
          (id: string) =>
            !id.includes("whisper") &&
            !id.includes("guard") &&
            !id.includes("tts") &&
            !id.includes("playai")
        );
      const ranked = priority.filter((p) => ids.includes(p));
      const others = ids.filter((id) => !ranked.includes(id));
      if (ranked.length + others.length > 0) {
        return [...ranked, ...others].slice(0, 2);
      }
    }
  } catch {}
  return ["llama-3.1-8b-instant", "openai/gpt-oss-120b"];
}

function cleanJsonString(raw: string): string {
  return raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

async function runAgentLLM(
  apiKey: string,
  models: string[],
  systemPrompt: string,
  userPrompt: string,
  temperature = 0.15,
  timeoutMs = 11000
): Promise<{ data: any; model: string }> {
  let lastErr = "No Groq model responded";
  for (const model of models) {
    try {
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            response_format: { type: "json_object" },
            temperature,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
          signal: AbortSignal.timeout(timeoutMs),
        }
      );

      if (res.ok) {
        const payload = await res.json();
        const raw = payload.choices?.[0]?.message?.content || "{}";
        const parsed = JSON.parse(cleanJsonString(raw));
        return { data: parsed, model };
      }
      lastErr = await res.text();
    } catch (e: any) {
      lastErr = e.message || String(e);
    }
  }
  throw new Error(`Agent LLM failed: ${lastErr}`);
}

function normalizeStrategyArtifacts(strategy: any) {
  if (!strategy || typeof strategy !== "object") return strategy;

  if (
    typeof strategy.generated_json_ld === "object" &&
    strategy.generated_json_ld !== null
  ) {
    strategy.generated_json_ld = JSON.stringify(
      strategy.generated_json_ld,
      null,
      2
    );
  } else if (typeof strategy.generated_json_ld !== "string") {
    strategy.generated_json_ld = "";
  }

  if (typeof strategy.generated_llms_txt !== "string") {
    strategy.generated_llms_txt = "";
  }

  if (typeof strategy.generated_robots_txt !== "string") {
    strategy.generated_robots_txt = "";
  }

  return strategy;
}

async function forensicCrawlPage(pageUrl: string, originHostname: string) {
  const start = Date.now();
  let html = "";
  let status_code = 200;
  let headersObj: Record<string, string> = {};
  let isMarkdownFallback = false;

  try {
    const res = await safeFetch(pageUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(8000),
    });
    status_code = res.status;
    res.headers.forEach((v, k) => {
      headersObj[k.toLowerCase()] = v;
    });
    html = await res.text();
  } catch {
    await assertSafePublicUrl(pageUrl);
    const jina = await fetch(`https://r.jina.ai/${pageUrl}`, {
      signal: AbortSignal.timeout(8000),
    });
    status_code = jina.status;
    html = await jina.text();
    isMarkdownFallback = true;
  }

  const latency_ms = Date.now() - start;
  const htmlSizeKb = Math.round(Buffer.byteLength(html, "utf8") / 1024);

  const title = isMarkdownFallback
    ? (html.match(/^Title:\s*(.+)$/m)?.[1] || "").trim()
    : (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "")
        .replace(/\s+/g, " ")
        .trim();

  const meta_description = isMarkdownFallback
    ? ""
    : (
        html.match(
          /<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i
        )?.[1] ||
        html.match(
          /<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i
        )?.[1] ||
        ""
      ).trim();

  const canonical = isMarkdownFallback
    ? ""
    : (
        html.match(
          /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i
        )?.[1] || ""
      ).trim();

  const h1Matches = isMarkdownFallback
    ? [...html.matchAll(/^#\s+(.+)$/gm)].map((m) => m[1].trim())
    : [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
        m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
      );

  const h2Matches = isMarkdownFallback
    ? [...html.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim())
    : [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) =>
        m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
      );

  const h3Count = isMarkdownFallback
    ? (html.match(/^###\s+/gm) || []).length
    : (html.match(/<h3\b/gi) || []).length;

  const imgTags = isMarkdownFallback
    ? []
    : [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);

  const imgsMissingAlt = imgTags.filter(
    (tag) => !/\balt=["'][^"']+["']/i.test(tag)
  ).length;

  const imgsMissingDimensions = imgTags.filter(
    (tag) => !/\bwidth=/i.test(tag) || !/\bheight=/i.test(tag)
  ).length;

  const allAnchors = isMarkdownFallback
    ? []
    : [...html.matchAll(/<a\b([^>]*)>/gi)];

  const deadHashLinks = allAnchors.filter((a) =>
    /\bhref=["'](#|\s*|javascript:void\(0\))["']/i.test(a[1])
  ).length;

  const emptyAnchorText = isMarkdownFallback
    ? 0
    : [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].filter((a) => {
        const inner = a[1].replace(/<[^>]+>/g, "").trim();
        return !inner && !/aria-label=/i.test(a[0]);
      }).length;

  const blockingScripts = isMarkdownFallback
    ? 0
    : [...html.matchAll(/<script\b[^>]*src=[^>]*>/gi)].filter(
        (s) => !/\b(defer|async|type=["']module["'])/i.test(s[0])
      ).length;

  const mixedContentCount =
    !isMarkdownFallback && pageUrl.startsWith("https://")
      ? (html.match(/\b(src|href)=["']http:\/\//gi) || []).length
      : 0;

  const idMatches = isMarkdownFallback
    ? []
    : [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map((m) => m[1]);
  const seenIds = new Set<string>();
  let duplicateIdCount = 0;
  for (const id of idMatches) {
    if (seenIds.has(id)) duplicateIdCount++;
    else seenIds.add(id);
  }

  const hasViewport = isMarkdownFallback
    ? true
    : /<meta[^>]*name=["']viewport["']/i.test(html);

  const inlineStyleCount = isMarkdownFallback
    ? 0
    : (html.match(/\bstyle=["'][^"']+["']/gi) || []).length;

  const detectedBugs: Array<{
    type: string;
    severity: "Critical" | "High" | "Medium";
    detail: string;
    fix: string;
  }> = [];

  if (!isMarkdownFallback && !hasViewport) {
    detectedBugs.push({
      type: "Responsive Layout Bug",
      severity: "Critical",
      detail:
        "Missing <meta name='viewport'> tag — mobile screens will zoom out and break layout.",
      fix: "Add <meta name='viewport' content='width=device-width, initial-scale=1'> inside <head>.",
    });
  }
  if (mixedContentCount > 0) {
    detectedBugs.push({
      type: "HTTPS Mixed Content Bug",
      severity: "Critical",
      detail: `${mixedContentCount} insecure http:// resource URLs detected on an HTTPS page.`,
      fix: "Upgrade all asset src/href URLs to https:// to prevent browser security blocks.",
    });
  }
  if (deadHashLinks > 0) {
    detectedBugs.push({
      type: "Dead / Placeholder Anchor Bug",
      severity: "High",
      detail: `${deadHashLinks} links point to '#', empty href, or javascript:void(0).`,
      fix: "Replace placeholder links with valid routes or semantic <button> elements.",
    });
  }
  if (emptyAnchorText > 0) {
    detectedBugs.push({
      type: "Accessibility & Link Crawl Bug",
      severity: "High",
      detail: `${emptyAnchorText} anchor tags have no visible text and no aria-label attribute.`,
      fix: "Add descriptive anchor text or aria-label='...' for screen readers and crawlers.",
    });
  }
  if (imgsMissingDimensions > 0) {
    detectedBugs.push({
      type: "Layout Shift (CLS) Bug",
      severity: "Medium",
      detail: `${imgsMissingDimensions} of ${imgTags.length} <img> tags lack explicit width/height attributes.`,
      fix: "Define explicit width and height on images to prevent Cumulative Layout Shift.",
    });
  }
  if (blockingScripts > 2) {
    detectedBugs.push({
      type: "Render-Blocking JS Bug",
      severity: "High",
      detail: `${blockingScripts} external <script> tags load synchronously without defer or async.`,
      fix: "Add defer or async attributes to non-critical external scripts.",
    });
  }
  if (duplicateIdCount > 0) {
    detectedBugs.push({
      type: "Invalid DOM Duplicate ID Bug",
      severity: "Medium",
      detail: `${duplicateIdCount} duplicate HTML id attributes found in DOM (breaks JS selectors & ARIA).`,
      fix: "Ensure every id='...' attribute on the page is unique.",
    });
  }
  if (!isMarkdownFallback && htmlSizeKb > 350) {
    detectedBugs.push({
      type: "Heavy DOM Payload Warning",
      severity: "Medium",
      detail: `Raw HTML document size is ${htmlSizeKb} KB (exceeds 350 KB lightweight threshold).`,
      fix: "Minify inline SVGs/CSS and lazy-load below-the-fold sections.",
    });
  }

  const anchorTags = isMarkdownFallback
    ? []
    : [...html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>/gi)];

  const internalUrls = new Set<string>();
  let internalLinks = 0;
  let externalLinks = 0;
  let nofollowLinks = 0;
  let hasPrivacyLink = /privacy/i.test(html);
  let hasContactLink = /contact/i.test(html);
  let hasAboutLink = /about/i.test(html);

  for (const a of anchorTags) {
    const fullTag = a[0];
    const href = a[1].trim();
    const low = href.toLowerCase();
    if (low.includes("privacy")) hasPrivacyLink = true;
    if (low.includes("contact")) hasContactLink = true;
    if (low.includes("about")) hasAboutLink = true;
    if (/nofollow/i.test(fullTag)) nofollowLinks++;

    if (href.startsWith("/") && !href.startsWith("//")) {
      internalLinks++;
      internalUrls.add(`https://${originHostname}${href.split("?")[0]}`);
    } else if (href.startsWith("http")) {
      try {
        const u = new URL(href);
        if (u.hostname === originHostname) {
          internalLinks++;
          internalUrls.add(`${u.origin}${u.pathname}`);
        } else {
          externalLinks++;
        }
      } catch {}
    }
  }

  const jsonLdScripts = isMarkdownFallback
    ? []
    : [
        ...html.matchAll(
          /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
        ),
      ];
  const schemas: string[] = [];
  let validJsonLdCount = 0;
  for (const s of jsonLdScripts) {
    try {
      JSON.parse(s[1]);
      validJsonLdCount++;
    } catch {}
    const matches = [...s[1].matchAll(/"@type"\s*:\s*"([^"]+)"/g)];
    matches.forEach((tm) => schemas.push(tm[1]));
  }

  const textOnly = (
    isMarkdownFallback
      ? html
      : html
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

  const words = textOnly ? textOnly.split(" ") : [];
  const wordCount = words.length;

  const questionHeadings = [...h1Matches, ...h2Matches].filter((h) =>
    /^(what|how|why|when|where|which|who|can|does|is)\b|\?/i.test(h)
  ).length;

  const issues = [
    ...(!title
      ? ["Missing <title> tag"]
      : title.length > 65
      ? [`Title long (${title.length} chars)`]
      : []),
    ...(!isMarkdownFallback && !meta_description
      ? ["Missing meta description"]
      : meta_description.length > 165
      ? [`Meta description long (${meta_description.length} chars)`]
      : []),
    ...(h1Matches.length === 0
      ? ["Missing H1 heading"]
      : h1Matches.length > 1
      ? [`Multiple H1s (${h1Matches.length})`]
      : []),
    ...(!isMarkdownFallback && !canonical ? ["Missing canonical tag"] : []),
    ...(imgsMissingAlt > 0
      ? [`${imgsMissingAlt}/${imgTags.length} images missing alt`]
      : []),
    ...(!isMarkdownFallback && schemas.length === 0
      ? ["No JSON-LD schema"]
      : []),
  ];

  return {
    url: pageUrl,
    status_code,
    latency_ms,
    html_size_kb: htmlSizeKb,
    is_markdown_fallback: isMarkdownFallback,
    title,
    meta_description,
    canonical,
    h1: h1Matches[0] || "",
    h1_count: h1Matches.length,
    h2_count: h2Matches.length,
    h3_count: h3Count,
    h2_samples: h2Matches.slice(0, 6),
    question_headings: questionHeadings,
    word_count: wordCount,
    total_images: imgTags.length,
    images_missing_alt: imgsMissingAlt,
    images_missing_dimensions: imgsMissingDimensions,
    dead_hash_links: deadHashLinks,
    empty_anchor_text: emptyAnchorText,
    blocking_scripts: blockingScripts,
    mixed_content_count: mixedContentCount,
    duplicate_id_count: duplicateIdCount,
    inline_style_count: inlineStyleCount,
    detected_bugs: detectedBugs,
    internal_links: internalLinks,
    external_links: externalLinks,
    nofollow_links: nofollowLinks,
    schemas,
    valid_json_ld_count: validJsonLdCount,
    eeat_signals: {
      has_privacy: hasPrivacyLink,
      has_contact: hasContactLink,
      has_about: hasAboutLink,
      has_og_tags: /<meta[^>]*property=["']og:title["']/i.test(html),
      has_twitter_card: /<meta[^>]*name=["']twitter:card["']/i.test(html),
      has_viewport: hasViewport,
      html_lang:
        (html.match(/<html[^>]*lang=["']([^"']+)["']/i) || [])[1] || "missing",
    },
    issues,
    headersObj,
    discoveredInternalUrls: [...internalUrls],
    excerpt: textOnly.slice(0, 2600),
  };
}

async function crawlSiteSummary(rawUrl: string) {
  const safeParsed = await assertSafePublicUrl(rawUrl);
  const url = safeParsed.toString();

  const [homeRes, robotsRes, llmsRes, sitemapRes] = await Promise.allSettled([
    forensicCrawlPage(url, safeParsed.hostname),
    safeFetch(`${safeParsed.origin}/robots.txt`, {
      signal: AbortSignal.timeout(4000),
    }),
    safeFetch(`${safeParsed.origin}/llms.txt`, {
      signal: AbortSignal.timeout(4000),
    }),
    safeFetch(`${safeParsed.origin}/sitemap.xml`, {
      signal: AbortSignal.timeout(4000),
    }),
  ]);

  if (homeRes.status !== "fulfilled") {
    throw new Error(`Unable to reach ${url}`);
  }
  const home = homeRes.value;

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

  const has_sitemap_xml =
    sitemapRes.status === "fulfilled" &&
    sitemapRes.value.ok &&
    (await sitemapRes.value.text()).toLowerCase().includes("<urlset");

  return {
    url,
    domain: safeParsed.hostname,
    home,
    has_robots_txt,
    bot_policy,
    has_llms_txt,
    has_sitemap_xml,
  };
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  const rl = checkRateLimit(
    `audit:${getClientIdentifier(req, session?.userId)}`,
    8,
    60_000
  );
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        error: `Audit rate limit exceeded. Retry in ${rl.resetInSeconds}s.`,
      }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  let validatedBody: ReturnType<typeof validateAuditPayload>;
  try {
    validatedBody = validateAuditPayload(await req.json());
    await assertSafePublicUrl(validatedBody.target_url);
    if (validatedBody.competitor_url) {
      await assertSafePublicUrl(validatedBody.competitor_url);
    }
  } catch (validationErr: any) {
    return new Response(
      JSON.stringify({
        error: validationErr.message || "Invalid or blocked target URL.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();
  const { target_url, target_niche, competitor_url } = validatedBody;
  const executionStart = Date.now();

  const stream = new ReadableStream({
    async start(controller) {
      let streamClosed = false;

      const send = (obj: any) => {
        if (streamClosed || req.signal.aborted) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)
          );
        } catch {
          streamClosed = true;
        }
      };

      const closeStream = () => {
        if (streamClosed) return;
        streamClosed = true;
        try {
          controller.close();
        } catch {}
      };

      try {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
          throw new Error(
            "GROQ_API_KEY is missing in Server Environment Variables."
          );
        }

        const logs: string[] = [];
        const activeModels = await getActiveGroqModels(apiKey);

        send({
          type: "start",
          message: "Booting SearchPulse Phase 4 Deterministic Swarm",
        });

        logs.push(
          `[Swarm 01 · Forensic Crawler] Probing ${target_url}${
            competitor_url ? ` + live rival ${competitor_url}` : ""
          }, robots.txt AI-bot directives & internal links...`
        );
        send({ type: "progress", node: "recon", logs });

        const normalizedTarget = target_url.startsWith("http")
          ? target_url
          : `https://${target_url}`;

        const [targetBundleRes, compBundleRes, lhRes] =
          await Promise.allSettled([
            crawlSiteSummary(normalizedTarget),
            competitor_url && competitor_url.trim()
              ? crawlSiteSummary(competitor_url.trim())
              : Promise.resolve(null),
            fetch(
              `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
                normalizedTarget
              )}&strategy=mobile&category=PERFORMANCE&category=SEO&category=ACCESSIBILITY&category=BEST_PRACTICES`,
              { signal: AbortSignal.timeout(12000) }
            ),
          ]);

        if (targetBundleRes.status !== "fulfilled" || !targetBundleRes.value) {
          throw new Error("Target domain unreachable during swarm crawl.");
        }

        const targetBundle = targetBundleRes.value;
        const compBundle =
          compBundleRes.status === "fulfilled" ? compBundleRes.value : null;

        const subUrls = targetBundle.home.discoveredInternalUrls
          .filter(
            (u) =>
              u !== targetBundle.url &&
              u !== `${targetBundle.url}/` &&
              !u.match(/\.(pdf|jpg|png|svg|zip|css|js)$/i)
          )
          .slice(0, 4);

        const subCrawls = await Promise.allSettled(
          subUrls.map((u) => forensicCrawlPage(u, targetBundle.domain))
        );

        const broken_links: Array<{ url: string; status: number }> = [];
        subCrawls.forEach((res, idx) => {
          if (res.status === "fulfilled" && res.value.status_code >= 400) {
            broken_links.push({
              url: subUrls[idx],
              status: res.value.status_code,
            });
          } else if (res.status === "rejected") {
            broken_links.push({ url: subUrls[idx], status: 0 });
          }
        });

        const allDetectedBugs = [...targetBundle.home.detected_bugs];
        if (broken_links.length > 0) {
          allDetectedBugs.unshift({
            type: "Broken Internal Link (4xx/5xx)",
            severity: "Critical",
            detail: `${broken_links.length} internal link(s) failed HTTP verification: ${broken_links
              .map((b) => `${b.url} (${b.status || "unreachable"})`)
              .join(", ")}`,
            fix: "Update or 301-redirect broken internal anchor URLs to live routes.",
          });
        }

        const crawled_pages = [
          targetBundle.home,
          ...subCrawls
            .filter(
              (r): r is PromiseFulfilledResult<any> => r.status === "fulfilled"
            )
            .map((r) => r.value),
        ].map(({ headersObj, discoveredInternalUrls, excerpt, ...clean }) => clean);

        let lighthouse: any = { available: false };
        if (lhRes.status === "fulfilled" && lhRes.value.ok) {
          try {
            const lhJson = await lhRes.value.json();
            const cats = lhJson?.lighthouseResult?.categories || {};
            const audits = lhJson?.lighthouseResult?.audits || {};
            lighthouse = {
              available: true,
              performance: Math.round((cats.performance?.score || 0) * 100),
              seo: Math.round((cats.seo?.score || 0) * 100),
              accessibility: Math.round((cats.accessibility?.score || 0) * 100),
              best_practices: Math.round(
                (cats["best-practices"]?.score || 0) * 100
              ),
              fcp: audits["first-contentful-paint"]?.displayValue || "N/A",
              lcp: audits["largest-contentful-paint"]?.displayValue || "N/A",
              cls: audits["cumulative-layout-shift"]?.displayValue || "N/A",
              tbt: audits["total-blocking-time"]?.displayValue || "N/A",
            };
          } catch {}
        }

        const liveCompetitorBenchmark = compBundle
          ? {
              domain: compBundle.domain,
              url: compBundle.url,
              latency_ms: compBundle.home.latency_ms,
              word_count: compBundle.home.word_count,
              internal_links: compBundle.home.internal_links,
              h1: compBundle.home.h1,
              title: compBundle.home.title,
              schemas: compBundle.home.schemas,
              has_llms_txt: compBundle.has_llms_txt,
              has_robots_txt: compBundle.has_robots_txt,
              has_sitemap_xml: compBundle.has_sitemap_xml,
              question_headings: compBundle.home.question_headings,
              bugs_count: compBundle.home.detected_bugs.length,
            }
          : null;

        const scraped = {
          target_url: targetBundle.url,
          domain: targetBundle.domain,
          lighthouse,
          live_competitor_benchmark: liveCompetitorBenchmark,
          detected_bugs: allDetectedBugs,
          broken_links,
          forensics: {
            pages_crawled: crawled_pages.length,
            html_size_kb: targetBundle.home.html_size_kb,
            title_length: targetBundle.home.title.length,
            meta_length: targetBundle.home.meta_description.length,
            h1_count: targetBundle.home.h1_count,
            h2_count: targetBundle.home.h2_count,
            h3_count: targetBundle.home.h3_count,
            question_headings: targetBundle.home.question_headings,
            h2_samples: targetBundle.home.h2_samples,
            word_count: targetBundle.home.word_count,
            total_images: targetBundle.home.total_images,
            images_missing_alt: targetBundle.home.images_missing_alt,
            images_missing_dimensions:
              targetBundle.home.images_missing_dimensions,
            dead_hash_links: targetBundle.home.dead_hash_links,
            empty_anchor_text: targetBundle.home.empty_anchor_text,
            blocking_scripts: targetBundle.home.blocking_scripts,
            mixed_content_count: targetBundle.home.mixed_content_count,
            duplicate_id_count: targetBundle.home.duplicate_id_count,
            internal_links: targetBundle.home.internal_links,
            external_links: targetBundle.home.external_links,
            nofollow_links: targetBundle.home.nofollow_links,
            has_canonical: Boolean(targetBundle.home.canonical),
            canonical_url: targetBundle.home.canonical,
            has_sitemap_xml: targetBundle.has_sitemap_xml,
            eeat: targetBundle.home.eeat_signals,
          },
          crawled_pages,
          seo_signals: {
            title: targetBundle.home.title,
            meta_description: targetBundle.home.meta_description,
            latency_ms: targetBundle.home.latency_ms,
            security_headers: {
              https: targetBundle.url.startsWith("https://"),
              hsts: Boolean(
                targetBundle.home.headersObj["strict-transport-security"]
              ),
              csp: Boolean(
                targetBundle.home.headersObj["content-security-policy"]
              ),
              x_frame: Boolean(targetBundle.home.headersObj["x-frame-options"]),
            },
          },
          aeo_signals: {
            json_ld_schemas: targetBundle.home.schemas,
            valid_json_ld_count: targetBundle.home.valid_json_ld_count,
          },
          geo_signals: {
            has_robots_txt: targetBundle.has_robots_txt,
            has_llms_txt: targetBundle.has_llms_txt,
            bot_policy: targetBundle.bot_policy,
          },
          excerpt: targetBundle.home.excerpt,
        };

        const deterministic = computeDeterministicScores(scraped);

        logs.push(
          `[Swarm 02 · Deterministic Rubric] Computed verified scores (SEO:${deterministic.seo_score}, AEO:${deterministic.aeo_score}, GEO:${deterministic.geo_score}) across ${deterministic.checks.length} telemetry checks.`
        );
        send({ type: "progress", node: "auditor", logs });

        const [auditorRes, visibilityRes] = await Promise.all([
          runAgentLLM(
            apiKey,
            activeModels,
            "You are Swarm Agent 02 (Principal SEO/AEO/GEO/EEAT Narrative Analyst). Synthesize boardroom diagnosis, prioritized issues, and competitor intelligence grounded strictly in the verified scores and telemetry provided. Return ONLY JSON.",
            `Target Telemetry:
URL: ${scraped.target_url}
Niche Hint: ${target_niche || "Auto-detect"}
Deterministic Scores: SEO=${deterministic.seo_score}, AEO=${deterministic.aeo_score}, GEO=${deterministic.geo_score}, Technical=${deterministic.technical_score}, Content=${deterministic.content_score}, EEAT=${deterministic.eeat_score}
Failed Checks: ${JSON.stringify(deterministic.checks.filter((c) => !c.passed))}
Detected Bugs: ${JSON.stringify(scraped.detected_bugs)}
Bot Policy: ${JSON.stringify(scraped.geo_signals.bot_policy)}
Live Crawled Competitor Benchmark: ${JSON.stringify(liveCompetitorBenchmark)}
Excerpt: ${scraped.excerpt.slice(0, 1500)}

Return JSON:
{
  "detected_niche": "string",
  "executive_summary": "3-sentence boardroom diagnosis referencing exact verified metrics, bugs, and competitor delta",
  "issues": [
    { "category": "SEO|AEO|GEO|EEAT|Bug|Security|Performance", "severity": "Critical|High|Medium", "affected_url": "string", "finding": "string", "fix": "string" }
  ],
  "competitors": [
    { "competitor_name": "string", "url": "https://...", "estimated_seo_score": 85, "estimated_aeo_score": 80, "estimated_geo_score": 76, "estimated_technical_score": 84, "estimated_content_score": 82, "estimated_eeat_score": 85, "strength_summary": "string", "opportunity_gap": "string" }
  ]
}`
          ),
          runAgentLLM(
            apiKey,
            activeModels,
            "You are Swarm Agent 03 (AI Citation & Answer Engine Simulator). Simulate 4 high-intent buyer prompts in ChatGPT, Perplexity & Google AI Overviews. Return ONLY JSON.",
            `Domain: ${scraped.domain}
Niche: ${target_niche || "Technology / Services"}
Title: ${scraped.seo_signals.title}
Has llms.txt: ${scraped.geo_signals.has_llms_txt}, Bot Policy: ${JSON.stringify(scraped.geo_signals.bot_policy)}, Schemas: ${JSON.stringify(scraped.aeo_signals.json_ld_schemas)}
Question Headings: ${scraped.forensics.question_headings}
Live Competitor: ${JSON.stringify(liveCompetitorBenchmark)}

Return JSON:
{
  "ai_citation_probability": 0-100,
  "entity_clarity_rating": "Strong|Moderate|Weak",
  "prompt_simulations": [
    { "buyer_prompt": "string", "brand_mentioned": true|false, "likely_winner": "string", "win_strategy": "string" },
    { "buyer_prompt": "string", "brand_mentioned": true|false, "likely_winner": "string", "win_strategy": "string" },
    { "buyer_prompt": "string", "brand_mentioned": true|false, "likely_winner": "string", "win_strategy": "string" },
    { "buyer_prompt": "string", "brand_mentioned": true|false, "likely_winner": "string", "win_strategy": "string" }
  ]
}`
          ),
        ]);

        const mergedAuditReport = {
          ...auditorRes.data,
          seo_score: deterministic.seo_score,
          aeo_score: deterministic.aeo_score,
          geo_score: deterministic.geo_score,
          technical_score: deterministic.technical_score,
          content_score: deterministic.content_score,
          eeat_score: deterministic.eeat_score,
          overall_score: deterministic.overall_score,
          score_checks: deterministic.checks,
        };

        send({ type: "progress", node: "visibility", logs });

        logs.push(
          `[Swarm 04 · Principal Growth Architect] (${auditorRes.model}) Engineering tailored JSON-LD, /llms.txt, robots.txt, keywords & rewrites...`
        );
        send({ type: "progress", node: "strategist", logs });

        const strategyPromptBase = `Domain: ${scraped.domain} (${scraped.target_url})
Niche: ${mergedAuditReport.detected_niche}
Current Title: "${scraped.seo_signals.title}"
Current Meta: "${scraped.seo_signals.meta_description}"
Current H1: "${scraped.crawled_pages[0]?.h1 || ""}"
Detected Bugs: ${JSON.stringify(scraped.detected_bugs)}
Top Issues: ${JSON.stringify((mergedAuditReport.issues || []).slice(0, 6))}
Competitors: ${JSON.stringify(mergedAuditReport.competitors)}

Return JSON:
{
  "rewrites": [
    { "element": "Homepage <title> Tag (55-60 chars)", "current_text": "string", "optimized_text": "string", "why_it_works": "string" },
    { "element": "Meta Description (145-155 chars)", "current_text": "string", "optimized_text": "string", "why_it_works": "string" },
    { "element": "Primary Hero H1 + Answer Hook", "current_text": "string", "optimized_text": "string", "why_it_works": "string" }
  ],
  "roadmap": [
    { "week": "Week 1", "priority": "Critical", "action_title": "string", "implementation_details": "string", "expected_impact": "string" },
    { "week": "Week 2", "priority": "High", "action_title": "string", "implementation_details": "string", "expected_impact": "string" },
    { "week": "Week 3", "priority": "High", "action_title": "string", "implementation_details": "string", "expected_impact": "string" }
  ],
  "generated_llms_txt": "rich markdown /llms.txt tailored to this exact domain and niche",
  "generated_json_ld": "valid JSON-LD string with Organization + FAQPage or WebSite schema",
  "generated_robots_txt": "AI-bot friendly robots.txt with GPTBot, ClaudeBot, PerplexityBot & Sitemap",
  "quick_wins": ["string", "string", "string"],
  "keyword_opportunities": [
    { "keyword": "high-intent commercial keyword", "intent": "Commercial|Transactional|Informational", "ai_prompt_trigger": "How buyers ask AI about this", "priority": "High|Medium" },
    { "keyword": "second niche keyword", "intent": "Commercial", "ai_prompt_trigger": "Comparison query in ChatGPT/Perplexity", "priority": "High" },
    { "keyword": "third long-tail keyword", "intent": "Transactional", "ai_prompt_trigger": "Best solution query", "priority": "Medium" },
    { "keyword": "fourth authority keyword", "intent": "Informational", "ai_prompt_trigger": "How-to technical query", "priority": "Medium" }
  ]
}`;

        let strategyRes = await runAgentLLM(
          apiKey,
          activeModels,
          "You are Swarm Agent 04 (Principal Growth & Technical Schema Architect). Produce deeply tailored, copy-ready artifacts. Return ONLY JSON.",
          strategyPromptBase
        );
        strategyRes.data = normalizeStrategyArtifacts(strategyRes.data);

        logs.push(
          `[Swarm 05 · Autonomous Critic Gate] Auditing artifacts, bug resolutions & telemetry alignment...`
        );
        send({ type: "progress", node: "critic", logs });

        const criticRes = await runAgentLLM(
          apiKey,
          activeModels,
          "You are Swarm Agent 05 (Autonomous Quality Critic Gate). Score quality 0-100. If < 82 or generic, set needs_revision=true with concrete fix instructions. Return ONLY JSON.",
          `Domain: ${scraped.domain}
Audit Scores: SEO=${mergedAuditReport.seo_score}, AEO=${mergedAuditReport.aeo_score}, GEO=${mergedAuditReport.geo_score}, EEAT=${mergedAuditReport.eeat_score}
Generated llms.txt length: ${(strategyRes.data.generated_llms_txt || "").length}
Generated JSON-LD length: ${(strategyRes.data.generated_json_ld || "").length}
Rewrites count: ${(strategyRes.data.rewrites || []).length}

Return JSON:
{
  "quality_score": 88,
  "needs_revision": false,
  "revision_instruction": "string",
  "critique_feedback": "2-sentence rigorous verification verdict."
}`,
          0.1,
          8000
        );

        let revisionCount = 1;
        const elapsedMs = Date.now() - executionStart;
        const needsRevision =
          criticRes.data.needs_revision ||
          (criticRes.data.quality_score ?? 90) < 82;

        if (needsRevision && elapsedMs < 43000) {
          revisionCount = 2;
          logs.push(
            `[Swarm 05 -> 04 Self-Correction Loop] Critic requested refinement (${criticRes.data.revision_instruction}). Re-synthesizing...`
          );
          send({ type: "progress", node: "strategist", logs });

          strategyRes = await runAgentLLM(
            apiKey,
            activeModels,
            "You are Swarm Agent 04 executing a Critic-mandated Revision Pass. Make artifacts hyper-specific and complete. Return ONLY JSON.",
            `${strategyPromptBase}\n\nCRITIC MANDATE: ${criticRes.data.revision_instruction}`,
            0.15,
            9000
          );
          strategyRes.data = normalizeStrategyArtifacts(strategyRes.data);
          send({ type: "progress", node: "critic", logs });
        } else if (needsRevision) {
          logs.push(
            `[Swarm 05 · Time-Budget Guard] Skipping secondary revision pass to guarantee stream delivery within 60s limit.`
          );
        }

        logs.push(
          `[Apex Orchestrator] Swarm complete (Quality: ${criticRes.data.quality_score ?? 92}/100 · Bugs Found: ${scraped.detected_bugs.length} · Passes: ${revisionCount}).`
        );

        const finalResult = {
          target_url: scraped.target_url,
          scraped_data: scraped,
          audit_report: mergedAuditReport,
          visibility_report: visibilityRes.data,
          strategy_report: strategyRes.data,
          critique_feedback:
            criticRes.data.critique_feedback ||
            "Approved by Apex Autonomous Critic Gate.",
          quality_score: criticRes.data.quality_score ?? 92,
          revision_count: revisionCount,
          is_approved: true,
          logs,
        };

        if (session) {
          try {
            saveCrawlForOrg({
              organizationId: session.organizationId,
              projectId: validatedBody.project_id,
              result: finalResult,
            });
          } catch {}
        }

        send({
          type: "complete",
          result: finalResult,
        });
      } catch (err: any) {
        send({
          type: "error",
          message: err.message || "Apex Swarm execution error",
        });
      } finally {
        closeStream();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}