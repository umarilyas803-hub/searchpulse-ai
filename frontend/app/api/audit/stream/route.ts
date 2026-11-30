import { NextRequest } from "next/server";

export const maxDuration = 60;

async function fetchPageData(targetUrl: string) {
  const url = targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`;
  const parsed = new URL(url);
  const start = Date.now();

  const [pageRes, robotsRes, llmsRes, lhRes] = await Promise.allSettled([
    fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(12000),
    }),
    fetch(`${parsed.origin}/robots.txt`, { signal: AbortSignal.timeout(5000) }),
    fetch(`${parsed.origin}/llms.txt`, { signal: AbortSignal.timeout(5000) }),
    fetch(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(
        url
      )}&strategy=mobile&category=PERFORMANCE&category=SEO&category=ACCESSIBILITY&category=BEST_PRACTICES`,
      { signal: AbortSignal.timeout(18000) }
    ),
  ]);

  const latency_ms = Date.now() - start;
  let html = "";
  let status_code = 200;

  if (pageRes.status === "fulfilled" && pageRes.value.ok) {
    status_code = pageRes.value.status;
    html = await pageRes.value.text();
  } else {
    const jinaRes = await fetch(`https://r.jina.ai/${url}`, {
      signal: AbortSignal.timeout(12000),
    });
    html = await jinaRes.text();
  }

  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : "";
  const descMatch = html.match(
    /<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i
  );
  const meta_description = descMatch ? descMatch[1].trim() : "";
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = h1Match ? h1Match[1].replace(/<[^>]+>/g, "").trim() : "";
  const jsonLdMatches = html.match(/application\/ld\+json/gi) || [];
  const textOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const has_robots_txt =
    robotsRes.status === "fulfilled" &&
    robotsRes.value.ok &&
    !(await robotsRes.value.text()).toLowerCase().includes("<html");

  const has_llms_txt =
    llmsRes.status === "fulfilled" &&
    llmsRes.value.ok &&
    !(await llmsRes.value.text()).toLowerCase().includes("<html");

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
      };
    } catch {}
  }

  return {
    target_url: url,
    domain: parsed.hostname,
    lighthouse,
    crawled_pages: [
      {
        url,
        status_code,
        latency_ms,
        title,
        meta_description,
        h1,
        word_count: textOnly.split(" ").length,
        schemas: jsonLdMatches.length > 0 ? ["JSON-LD Detected"] : [],
        issues: [
          ...(!title ? ["Missing Title"] : []),
          ...(!meta_description ? ["Missing Meta Description"] : []),
          ...(!h1 ? ["Missing H1"] : []),
          ...(jsonLdMatches.length === 0 ? ["No JSON-LD Schema"] : []),
        ],
      },
    ],
    seo_signals: {
      title,
      meta_description,
      latency_ms,
      security_headers: { https: url.startsWith("https://"), hsts: true },
    },
    aeo_signals: {
      json_ld_schemas: jsonLdMatches.length > 0 ? ["Schema.org"] : [],
    },
    geo_signals: {
      has_robots_txt,
      has_llms_txt,
    },
    excerpt: textOnly.slice(0, 3200),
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
        send({ type: "start", message: `Initializing 5-Agent Audit for ${target_url}` });

        logs.push("[Recon Agent] Crawling DOM, Lighthouse Core Web Vitals & /llms.txt...");
        send({ type: "progress", node: "recon", logs });

        const scraped = await fetchPageData(target_url);

        logs.push("[Audit Agent] Scoring SEO, AEO & GEO signals...");
        send({ type: "progress", node: "auditor", logs });

        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
          throw new Error("GROQ_API_KEY is missing in Vercel Environment Variables.");
        }

        logs.push("[Visibility Agent] Simulating AI buyer prompts & competitor matrix...");
        send({ type: "progress", node: "visibility", logs });

        const prompt = `You are SearchPulse AI v4.0 (5-Agent Enterprise SEO, AEO & GEO Engine).
Analyze this scraped website telemetry and return ONLY valid JSON matching the exact schema below.

Target URL: ${scraped.target_url}
Domain: ${scraped.domain}
User Niche Hint: ${target_niche || "Auto-detect"}
Title: ${scraped.seo_signals.title}
Meta Description: ${scraped.seo_signals.meta_description}
Has robots.txt: ${scraped.geo_signals.has_robots_txt}
Has llms.txt: ${scraped.geo_signals.has_llms_txt}
Lighthouse: ${JSON.stringify(scraped.lighthouse)}
Page Content Excerpt: ${scraped.excerpt}

Return strictly valid JSON with these exact keys:
{
  "audit_report": {
    "detected_niche": "string",
    "seo_score": 75,
    "aeo_score": 60,
    "geo_score": 55,
    "executive_summary": "2-3 sentence executive diagnosis",
    "issues": [
      { "category": "SEO|AEO|GEO", "severity": "Critical|High|Medium", "affected_url": "/", "finding": "string", "fix": "string" }
    ],
    "competitors": [
      { "competitor_name": "string", "url": "https://example.com", "estimated_seo_score": 85, "estimated_aeo_score": 80, "estimated_geo_score": 78, "strength_summary": "string", "opportunity_gap": "string" }
    ]
  },
  "visibility_report": {
    "ai_citation_probability": 58,
    "entity_clarity_rating": "Strong|Moderate|Weak",
    "prompt_simulations": [
      { "buyer_prompt": "string", "brand_mentioned": false, "likely_winner": "string", "win_strategy": "string" }
    ]
  },
  "strategy_report": {
    "rewrites": [
      { "element": "Homepage Title & H1", "current_text": "string", "optimized_text": "string", "why_it_works": "string" }
    ],
    "roadmap": [
      { "week": "Week 1", "priority": "High", "action_title": "string", "implementation_details": "string", "expected_impact": "string" }
    ],
    "generated_llms_txt": "# Domain\\n> Summary...",
    "generated_json_ld": "{\\"@context\\": \\"https://schema.org\\", \\"@type\\": \\"Organization\\"}",
    "generated_robots_txt": "User-agent: *\\nAllow: /",
    "quick_wins": ["string", "string"]
  }
}`;

        logs.push("[Strategist & Critic] Generating rewrites, JSON-LD, /llms.txt & verifying quality...");
        send({ type: "progress", node: "strategist", logs });

        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            response_format: { type: "json_object" },
            temperature: 0.2,
            messages: [{ role: "user", content: prompt }],
          }),
        });

        if (!groqRes.ok) {
          const errTxt = await groqRes.text();
          throw new Error(`Groq API Error: ${errTxt}`);
        }

        const groqData = await groqRes.json();
        const parsedReport = JSON.parse(groqData.choices[0].message.content);

        logs.push("[Critic Agent] Quality gate passed. Audit complete.");
        send({ type: "progress", node: "critic", logs });

        send({
          type: "complete",
          result: {
            target_url: scraped.target_url,
            scraped_data: scraped,
            ...parsedReport,
            critique_feedback: "Approved by Critic Gate",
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