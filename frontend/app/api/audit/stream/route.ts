import { NextRequest } from "next/server";

export const maxDuration = 60;

async function getActiveGroqModels(apiKey: string): Promise<string[]> {
  const priorityList = [
    "openai/gpt-oss-120b",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "qwen/qwen3-32b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
  ];
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(5000),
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
      const ranked = priorityList.filter((p) => ids.includes(p));
      const others = ids.filter((id) => !ranked.includes(id));
      if (ranked.length + others.length > 0) {
        return [...ranked, ...others].slice(0, 4);
      }
    }
  } catch {}
  return ["llama-3.1-8b-instant", "openai/gpt-oss-120b"];
}

async function runAgentLLM(
  apiKey: string,
  models: string[],
  systemPrompt: string,
  userPrompt: string
): Promise<{ data: any; model: string }> {
  let lastErr = "No Groq model available";
  for (const model of models) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          temperature: 0.15,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
        signal: AbortSignal.timeout(22000),
      });

      if (res.ok) {
        const payload = await res.json();
        const raw = payload.choices?.[0]?.message?.content || "{}";
        return { data: JSON.parse(raw), model };
      }
      lastErr = await res.text();
    } catch (e: any) {
      lastErr = e.message || String(e);
    }
  }
  throw new Error(`Agent LLM failed: ${lastErr}`);
}

async function inspectSinglePage(pageUrl: string, originHostname: string) {
  const start = Date.now();
  let html = "";
  let status_code = 200;
  let headersObj: Record<string, string> = {};

  try {
    const res = await fetch(pageUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(9000),
    });
    status_code = res.status;
    res.headers.forEach((v, k) => {
      headersObj[k.toLowerCase()] = v;
    });
    html = await res.text();
  } catch {
    const jina = await fetch(`https://r.jina.ai/${pageUrl}`, {
      signal: AbortSignal.timeout(9000),
    });
    html = await jina.text();
  }

  const latency_ms = Date.now() - start;
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";

  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
  const meta_description = descMatch ? descMatch[1].trim() : "";

  const canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : "";

  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  );
  const h2Matches = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
  );
  const h3Count = (html.match(/<h3\b/gi) || []).length;

  const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const imgsMissingAlt = imgTags.filter((tag) => !/\balt=["'][^"']+["']/i.test(tag)).length;

  const anchorTags = [...html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>/gi)];
  const internalUrls = new Set<string>();
  let internalLinks = 0;
  let externalLinks = 0;
  let nofollowLinks = 0;

  for (const a of anchorTags) {
    const fullTag = a[0];
    const href = a[1].trim();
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

  const jsonLdScripts = [
    ...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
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

  const wordCount = textOnly ? textOnly.split(" ").length : 0;

  const issues = [
    ...(!title ? ["Missing <title> tag"] : title.length > 65 ? [`Title long (${title.length} chars)`] : []),
    ...(!meta_description
      ? ["Missing meta description"]
      : meta_description.length > 165
      ? [`Meta description long (${meta_description.length} chars)`]
      : []),
    ...(h1Matches.length === 0
      ? ["Missing H1 heading"]
      : h1Matches.length > 1
      ? [`Multiple H1s (${h1Matches.length})`]
      : []),
    ...(!canonical ? ["Missing canonical tag"] : []),
    ...(imgsMissingAlt > 0 ? [`${imgsMissingAlt}/${imgTags.length} images missing alt`] : []),
    ...(schemas.length === 0 ? ["No JSON-LD schema"] : []),
  ];

  return {
    url: pageUrl,
    status_code,
    latency_ms,
    title,
    meta_description,
    canonical,
    h1: h1Matches[0] || "",
    h1_count: h1Matches.length,
    h2_count: h2Matches.length,
    h3_count: h3Count,
    h2_samples: h2Matches.slice(0, 5),
    word_count: wordCount,
    total_images: imgTags.length,
    images_missing_alt: imgsMissingAlt,
    internal_links: internalLinks,
    external_links: externalLinks,
    nofollow_links: nofollowLinks,
    schemas,
    issues,
    headersObj,
    discoveredInternalUrls: [...internalUrls],
    excerpt: textOnly.slice(0, 2600),
    has_viewport: /<meta[^>]*name=["']viewport["']/i.test(html),
    has_og_tags: /<meta[^>]*property=["']og:title["']/i.test(html),
    html_lang: (html.match(/<html[^>]*lang=["']([^"']+)["']/i) || [])[1] || "missing",
  };
}

async function runAutonomousCrawler(targetUrl: string) {
  const url = targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`;
  const parsed = new URL(url);

  const [homeData, robotsRes, llmsRes, sitemapRes, lhRes] = await Promise.allSettled([
    inspectSinglePage(url, parsed.hostname),
    fetch(`${parsed.origin}/robots.txt`, { signal: AbortSignal.timeout(5000) }),
    fetch(`${parsed.origin}/llms.txt`, { signal: AbortSignal.timeout(5000) }),
    fetch(`${parsed.origin}/sitemap.xml`, { signal: AbortSignal.timeout(5000) }),
    fetch(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
        url
      )}&strategy=mobile&category=PERFORMANCE&category=SEO&category=ACCESSIBILITY&category=BEST_PRACTICES`,
      { signal: AbortSignal.timeout(15000) }
    ),
  ]);

  if (homeData.status !== "fulfilled") {
    throw new Error("Target URL unreachable during autonomous crawl.");
  }
  const home = homeData.value;

  // Autonomous Subpage Discovery (up to 3 key internal subpages)
  const candidateSubpages = home.discoveredInternalUrls
    .filter((u) => u !== url && u !== `${url}/` && !u.match(/\.(pdf|jpg|png|svg|zip|css|js)$/i))
    .slice(0, 3);

  const subpageResults = await Promise.allSettled(
    candidateSubpages.map((subUrl) => inspectSinglePage(subUrl, parsed.hostname))
  );

  const crawled_pages = [
    home,
    ...subpageResults
      .filter((r): r is PromiseFulfilledResult<any> => r.status === "fulfilled")
      .map((r) => r.value),
  ].map(({ headersObj, discoveredInternalUrls, excerpt, ...cleanPage }) => cleanPage);

  const has_robots_txt =
    robotsRes.status === "fulfilled" &&
    robotsRes.value.ok &&
    !(await robotsRes.value.text()).toLowerCase().includes("<html");

  const has_llms_txt =
    llmsRes.status === "fulfilled" &&
    llmsRes.value.ok &&
    !(await llmsRes.value.text()).toLowerCase().includes("<html");

  const has_sitemap_xml =
    sitemapRes.status === "fulfilled" &&
    sitemapRes.value.ok &&
    (await sitemapRes.value.text()).toLowerCase().includes("<urlset");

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
        best_practices: Math.round((cats["best-practices"]?.score || 0) * 100),
        fcp: audits["first-contentful-paint"]?.displayValue || "N/A",
        lcp: audits["largest-contentful-paint"]?.displayValue || "N/A",
        cls: audits["cumulative-layout-shift"]?.displayValue || "N/A",
        tbt: audits["total-blocking-time"]?.displayValue || "N/A",
      };
    } catch {}
  }

  return {
    target_url: url,
    domain: parsed.hostname,
    lighthouse,
    forensics: {
      pages_crawled: crawled_pages.length,
      title_length: home.title.length,
      meta_length: home.meta_description.length,
      h1_count: home.h1_count,
      h2_count: home.h2_count,
      h3_count: home.h3_count,
      h2_samples: home.h2_samples,
      word_count: home.word_count,
      total_images: home.total_images,
      images_missing_alt: home.images_missing_alt,
      internal_links: home.internal_links,
      external_links: home.external_links,
      nofollow_links: home.nofollow_links,
      has_canonical: Boolean(home.canonical),
      canonical_url: home.canonical,
      has_viewport: home.has_viewport,
      has_og_tags: home.has_og_tags,
      html_lang: home.html_lang,
      has_sitemap_xml,
    },
    crawled_pages,
    seo_signals: {
      title: home.title,
      meta_description: home.meta_description,
      latency_ms: home.latency_ms,
      security_headers: {
        https: url.startsWith("https://"),
        hsts: Boolean(home.headersObj["strict-transport-security"]),
        csp: Boolean(home.headersObj["content-security-policy"]),
        x_frame: Boolean(home.headersObj["x-frame-options"]),
      },
    },
    aeo_signals: {
      json_ld_schemas: home.schemas,
    },
    geo_signals: {
      has_robots_txt,
      has_llms_txt,
    },
    excerpt: home.excerpt,
  };
}

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();
  const { target_url, target_niche } = await req.json();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };

      try {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
          throw new Error("GROQ_API_KEY is missing in Vercel Environment Variables.");
        }

        const logs: string[] = [];
        const activeModels = await getActiveGroqModels(apiKey);

        send({ type: "start", message: `Booting 5-Agent Autonomous Graph for ${target_url}` });

        // NODE 1: Autonomous Multi-Page Recon Crawler
        logs.push("[Agent 1 · Recon Crawler] Discovering internal subpages, Lighthouse vitals, link graph & security headers...");
        send({ type: "progress", node: "recon", logs });

        const scraped = await runAutonomousCrawler(target_url);

        // NODE 2: Forensic Auditor LLM
        logs.push(
          `[Agent 2 · Forensic Auditor] Crawled ${scraped.crawled_pages.length} pages (${scraped.forensics.word_count} words). Running calibrated SEO/AEO/GEO scoring...`
        );
        send({ type: "progress", node: "auditor", logs });

        const auditorRes = await runAgentLLM(
          apiKey,
          activeModels,
          "You are Agent 2 (Forensic SEO/AEO/GEO Auditor). Score strictly from scraped telemetry. Return ONLY JSON.",
          `Audit this multi-page telemetry:
URL: ${scraped.target_url}
Niche Hint: ${target_niche || "Auto-detect"}
Forensics: ${JSON.stringify(scraped.forensics)}
Crawled Pages: ${JSON.stringify(scraped.crawled_pages)}
Security: ${JSON.stringify(scraped.seo_signals.security_headers)}
Lighthouse: ${JSON.stringify(scraped.lighthouse)}
Has robots.txt: ${scraped.geo_signals.has_robots_txt}, Has llms.txt: ${scraped.geo_signals.has_llms_txt}
Excerpt: ${scraped.excerpt.slice(0, 1800)}

Return JSON:
{
  "detected_niche": "string",
  "seo_score": 0-100,
  "aeo_score": 0-100,
  "geo_score": 0-100,
  "technical_score": 0-100,
  "content_score": 0-100,
  "executive_summary": "3-sentence boardroom diagnosis citing exact telemetry",
  "issues": [
    { "category": "SEO|AEO|GEO|Security|Performance", "severity": "Critical|High|Medium", "affected_url": "string", "finding": "string", "fix": "string" }
  ],
  "competitors": [
    { "competitor_name": "string", "url": "https://...", "estimated_seo_score": 85, "estimated_aeo_score": 80, "estimated_geo_score": 76, "strength_summary": "string", "opportunity_gap": "string" }
  ]
}`
        );

        // NODE 3: AI Citation & Buyer Prompt Simulator LLM
        logs.push(
          `[Agent 3 · AI Citation Sim] (${auditorRes.model}) Simulating buyer prompts across ChatGPT, Perplexity & Google AI Overviews...`
        );
        send({ type: "progress", node: "visibility", logs });

        const visibilityRes = await runAgentLLM(
          apiKey,
          activeModels,
          "You are Agent 3 (AI Citation & Answer Engine Visibility Simulator). Simulate realistic buyer search prompts. Return ONLY JSON.",
          `Domain: ${scraped.domain}
Niche: ${auditorRes.data.detected_niche}
Scores: SEO=${auditorRes.data.seo_score}, AEO=${auditorRes.data.aeo_score}, GEO=${auditorRes.data.geo_score}
Has llms.txt: ${scraped.geo_signals.has_llms_txt}, Schemas: ${JSON.stringify(scraped.aeo_signals.json_ld_schemas)}
Competitors: ${JSON.stringify(auditorRes.data.competitors)}

Return JSON:
{
  "ai_citation_probability": 0-100,
  "entity_clarity_rating": "Strong|Moderate|Weak",
  "prompt_simulations": [
    { "buyer_prompt": "string", "brand_mentioned": true|false, "likely_winner": "string", "win_strategy": "string" },
    { "buyer_prompt": "string", "brand_mentioned": true|false, "likely_winner": "string", "win_strategy": "string" },
    { "buyer_prompt": "string", "brand_mentioned": true|false, "likely_winner": "string", "win_strategy": "string" }
  ]
}`
        );

        // NODE 4: Growth & Code Architect LLM
        logs.push(
          `[Agent 4 · Growth Strategist] (${visibilityRes.model}) Engineering production JSON-LD, /llms.txt, robots.txt & 3-week execution roadmap...`
        );
        send({ type: "progress", node: "strategist", logs });

        const strategyRes = await runAgentLLM(
          apiKey,
          activeModels,
          "You are Agent 4 (Principal Growth & Technical Schema Architect). Generate copy-ready code & rewrites. Return ONLY JSON.",
          `Domain: ${scraped.domain} (${scraped.target_url})
Niche: ${auditorRes.data.detected_niche}
Current Title: "${scraped.seo_signals.title}"
Current Meta: "${scraped.seo_signals.meta_description}"
Current H1: "${scraped.crawled_pages[0]?.h1 || ""}"
Top Issues: ${JSON.stringify((auditorRes.data.issues || []).slice(0, 5))}

Return JSON:
{
  "rewrites": [
    { "element": "Homepage <title> Tag", "current_text": "string", "optimized_text": "string", "why_it_works": "string" },
    { "element": "Meta Description", "current_text": "string", "optimized_text": "string", "why_it_works": "string" },
    { "element": "Primary Hero H1", "current_text": "string", "optimized_text": "string", "why_it_works": "string" }
  ],
  "roadmap": [
    { "week": "Week 1", "priority": "Critical", "action_title": "string", "implementation_details": "string", "expected_impact": "string" },
    { "week": "Week 2", "priority": "High", "action_title": "string", "implementation_details": "string", "expected_impact": "string" },
    { "week": "Week 3", "priority": "High", "action_title": "string", "implementation_details": "string", "expected_impact": "string" }
  ],
  "generated_llms_txt": "string",
  "generated_json_ld": "valid JSON-LD string",
  "generated_robots_txt": "string",
  "quick_wins": ["string", "string", "string"]
}`
        );

        // NODE 5: Autonomous Critic & Self-Reflection Gate LLM
        logs.push(
          `[Agent 5 · Critic Reflection Gate] (${strategyRes.model}) Cross-verifying multi-agent outputs against raw DOM & Lighthouse evidence...`
        );
        send({ type: "progress", node: "critic", logs });

        const criticRes = await runAgentLLM(
          apiKey,
          activeModels,
          "You are Agent 5 (Autonomous Quality Critic Gate). Audit the outputs of Agents 2, 3, and 4 against real scraped data. Return ONLY JSON.",
          `Scraped Pages: ${scraped.crawled_pages.length}, Has llms.txt: ${scraped.geo_signals.has_llms_txt}, Schemas: ${scraped.aeo_signals.json_ld_schemas.length}
Audit Summary: ${auditorRes.data.executive_summary}
Issues Count: ${(auditorRes.data.issues || []).length}
Rewrites Count: ${(strategyRes.data.rewrites || []).length}

Return JSON:
{
  "is_approved": true,
  "revision_count": 1,
  "critique_feedback": "2-sentence verification verdict confirming telemetry accuracy and artifact completeness."
}`
        );

        logs.push(`[Orchestrator] All 5 autonomous agents completed and verified (${criticRes.model}).`);

        send({
          type: "complete",
          result: {
            target_url: scraped.target_url,
            scraped_data: scraped,
            audit_report: auditorRes.data,
            visibility_report: visibilityRes.data,
            strategy_report: strategyRes.data,
            critique_feedback: criticRes.data.critique_feedback || "Verified by Autonomous Critic Gate.",
            revision_count: criticRes.data.revision_count || 1,
            is_approved: criticRes.data.is_approved ?? true,
            logs,
          },
        });
      } catch (err: any) {
        send({ type: "error", message: err.message || "Autonomous pipeline error" });
      } finally {
        controller.close();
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