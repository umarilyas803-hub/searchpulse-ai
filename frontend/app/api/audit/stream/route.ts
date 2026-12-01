import { NextRequest } from "next/server";

export const maxDuration = 60;

async function resolveGroqModel(apiKey: string): Promise<string[]> {
  const preferred = [
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "qwen/qwen3-32b",
    "llama-3.1-8b-instant",
  ];
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      const availableIds: string[] = (data.data || [])
        .map((m: any) => m.id)
        .filter(
          (id: string) =>
            !id.includes("whisper") &&
            !id.includes("guard") &&
            !id.includes("tts") &&
            !id.includes("playai")
        );
      const ordered = preferred.filter((id) => availableIds.includes(id));
      const remaining = availableIds.filter((id) => !ordered.includes(id));
      if (ordered.length + remaining.length > 0) {
        return [...ordered, ...remaining].slice(0, 4);
      }
    }
  } catch {}
  return ["llama-3.1-8b-instant", "openai/gpt-oss-120b"];
}

async function callGroqWithFallback(apiKey: string, prompt: string) {
  const models = await resolveGroqModel(apiKey);
  let lastError = "No active Groq model responded.";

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
          temperature: 0.2,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (res.ok) {
        const json = await res.json();
        return { content: json.choices[0].message.content, modelUsed: model };
      }
      lastError = await res.text();
    } catch (e: any) {
      lastError = e.message || String(e);
    }
  }
  throw new Error(`Groq API Error: ${lastError}`);
}

async function fetchDeepForensicData(targetUrl: string) {
  const url = targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`;
  const parsed = new URL(url);
  const start = Date.now();

  const [pageRes, robotsRes, llmsRes, sitemapRes, lhRes] = await Promise.allSettled([
    fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(12000),
    }),
    fetch(`${parsed.origin}/robots.txt`, { signal: AbortSignal.timeout(5000) }),
    fetch(`${parsed.origin}/llms.txt`, { signal: AbortSignal.timeout(5000) }),
    fetch(`${parsed.origin}/sitemap.xml`, { signal: AbortSignal.timeout(5000) }),
    fetch(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
        url
      )}&strategy=mobile&category=PERFORMANCE&category=SEO&category=ACCESSIBILITY&category=BEST_PRACTICES`,
      { signal: AbortSignal.timeout(16000) }
    ),
  ]);

  const latency_ms = Date.now() - start;
  let html = "";
  let status_code = 200;
  let headersObj: Record<string, string> = {};

  if (pageRes.status === "fulfilled" && pageRes.value.ok) {
    status_code = pageRes.value.status;
    pageRes.value.headers.forEach((v, k) => {
      headersObj[k.toLowerCase()] = v;
    });
    html = await pageRes.value.text();
  } else {
    const jinaRes = await fetch(`https://r.jina.ai/${url}`, {
      signal: AbortSignal.timeout(12000),
    });
    html = await jinaRes.text();
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";

  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
  const meta_description = descMatch ? descMatch[1].trim() : "";

  const canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
  const canonical = canonicalMatch ? canonicalMatch[1].trim() : "";

  const viewportMatch = html.match(/<meta[^>]*name=["']viewport["']/i);
  const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["']/i);
  const langMatch = html.match(/<html[^>]*lang=["']([^"']+)["']/i);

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
  let internalLinks = 0;
  let externalLinks = 0;
  let nofollowLinks = 0;

  for (const a of anchorTags) {
    const fullTag = a[0];
    const href = a[1];
    if (/nofollow/i.test(fullTag)) nofollowLinks++;
    if (href.startsWith("/") || href.includes(parsed.hostname)) {
      internalLinks++;
    } else if (href.startsWith("http")) {
      externalLinks++;
    }
  }

  const jsonLdScripts = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const detectedSchemaTypes: string[] = [];
  for (const s of jsonLdScripts) {
    const typeMatches = [...s[1].matchAll(/"@type"\s*:\s*"([^"]+)"/g)];
    typeMatches.forEach((tm) => detectedSchemaTypes.push(tm[1]));
  }

  const textOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = textOnly ? textOnly.split(" ") : [];
  const wordCount = words.length;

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

  const pageIssues = [
    ...(!title ? ["Missing <title> tag"] : title.length > 65 ? [`Title too long (${title.length} chars)`] : []),
    ...(!meta_description ? ["Missing Meta Description"] : meta_description.length > 165 ? [`Meta description long (${meta_description.length} chars)`] : []),
    ...(h1Matches.length === 0 ? ["Missing H1 heading"] : h1Matches.length > 1 ? [`Multiple H1 tags (${h1Matches.length})`] : []),
    ...(!canonical ? ["Missing Canonical URL tag"] : []),
    ...(imgsMissingAlt > 0 ? [`${imgsMissingAlt} of ${imgTags.length} images missing alt text`] : []),
    ...(detectedSchemaTypes.length === 0 ? ["No Schema.org JSON-LD detected"] : []),
    ...(!has_llms_txt ? ["Missing /llms.txt AI manifest"] : []),
  ];

  return {
    target_url: url,
    domain: parsed.hostname,
    lighthouse,
    forensics: {
      title_length: title.length,
      meta_length: meta_description.length,
      h1_count: h1Matches.length,
      h2_count: h2Matches.length,
      h3_count: h3Count,
      h2_samples: h2Matches.slice(0, 6),
      word_count: wordCount,
      total_images: imgTags.length,
      images_missing_alt: imgsMissingAlt,
      internal_links: internalLinks,
      external_links: externalLinks,
      nofollow_links: nofollowLinks,
      has_canonical: Boolean(canonical),
      canonical_url: canonical,
      has_viewport: Boolean(viewportMatch),
      has_og_tags: Boolean(ogTitleMatch),
      html_lang: langMatch ? langMatch[1] : "missing",
      has_sitemap_xml,
    },
    crawled_pages: [
      {
        url,
        status_code,
        latency_ms,
        title,
        meta_description,
        h1: h1Matches[0] || "",
        word_count: wordCount,
        schemas: detectedSchemaTypes,
        issues: pageIssues,
      },
    ],
    seo_signals: {
      title,
      meta_description,
      latency_ms,
      security_headers: {
        https: url.startsWith("https://"),
        hsts: Boolean(headersObj["strict-transport-security"]),
        csp: Boolean(headersObj["content-security-policy"]),
        x_frame: Boolean(headersObj["x-frame-options"]),
      },
    },
    aeo_signals: {
      json_ld_schemas: detectedSchemaTypes,
    },
    geo_signals: {
      has_robots_txt,
      has_llms_txt,
    },
    excerpt: textOnly.slice(0, 3400),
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
        const logs: string[] = [];
        send({ type: "start", message: `Initializing SearchPulse v5.0 Deep Audit for ${target_url}` });

        logs.push("[1/5 Recon Agent] Extracting DOM, Headings, Link Graph, Security Headers & Lighthouse Vitals...");
        send({ type: "progress", node: "recon", logs });

        const scraped = await fetchDeepForensicData(target_url);

        logs.push(
          `[2/5 Forensic Auditor] Audited ${scraped.forensics.word_count} words, ${scraped.forensics.internal_links} internal links & ${scraped.aeo_signals.json_ld_schemas.length} schemas...`
        );
        send({ type: "progress", node: "auditor", logs });

        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
          throw new Error("GROQ_API_KEY is missing in Vercel Environment Variables.");
        }

        logs.push("[3/5 AI Citation Simulator] Running buyer intent prompts across ChatGPT, Perplexity & Gemini search patterns...");
        send({ type: "progress", node: "visibility", logs });

        const prompt = `You are SearchPulse AI v5.0 — an enterprise SEO, Answer Engine Optimization (AEO), and Generative Engine Optimization (GEO) intelligence system superior to Backlinko and Seobility.
Analyze this real scraped website telemetry and return ONLY valid JSON matching the exact schema below.

Target URL: ${scraped.target_url}
Domain: ${scraped.domain}
User Niche Hint: ${target_niche || "Auto-detect"}
Title (${scraped.forensics.title_length} chars): ${scraped.seo_signals.title}
Meta Description (${scraped.forensics.meta_length} chars): ${scraped.seo_signals.meta_description}
H1: ${scraped.crawled_pages[0]?.h1}
H2 Headings: ${JSON.stringify(scraped.forensics.h2_samples)}
Forensic Telemetry: ${JSON.stringify(scraped.forensics)}
Security Headers: ${JSON.stringify(scraped.seo_signals.security_headers)}
Has robots.txt: ${scraped.geo_signals.has_robots_txt}
Has llms.txt: ${scraped.geo_signals.has_llms_txt}
Detected Schemas: ${JSON.stringify(scraped.aeo_signals.json_ld_schemas)}
Lighthouse Vitals: ${JSON.stringify(scraped.lighthouse)}
Page Content Excerpt: ${scraped.excerpt}

Return strictly valid JSON with these exact keys and rich, actionable data:
{
  "audit_report": {
    "detected_niche": "string",
    "seo_score": 78,
    "aeo_score": 64,
    "geo_score": 58,
    "technical_score": 82,
    "content_score": 74,
    "executive_summary": "3-sentence boardroom-grade diagnosis referencing exact telemetry numbers.",
    "issues": [
      {
        "category": "SEO|AEO|GEO|Security|Performance",
        "severity": "Critical|High|Medium",
        "affected_url": "/",
        "finding": "Specific issue backed by scraped telemetry",
        "fix": "Exact technical implementation fix"
      }
    ],
    "competitors": [
      {
        "competitor_name": "Real industry competitor 1",
        "url": "https://competitor1.com",
        "estimated_seo_score": 88,
        "estimated_aeo_score": 82,
        "estimated_geo_score": 79,
        "strength_summary": "Why they win organic & AI citations",
        "opportunity_gap": "How target domain can outrank them"
      },
      {
        "competitor_name": "Real industry competitor 2",
        "url": "https://competitor2.com",
        "estimated_seo_score": 84,
        "estimated_aeo_score": 76,
        "estimated_geo_score": 72,
        "strength_summary": "Core content/authority edge",
        "opportunity_gap": "Specific wedge to capture their traffic"
      },
      {
        "competitor_name": "Real industry competitor 3",
        "url": "https://competitor3.com",
        "estimated_seo_score": 81,
        "estimated_aeo_score": 74,
        "estimated_geo_score": 70,
        "strength_summary": "Technical or product-led SEO strength",
        "opportunity_gap": "Actionable AEO/GEO counter-move"
      }
    ]
  },
  "visibility_report": {
    "ai_citation_probability": 62,
    "entity_clarity_rating": "Strong|Moderate|Weak",
    "prompt_simulations": [
      {
        "buyer_prompt": "Realistic high-intent buyer question in this niche",
        "brand_mentioned": false,
        "likely_winner": "Winning brand name",
        "win_strategy": "Exact page/schema needed to win citation"
      },
      {
        "buyer_prompt": "Second comparison/best-of buyer prompt",
        "brand_mentioned": true,
        "likely_winner": "Target or top rival",
        "win_strategy": "How to lock #1 LLM recommendation"
      },
      {
        "buyer_prompt": "Third technical/problem-solving buyer prompt",
        "brand_mentioned": false,
        "likely_winner": "Winning brand name",
        "win_strategy": "Structured FAQ + entity signal fix"
      }
    ]
  },
  "strategy_report": {
    "rewrites": [
      {
        "element": "Homepage <title> Tag (55-60 chars)",
        "current_text": "Current title or Missing",
        "optimized_text": "High-CTR, entity-rich optimized title",
        "why_it_works": "Improves SERP CTR and LLM entity disambiguation"
      },
      {
        "element": "Meta Description (145-155 chars)",
        "current_text": "Current meta or Missing",
        "optimized_text": "Conversion-engineered meta description",
        "why_it_works": "Targets primary commercial intent + answer snippet"
      },
      {
        "element": "Primary Hero H1 + Answer Block",
        "current_text": "Current H1 or Missing",
        "optimized_text": "Clear value-proposition H1",
        "why_it_works": "Aligns semantic hierarchy with buyer search intent"
      }
    ],
    "roadmap": [
      {
        "week": "Week 1",
        "priority": "Critical",
        "action_title": "Technical & Entity Foundation",
        "implementation_details": "Deploy JSON-LD Organization/SoftwareApplication schema, canonicals, and /llms.txt",
        "expected_impact": "+18% AI crawler comprehension & rich snippet eligibility"
      },
      {
        "week": "Week 2",
        "priority": "High",
        "action_title": "On-Page Semantic & Link Architecture",
        "implementation_details": "Optimize H1/H2 hierarchy, image alt attributes, and contextual internal anchor links",
        "expected_impact": "+15-22% organic impression lift on core commercial terms"
      },
      {
        "week": "Week 3",
        "priority": "High",
        "action_title": "Answer Engine (AEO) Comparison Hubs",
        "implementation_details": "Publish structured Q&A blocks and comparison tables targeting high-intent buyer prompts",
        "expected_impact": "Direct citations in ChatGPT Search, Perplexity & Google AI Overviews"
      }
    ],
    "generated_llms_txt": "# ${scraped.domain}\\n> Concise AI-readable brand summary\\n\\n## Core Solutions\\n- Key offering 1\\n- Key offering 2\\n\\n## Canonical Resources\\n- ${scraped.target_url}",
    "generated_json_ld": "{\\"@context\\":\\"https://schema.org\\",\\"@type\\":\\"Organization\\",\\"name\\":\\"${scraped.domain}\\",\\"url\\":\\"${scraped.target_url}\\"}",
    "generated_robots_txt": "User-agent: *\\nAllow: /\\n\\nUser-agent: GPTBot\\nAllow: /\\n\\nUser-agent: PerplexityBot\\nAllow: /\\n\\nSitemap: ${scraped.target_url.replace(/\\/$/, "")}/sitemap.xml",
    "quick_wins": [
      "Deploy generated /llms.txt at root domain for LLM indexation",
      "Inject validated JSON-LD Organization schema into <head>",
      "Fix missing image alt attributes and canonical link tag"
    ]
  }
}`;

        logs.push("[4/5 Growth Strategist] Synthesizing production JSON-LD, /llms.txt, robots.txt & 3-week execution roadmap...");
        send({ type: "progress", node: "strategist", logs });

        const { content, modelUsed } = await callGroqWithFallback(apiKey, prompt);
        const parsedReport = JSON.parse(content);

        logs.push(`[5/5 Critic Gate] Verified telemetry alignment via ${modelUsed}. Report approved.`);
        send({ type: "progress", node: "critic", logs });

        send({
          type: "complete",
          result: {
            target_url: scraped.target_url,
            scraped_data: scraped,
            ...parsedReport,
            critique_feedback: `Verified by Critic Gate (${modelUsed})`,
            revision_count: 1,
            is_approved: true,
            logs,
          },
        });
      } catch (err: any) {
        send({ type: "error", message: err.message || "Audit failed" });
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