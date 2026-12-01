export interface ScoreCheckItem {
  pillar: "SEO" | "AEO" | "GEO" | "Technical" | "Content" | "EEAT";
  rule: string;
  passed: boolean;
  pointsEarned: number;
  maxPoints: number;
  evidence: string;
}

export interface DeterministicScores {
  seo_score: number;
  aeo_score: number;
  geo_score: number;
  technical_score: number;
  content_score: number;
  eeat_score: number;
  overall_score: number;
  checks: ScoreCheckItem[];
}

export interface RobotsBotPolicy {
  gptbot: "Allowed" | "Blocked" | "Unspecified";
  claudebot: "Allowed" | "Blocked" | "Unspecified";
  perplexitybot: "Allowed" | "Blocked" | "Unspecified";
  google_extended: "Allowed" | "Blocked" | "Unspecified";
  sitemap_declared: boolean;
}

export function parseRobotsDirectives(robotsText: string): RobotsBotPolicy {
  if (!robotsText || robotsText.toLowerCase().includes("<html")) {
    return {
      gptbot: "Unspecified",
      claudebot: "Unspecified",
      perplexitybot: "Unspecified",
      google_extended: "Unspecified",
      sitemap_declared: false,
    };
  }

  const lines = robotsText
    .split(/\r?\n/)
    .map((l) => l.split("#")[0].trim())
    .filter(Boolean);

  const rulesByAgent: Record<string, { allowAll: boolean; disallowAll: boolean }> = {};
  let currentAgents: string[] = [];

  for (const line of lines) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();

    if (key === "user-agent") {
      const agent = val.toLowerCase();
      currentAgents = [agent];
      if (!rulesByAgent[agent]) {
        rulesByAgent[agent] = { allowAll: false, disallowAll: false };
      }
    } else if (key === "disallow" && currentAgents.length > 0) {
      for (const ag of currentAgents) {
        if (val === "/") rulesByAgent[ag].disallowAll = true;
      }
    } else if (key === "allow" && currentAgents.length > 0) {
      for (const ag of currentAgents) {
        if (val === "/") rulesByAgent[ag].allowAll = true;
      }
    }
  }

  const resolveBot = (botName: string): "Allowed" | "Blocked" | "Unspecified" => {
    const specific = rulesByAgent[botName];
    if (specific) {
      if (specific.disallowAll && !specific.allowAll) return "Blocked";
      if (specific.allowAll) return "Allowed";
    }
    const wildcard = rulesByAgent["*"];
    if (wildcard) {
      if (wildcard.disallowAll && !wildcard.allowAll) return "Blocked";
    }
    return specific ? "Allowed" : "Unspecified";
  };

  return {
    gptbot: resolveBot("gptbot"),
    claudebot: resolveBot("claudebot"),
    perplexitybot: resolveBot("perplexitybot"),
    google_extended: resolveBot("google-extended"),
    sitemap_declared: /^sitemap:/im.test(robotsText),
  };
}

export function computeDeterministicScores(scraped: any): DeterministicScores {
  const checks: ScoreCheckItem[] = [];
  const f = scraped?.forensics || {};
  const seoSig = scraped?.seo_signals || {};
  const aeoSig = scraped?.aeo_signals || {};
  const geoSig = scraped?.geo_signals || {};
  const sec = seoSig?.security_headers || {};
  const eeat = f?.eeat || {};
  const lh = scraped?.lighthouse || {};
  const brokenLinks: Array<{ url: string; status: number }> = scraped?.broken_links || [];

  const add = (
    pillar: ScoreCheckItem["pillar"],
    rule: string,
    passed: boolean,
    maxPoints: number,
    evidence: string,
    partialPoints?: number
  ) => {
    const pointsEarned = passed ? maxPoints : partialPoints ?? 0;
    checks.push({ pillar, rule, passed, pointsEarned, maxPoints, evidence });
  };

  // 1. SEO AUTHORITY (100 pts)
  const titleLen = (seoSig.title || "").length;
  add(
    "SEO",
    "Optimal <title> Tag Length (20–65 chars)",
    titleLen >= 20 && titleLen <= 65,
    20,
    titleLen === 0 ? "Missing <title> tag" : `${titleLen} chars: "${(seoSig.title || "").slice(0, 55)}"`,
    titleLen > 0 ? 10 : 0
  );

  const metaLen = (seoSig.meta_description || "").length;
  add(
    "SEO",
    "Meta Description Coverage (70–165 chars)",
    metaLen >= 70 && metaLen <= 165,
    20,
    metaLen === 0 ? "Missing meta description" : `${metaLen} chars detected`,
    metaLen > 0 ? 10 : 0
  );

  add(
    "SEO",
    "Single Primary H1 Heading",
    f.h1_count === 1,
    15,
    `Detected ${f.h1_count ?? 0} H1 tag(s)`,
    (f.h1_count ?? 0) > 1 ? 8 : 0
  );

  add(
    "SEO",
    "Canonical URL Tag Present",
    Boolean(f.has_canonical),
    15,
    f.has_canonical ? `Canonical: ${f.canonical_url}` : "Missing <link rel='canonical'>"
  );

  add(
    "SEO",
    "XML Sitemap & Internal Link Graph",
    Boolean(f.has_sitemap_xml) && (f.internal_links ?? 0) >= 3,
    15,
    `sitemap.xml: ${f.has_sitemap_xml ? "Found" : "Missing"}, internal links: ${f.internal_links ?? 0}`,
    Boolean(f.has_sitemap_xml) || (f.internal_links ?? 0) >= 3 ? 8 : 0
  );

  const altRatioOk = (f.total_images ?? 0) === 0 || (f.images_missing_alt ?? 0) === 0;
  add(
    "SEO",
    "Image Alt Text Accessibility",
    altRatioOk,
    15,
    `${f.images_missing_alt ?? 0} of ${f.total_images ?? 0} images missing alt text`,
    (f.images_missing_alt ?? 0) <= 2 ? 8 : 0
  );

  // 2. AEO ANSWER ENGINE OPTIMIZATION (100 pts)
  const schemas: string[] = aeoSig.json_ld_schemas || [];
  add(
    "AEO",
    "Valid Schema.org JSON-LD Structured Data",
    (aeoSig.valid_json_ld_count ?? 0) >= 1,
    35,
    schemas.length > 0 ? `Detected types: ${schemas.join(", ")}` : "No valid JSON-LD block found"
  );

  add(
    "AEO",
    "Question-Led Headings for Direct Answers",
    (f.question_headings ?? 0) >= 2,
    25,
    `${f.question_headings ?? 0} question-phrased H1/H2 headings found`,
    (f.question_headings ?? 0) === 1 ? 14 : 0
  );

  add(
    "AEO",
    "Structured Subheading Hierarchy (H2/H3)",
    (f.h2_count ?? 0) >= 2,
    20,
    `${f.h2_count ?? 0} H2 and ${f.h3_count ?? 0} H3 sections`,
    (f.h2_count ?? 0) === 1 ? 10 : 0
  );

  const hasFaqOrHowTo = schemas.some((s) => /faq|howto|article|software|organization/i.test(s));
  add(
    "AEO",
    "Entity / FAQ / Organization Schema Specificity",
    hasFaqOrHowTo,
    20,
    hasFaqOrHowTo ? "Rich entity schema present" : "Add Organization, SoftwareApplication, or FAQPage schema"
  );

  // 3. GEO GENERATIVE ENGINE OPTIMIZATION (100 pts)
  add(
    "GEO",
    "Machine-Readable /llms.txt Manifest",
    Boolean(geoSig.has_llms_txt),
    40,
    geoSig.has_llms_txt ? "/llms.txt verified reachable" : "/llms.txt not found (404)"
  );

  add(
    "GEO",
    "Crawlable robots.txt Present",
    Boolean(geoSig.has_robots_txt),
    20,
    geoSig.has_robots_txt ? "/robots.txt reachable" : "/robots.txt missing"
  );

  const botPolicy: RobotsBotPolicy | undefined = geoSig.bot_policy;
  const botsBlocked =
    botPolicy &&
    [botPolicy.gptbot, botPolicy.claudebot, botPolicy.perplexitybot].some((v) => v === "Blocked");
  add(
    "GEO",
    "AI Search Crawlers Unblocked (GPTBot, ClaudeBot, PerplexityBot)",
    !botsBlocked,
    25,
    botsBlocked
      ? "One or more AI search crawlers are Disallowed in robots.txt"
      : "AI search crawlers permitted"
  );

  add(
    "GEO",
    "HTML Language & Entity Context Declared",
    Boolean(eeat.html_lang && eeat.html_lang !== "missing"),
    15,
    `html lang="${eeat.html_lang || "missing"}"`
  );

  // 4. TECHNICAL & BUG HEALTH (100 pts)
  add(
    "Technical",
    "Mobile Viewport Meta Configured",
    Boolean(eeat.has_viewport),
    20,
    eeat.has_viewport ? "Responsive viewport meta present" : "Missing viewport meta tag"
  );

  add(
    "Technical",
    "Zero HTTPS Mixed-Content Assets",
    (f.mixed_content_count ?? 0) === 0,
    20,
    `${f.mixed_content_count ?? 0} insecure http:// asset references`
  );

  add(
    "Technical",
    "Zero Broken Internal Links (HTTP 4xx/5xx)",
    brokenLinks.length === 0,
    20,
    brokenLinks.length === 0
      ? "All probed internal links returned healthy HTTP status"
      : `${brokenLinks.length} broken link(s): ${brokenLinks.map((b) => `${b.url} (${b.status})`).join(", ")}`
  );

  add(
    "Technical",
    "Low Render-Blocking Scripts & CLS Hygiene",
    (f.blocking_scripts ?? 0) <= 2 && (f.images_missing_dimensions ?? 0) <= 2,
    20,
    `${f.blocking_scripts ?? 0} blocking scripts, ${f.images_missing_dimensions ?? 0} unsized images`,
    10
  );

  const latencyMs = seoSig.latency_ms ?? 1000;
  const perfScore = lh.available ? lh.performance : latencyMs < 1200 ? 85 : latencyMs < 2500 ? 68 : 45;
  add(
    "Technical",
    "Response Latency & Core Web Vitals",
    perfScore >= 75,
    20,
    lh.available
      ? `Lighthouse Performance: ${lh.performance}/100 (LCP: ${lh.lcp}, CLS: ${lh.cls})`
      : `TTFB / Fetch Latency: ${latencyMs} ms`,
    perfScore >= 50 ? 12 : 5
  );

  // 5. CONTENT DEPTH (100 pts)
  const wc = f.word_count ?? 0;
  add(
    "Content",
    "Substantive Indexable Copy (>= 350 words)",
    wc >= 350,
    45,
    `${wc} extracted body words`,
    wc >= 150 ? 25 : 10
  );

  add(
    "Content",
    "Multi-Section Topic Coverage (>= 3 H2s)",
    (f.h2_count ?? 0) >= 3,
    30,
    `${f.h2_count ?? 0} H2 subheadings detected`,
    (f.h2_count ?? 0) >= 1 ? 15 : 0
  );

  add(
    "Content",
    "Clean Anchor Text & Navigation",
    (f.dead_hash_links ?? 0) === 0 && (f.empty_anchor_text ?? 0) === 0,
    25,
    `${f.dead_hash_links ?? 0} placeholder '#' links, ${f.empty_anchor_text ?? 0} empty anchors`,
    12
  );

  // 6. EEAT TRUST SIGNALS (100 pts)
  add(
    "EEAT",
    "HTTPS & Transport Security (HSTS / CSP)",
    Boolean(sec.https) && (Boolean(sec.hsts) || Boolean(sec.csp)),
    35,
    `HTTPS: ${sec.https ? "Yes" : "No"}, HSTS: ${sec.hsts ? "Yes" : "No"}, CSP: ${sec.csp ? "Yes" : "No"}`,
    sec.https ? 20 : 0
  );

  add(
    "EEAT",
    "About / Brand Identity Link Discoverable",
    Boolean(eeat.has_about),
    25,
    eeat.has_about ? "About link found in navigation/footer" : "No clear /about link detected"
  );

  add(
    "EEAT",
    "Contact / Accountability Channel Discoverable",
    Boolean(eeat.has_contact),
    20,
    eeat.has_contact ? "Contact link found" : "No clear /contact link detected"
  );

  add(
    "EEAT",
    "Privacy Policy & Social Metadata (OG/Twitter)",
    Boolean(eeat.has_privacy) && Boolean(eeat.has_og_tags),
    20,
    `Privacy link: ${eeat.has_privacy ? "Yes" : "No"}, OpenGraph: ${eeat.has_og_tags ? "Yes" : "No"}`,
    Boolean(eeat.has_privacy) || Boolean(eeat.has_og_tags) ? 10 : 0
  );

  const sumPillar = (p: ScoreCheckItem["pillar"]) =>
    Math.min(
      100,
      checks.filter((c) => c.pillar === p).reduce((acc, c) => acc + c.pointsEarned, 0)
    );

  const seo_score = sumPillar("SEO");
  const aeo_score = sumPillar("AEO");
  const geo_score = sumPillar("GEO");
  const technical_score = sumPillar("Technical");
  const content_score = sumPillar("Content");
  const eeat_score = sumPillar("EEAT");
  const overall_score = Math.round(
    (seo_score + aeo_score + geo_score + technical_score + content_score + eeat_score) / 6
  );

  return {
    seo_score,
    aeo_score,
    geo_score,
    technical_score,
    content_score,
    eeat_score,
    overall_score,
    checks,
  };
}