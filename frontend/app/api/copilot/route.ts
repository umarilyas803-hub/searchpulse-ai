import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIdentifier } from "../../../lib/security/rate-limit";
import { sanitizeText } from "../../../lib/security/validation";
import { getCurrentSession } from "../../../lib/auth/session";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  const rl = checkRateLimit(`copilot:${getClientIdentifier(req, session?.userId)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.resetInSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const question = sanitizeText(body?.question, 800);
    if (!question) {
      return NextResponse.json({ error: "Question is required." }, { status: 400 });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GROQ_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const boundedContext = JSON.stringify(body?.auditContext || {}).slice(0, 8000);

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.25,
        messages: [
          {
            role: "system",
            content:
              "You are SearchPulse Apex Co-Pilot, a principal SEO, AEO, GEO, and web engineering advisor. Ground your answers strictly in the provided audit telemetry. Never fabricate traffic or ranking guarantees.",
          },
          {
            role: "user",
            content: `Audit Telemetry:\n${boundedContext}\n\nUser Question: ${question}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(18000),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ error: `LLM provider error: ${errText}` }, { status: 502 });
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content || "No response generated.";
    return NextResponse.json({ reply });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Co-Pilot request failed." },
      { status: 500 }
    );
  }
}