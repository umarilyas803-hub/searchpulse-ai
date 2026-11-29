import json
from typing import Any
from pydantic import BaseModel, Field, field_validator


class AuditIssue(BaseModel):
    category: str = Field(description="SEO, AEO, GEO, or Technical")
    severity: str = Field(description="Critical, High, or Medium")
    affected_url: str = Field(default="/", description="Exact URL or path affected")
    finding: str = Field(description="Exact technical issue found")
    fix: str = Field(description="Concrete, page-specific instruction to fix it")


class CompetitorBenchmark(BaseModel):
    competitor_name: str
    url: str
    estimated_seo_score: int = Field(default=75, ge=0, le=100)
    estimated_aeo_score: int = Field(default=70, ge=0, le=100)
    estimated_geo_score: int = Field(default=68, ge=0, le=100)
    strength_summary: str
    opportunity_gap: str


class ForensicAuditScores(BaseModel):
    detected_niche: str = Field(description="Primary business niche identified from the site")
    seo_score: int = Field(ge=0, le=100)
    aeo_score: int = Field(ge=0, le=100)
    geo_score: int = Field(ge=0, le=100)
    executive_summary: str = Field(description="3-sentence executive diagnosis")
    issues: list[AuditIssue]
    competitors: list[CompetitorBenchmark]


class SimulatedPromptResult(BaseModel):
    buyer_prompt: str = Field(description="Realistic buyer search prompt asked to ChatGPT/Perplexity")
    brand_mentioned: bool = Field(description="Whether target brand would likely be cited based on current GEO/authority signals")
    likely_winner: str = Field(description="Competitor or directory currently winning this prompt")
    win_strategy: str = Field(description="Exact content/entity signal needed to capture this AI prompt")


class AIVisibilityReport(BaseModel):
    ai_citation_probability: int = Field(ge=0, le=100, description="Estimated likelihood of AI engines citing this brand")
    entity_clarity_rating: str = Field(description="Strong, Moderate, or Weak")
    prompt_simulations: list[SimulatedPromptResult] = Field(default_factory=list)


class ContentRewrite(BaseModel):
    element: str = Field(description="e.g. Title Tag, Meta Description, H1 Heading, or AEO FAQ Snippet")
    current_text: str = Field(description="Exact current text found on the site or 'Missing'")
    optimized_text: str = Field(description="High-converting SEO/AEO/GEO optimized replacement")
    why_it_works: str = Field(description="Concise 1-sentence explanation")


class RoadmapStep(BaseModel):
    week: str = Field(description="e.g. Week 1")
    priority: str = Field(description="P0, P1, or P2")
    action_title: str
    implementation_details: str
    expected_impact: str

    @field_validator("week", mode="before")
    @classmethod
    def coerce_week(cls, v: Any) -> str:
        return f"Week {v}" if isinstance(v, int) else str(v)


class StrategyPlanPart(BaseModel):
    rewrites: list[ContentRewrite] = Field(default_factory=list)
    roadmap: list[RoadmapStep] = Field(default_factory=list)


class TechnicalCodePart(BaseModel):
    generated_llms_txt: str = Field(default="")
    generated_json_ld: str = Field(default="")
    generated_robots_txt: str = Field(default="")
    quick_wins: list[str] = Field(default_factory=list)

    @field_validator("generated_json_ld", mode="before")
    @classmethod
    def coerce_json_ld(cls, v: Any) -> str:
        if isinstance(v, (dict, list)):
            return json.dumps(v, indent=2)
        return str(v)


class StrategyDeliverables(BaseModel):
    rewrites: list[ContentRewrite] = Field(default_factory=list)
    roadmap: list[RoadmapStep] = Field(default_factory=list)
    generated_llms_txt: str = Field(default="")
    generated_json_ld: str = Field(default="")
    generated_robots_txt: str = Field(default="")
    quick_wins: list[str] = Field(default_factory=list)


class CritiqueVerdict(BaseModel):
    is_approved: bool = Field(description="True only if quality_score >= 8")
    quality_score: int = Field(ge=1, le=10)
    critique_feedback: str = Field(description="Concise 1-sentence review")