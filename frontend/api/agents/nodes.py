import asyncio
import json
from typing import TypedDict, Optional
from schemas import (
    ForensicAuditScores,
    AIVisibilityReport,
    StrategyPlanPart,
    TechnicalCodePart,
    StrategyDeliverables,
    CritiqueVerdict,
)
from llm_factory import get_llm
from tools.scraper_tool import forensic_site_audit
from tools.search_tool import competitor_and_geo_recon


class AgentState(TypedDict):
    target_url: str
    target_niche: str
    scraped_data: dict
    search_data: dict
    audit_report: Optional[dict]
    visibility_report: Optional[dict]
    strategy_report: Optional[dict]
    critique_feedback: str
    revision_count: int
    is_approved: bool
    logs: list[str]


async def recon_node(state: AgentState) -> dict:
    """Agent 1: Multi-page forensic crawler + live SERP competitor discovery."""
    url = state["target_url"]
    niche = state.get("target_niche", "").strip()

    scraped = await forensic_site_audit(url)
    inferred_niche = niche or scraped["seo_signals"].get("title") or scraped["domain"]
    search_results = await competitor_and_geo_recon(scraped["domain"], inferred_niche)

    crawled_count = len(scraped.get("crawled_pages", []))
    broken_count = scraped["deterministic_metrics"].get("broken_links_count", 0)

    logs = state.get("logs", []) + [
        f"[Recon Agent] Crawled {crawled_count} URLs on {scraped['domain']} (Latency: {scraped['seo_signals']['latency_ms']}ms, Broken: {broken_count}).",
        f"[Recon Agent] Found {len(scraped['aeo_signals']['json_ld_schemas'])} schemas, llms.txt={scraped['geo_signals']['has_llms_txt']}, & {len(search_results['competitor_serp_results'])} SERP competitors."
    ]
    return {
        "scraped_data": scraped,
        "search_data": search_results,
        "logs": logs,
    }


async def auditor_node(state: AgentState) -> dict:
    """Agent 2: Calibrated SEO, AEO, and GEO Auditor + Competitor Benchmark Scoring."""
    llm = get_llm(temperature=0.1).with_structured_output(ForensicAuditScores, method="json_mode")
    metrics = state["scraped_data"]["deterministic_metrics"]

    prompt = f"""You are a Principal SEO + AEO + GEO Architect. Analyze the crawl & SERP data and return ONLY valid JSON with exact keys:
- detected_niche (string)
- seo_score (int 0-100 — calibrate closely around baseline {metrics['baseline_seo']})
- aeo_score (int 0-100 — calibrate closely around baseline {metrics['baseline_aeo']})
- geo_score (int 0-100 — calibrate closely around baseline {metrics['baseline_geo']})
- executive_summary (string, 2-3 sharp sentences)
- issues (list of 5 top issues with keys: category, severity, affected_url, finding, fix — 1 crisp sentence each citing exact URLs/numbers)
- competitors (list of top 3 competitors with keys: competitor_name, url, estimated_seo_score, estimated_aeo_score, estimated_geo_score, strength_summary, opportunity_gap)

CRAWLED PAGES:
{json.dumps(state['scraped_data'].get('crawled_pages', []))}

SIGNALS:
{json.dumps({k: v for k, v in state['scraped_data'].items() if k not in ('crawled_pages', 'content_excerpt')})}

SERP DATA:
{json.dumps(state['search_data'])}
"""
    result: ForensicAuditScores = await llm.ainvoke(prompt)
    logs = state.get("logs", []) + [
        f"[Audit Agent] Forensic Scoring — SEO: {result.seo_score}/100 | AEO: {result.aeo_score}/100 | GEO: {result.geo_score}/100."
    ]
    return {
        "audit_report": result.model_dump(),
        "logs": logs,
    }


async def visibility_node(state: AgentState) -> dict:
    """Agent 3 (New in v3.0): Simulates real high-intent buyer prompts across ChatGPT/Perplexity/Gemini."""
    await asyncio.sleep(1.2)
    llm = get_llm(temperature=0.2).with_structured_output(AIVisibilityReport, method="json_mode")
    domain = state["scraped_data"].get("domain")
    niche = state["audit_report"].get("detected_niche", "")
    mentions = state["search_data"].get("external_mentions_count", 0)
    has_llms = state["scraped_data"]["geo_signals"].get("has_llms_txt", False)

    prompt = f"""You are an AI Search Citation Analyst (similar to Profound/Otterly.ai).
Evaluate how likely ChatGPT, Perplexity, and Google AI Overviews are to recommend {domain} for high-intent buyer prompts in niche "{niche}".
Return ONLY valid JSON with exact keys:
- ai_citation_probability (int 0-100; factor in external_mentions={mentions}, has_llms_txt={has_llms}, GEO score={state['audit_report'].get('geo_score')})
- entity_clarity_rating (string: "Strong", "Moderate", or "Weak")
- prompt_simulations (list of 4 realistic buyer prompts, each with keys: buyer_prompt, brand_mentioned (bool), likely_winner, win_strategy — max 15 words per field)

COMPETITORS:
{json.dumps(state['audit_report'].get('competitors', []))}
"""
    vis_res: AIVisibilityReport = await llm.ainvoke(prompt)
    logs = state.get("logs", []) + [
        f"[AI Visibility Agent] Citation Probability: {vis_res.ai_citation_probability}% | Entity Clarity: {vis_res.entity_clarity_rating} across {len(vis_res.prompt_simulations)} buyer prompts."
    ]
    return {
        "visibility_report": vis_res.model_dump(),
        "logs": logs,
    }


async def strategist_node(state: AgentState) -> dict:
    """Agent 4: Chief Strategist generating Before->After rewrites, 30-day roadmap, llms.txt, robots.txt & JSON-LD."""
    await asyncio.sleep(1.2)
    revision = state.get("revision_count", 0)
    critique = state.get("critique_feedback", "")
    revision_note = f"Fix critique: {critique}" if revision > 0 and critique else ""
    seo = state["scraped_data"]["seo_signals"]

    llm_plan = get_llm(temperature=0.2).with_structured_output(StrategyPlanPart, method="json_mode")
    plan_prompt = f"""You are a Chief AI Growth Strategist. Return ONLY valid JSON with exact keys:
- rewrites (list of 4 copy upgrades for Title Tag, Meta Description, H1 Heading, and AEO FAQ Answer Block — keys: element, current_text, optimized_text, why_it_works — max 18 words per field)
- roadmap (list of 4 weekly items — keys: week, priority, action_title, implementation_details, expected_impact — max 14 words per field)

{revision_note}
Domain: {state['scraped_data'].get('domain')}
Current Title: {seo.get('title')}
Current Meta: {seo.get('meta_description')}
Current H1: {seo.get('h1_tags')}
Issues: {json.dumps(state['audit_report'].get('issues', [])[:4])}
"""
    plan_res: StrategyPlanPart = await llm_plan.ainvoke(plan_prompt)

    await asyncio.sleep(1.2)

    llm_code = get_llm(temperature=0.15).with_structured_output(TechnicalCodePart, method="json_mode")
    code_prompt = f"""You are a Technical AEO/GEO Engineer. Return ONLY valid JSON with exact keys:
- generated_llms_txt (string: clean 8-line /llms.txt markdown for {state['scraped_data'].get('domain')})
- generated_json_ld (string: compact single-line valid JSON-LD string fixing the main AEO gap)
- generated_robots_txt (string: AI-friendly robots.txt explicitly allowing GPTBot, ClaudeBot, PerplexityBot, Google-Extended + Sitemap)
- quick_wins (list of 3 short strings, max 12 words each)

Domain: {state['scraped_data'].get('domain')}
Niche: {state['audit_report'].get('detected_niche')}
Excerpt: {state['scraped_data'].get('content_excerpt', '')[:650]}
"""
    code_res: TechnicalCodePart = await llm_code.ainvoke(code_prompt)

    combined = StrategyDeliverables(
        rewrites=plan_res.rewrites,
        roadmap=plan_res.roadmap,
        generated_llms_txt=code_res.generated_llms_txt,
        generated_json_ld=code_res.generated_json_ld,
        generated_robots_txt=code_res.generated_robots_txt,
        quick_wins=code_res.quick_wins,
    )

    logs = state.get("logs", []) + [
        f"[Strategist Agent] Generated {len(combined.rewrites)} copy rewrites, 30-day roadmap, llms.txt, robots.txt & JSON-LD (Draft #{revision + 1})."
    ]
    return {
        "strategy_report": combined.model_dump(),
        "revision_count": revision + 1,
        "logs": logs,
    }


async def critic_node(state: AgentState) -> dict:
    """Agent 5: Self-Correction Quality Gatekeeper."""
    await asyncio.sleep(1.2)
    llm = get_llm(temperature=0.0).with_structured_output(CritiqueVerdict, method="json_mode")

    prompt = f"""You are a strict Enterprise Quality Gatekeeper. Return ONLY valid JSON with exact keys:
- is_approved (boolean: true if quality_score >= 8)
- quality_score (int 1-10)
- critique_feedback (string, 1 short sentence)

Verify rewrites reference real page elements, generated_llms_txt matches {state['scraped_data'].get('domain')}, and generated_json_ld is valid JSON-LD.

STRATEGY SUMMARY:
Rewrites count: {len(state['strategy_report'].get('rewrites', []))}
LLMS.TXT: {state['strategy_report'].get('generated_llms_txt', '')[:350]}
JSON-LD: {state['strategy_report'].get('generated_json_ld', '')[:350]}
"""
    verdict: CritiqueVerdict = await llm.ainvoke(prompt)
    logs = state.get("logs", []) + [
        f"[Critic Agent] Quality Score: {verdict.quality_score}/10 — Approved: {verdict.is_approved} ({verdict.critique_feedback})"
    ]
    return {
        "is_approved": verdict.is_approved,
        "critique_feedback": verdict.critique_feedback,
        "logs": logs,
    }