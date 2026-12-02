import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = String(body?.question || "").trim();
    const ctx = body?.auditContext || {};

    if (!question) {
      return NextResponse.json(
        { error: "Please type a question for the Co-Pilot." },
        { status: 400 }
      );
    }

    const domain = ctx.domain || "target website";
    const scores = ctx.scores || {};
    const bugs = Array.isArray(ctx.bugs) ? ctx.bugs : [];

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      // Deterministic intelligent fallback when GROQ_API_KEY is not configured in env
      const bugSummary =
        bugs.length > 0
          ? bugs
              .slice(0, 3)
              .map(
                (b: any, i: number) =>
                  `${i + 1}. [${b.severity || "High"}] ${b.type}: ${b.fix}`
              )
              .join("\n")
          : "No critical DOM bugs were flagged—focus on Schema.org JSON-LD and /llms.txt.";

      return NextResponse.json({
        reply: `Co-Pilot Action Plan for ${domain} (SEO: ${scores.seo_score ?? "N/A"}, AEO: ${scores.aeo_score ?? "N/A"}, GEO: ${scores.geo_score ?? "N/A"}):\n\nPriority Fixes:\n${bugSummary}\n\nNote: Add GROQ_API_KEY in Vercel Environment Variables to unlock full custom LLM code generation.`,
      });
    }

    const systemPrompt = `You are SearchPulse Apex Co-Pilot, an elite Technical SEO, AEO, and GEO engineer.
Answer concisely, practically, and with copy-pasteable code or email templates based strictly on the provided live audit telemetry.
Domain: ${domain}
Scores: SEO=${scores.seo_score}, AEO=${scores.aeo_score}, GEO=${scores.geo_score}, Technical=${scores.technical_score}, EEAT=${scores.eeat_score}
Detected Bugs: ${JSON.stringify(bugs.slice(0, 8))}
Forensics: ${JSON.stringify(ctx.forensics || {})}`;

    const groqRes = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          temperature: 0.3,
          max_tokens: 900,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: question },
          ],
        }),
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return NextResponse.json(
        {
          reply: `Co-Pilot upstream model returned HTTP ${groqRes.status}. Quick summary for ${domain}: fix ${bugs.length} detected issues and deploy /llms.txt first. (${errText.slice(0, 120)})`,
        },
        { status: 200 }
      );
    }

    const data = await groqRes.json();
    const reply =
      data?.choices?.[0]?.message?.content?.trim() ||
      "No response generated. Please try rephrasing your question.";

    return NextResponse.json({ reply });
  } catch (err: any) {
    return NextResponse.json(
      { reply: `Co-Pilot encountered an error: ${err.message || "Request timeout"}` },
      { status: 200 }
    );
  }
}