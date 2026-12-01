import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIdentifier } from "../../../../lib/security/rate-limit";
import { getCurrentSession } from "../../../../lib/auth/session";

export interface ProviderProbeResult {
  provider: string;
  model: string;
  mode: "Live Provider API" | "Groq Baseline Probe";
  prompt: string;
  mentioned: boolean;
  citationUrlFound: boolean;
  snippet: string;
  latencyMs: number;
}

function evaluateMention(text: string, brand: string, domain: string) {
  const low = text.toLowerCase();
  const cleanDomain = domain.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0].toLowerCase();
  const cleanBrand = brand.trim().toLowerCase();
  const mentioned =
    (cleanBrand.length >= 2 && low.includes(cleanBrand)) ||
    (cleanDomain.length >= 3 && low.includes(cleanDomain));
  const citationUrlFound = cleanDomain.length >= 3 && low.includes(cleanDomain);
  return { mentioned, citationUrlFound };
}

async function queryOpenAI(prompt: string): Promise<{ text: string; model: string } | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const model = "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 320,
      messages: [
        { role: "system", content: "Answer concisely as a helpful AI search assistant recommending real tools, vendors, or resources with URLs when relevant." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return null;
  const json = await res.json();
  return { text: json.choices?.[0]?.message?.content || "", model };
}

async function queryPerplexity(prompt: string): Promise<{ text: string; model: string } | null> {
  const key = process.env.PERPLEXITY_API_KEY;
  if (!key) return null;
  const model = "sonar";
  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(14000),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const citations: string[] = json.citations || [];
  const baseText = json.choices?.[0]?.message?.content || "";
  const combined = citations.length > 0 ? `${baseText}\nSources: ${citations.join(", ")}` : baseText;
  return { text: combined, model };
}

async function queryGemini(prompt: string): Promise<{ text: string; model: string } | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = "gemini-2.5-flash";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res.ok) return null;
  const json = await res.json();
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return { text, model };
}

async function queryGroqFallback(prompt: string): Promise<{ text: string; model: string } | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const model = "llama-3.1-8b-instant";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 300,
      messages: [
        { role: "system", content: "Answer concisely as an AI answer engine recommending reputable solutions and domains." },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return null;
  const json = await res.json();
  return { text: json.choices?.[0]?.message?.content || "", model };
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  const rl = checkRateLimit(`vis:${getClientIdentifier(req, session?.userId)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Retry in ${rl.resetInSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const brand = String(body?.brand || "").trim();
    const domain = String(body?.domain || "").trim();
    const prompts: string[] = Array.isArray(body?.prompts)
      ? body.prompts.map((p: any) => String(p).trim()).filter(Boolean).slice(0, 3)
      : [];

    if (!domain || prompts.length === 0) {
      return NextResponse.json(
        { error: "Provide domain and at least one buyer prompt." },
        { status: 400 }
      );
    }

    const results: ProviderProbeResult[] = [];

    for (const prompt of prompts) {
      const tasks: Array<{
        provider: string;
        mode: ProviderProbeResult["mode"];
        fn: () => Promise<{ text: string; model: string } | null>;
      }> = [
        { provider: "OpenAI", mode: "Live Provider API", fn: () => queryOpenAI(prompt) },
        { provider: "Perplexity", mode: "Live Provider API", fn: () => queryPerplexity(prompt) },
        { provider: "Google Gemini", mode: "Live Provider API", fn: () => queryGemini(prompt) },
        { provider: "Groq Llama", mode: "Groq Baseline Probe", fn: () => queryGroqFallback(prompt) },
      ];

      const settled = await Promise.all(
        tasks.map(async (t) => {
          const t0 = Date.now();
          try {
            const out = await t.fn();
            if (!out || !out.text) return null;
            const { mentioned, citationUrlFound } = evaluateMention(out.text, brand || domain, domain);
            return {
              provider: t.provider,
              model: out.model,
              mode: t.mode,
              prompt,
              mentioned,
              citationUrlFound,
              snippet: out.text.replace(/\s+/g, " ").trim().slice(0, 240),
              latencyMs: Date.now() - t0,
            } satisfies ProviderProbeResult;
          } catch {
            return null;
          }
        })
      );

      for (const item of settled) {
        if (item) results.push(item);
      }
    }

    const totalProbes = results.length;
    const mentionCount = results.filter((r) => r.mentioned).length;
    const observedMentionRate = totalProbes > 0 ? Math.round((mentionCount / totalProbes) * 100) : 0;

    return NextResponse.json({
      domain,
      brand: brand || domain,
      totalProbes,
      mentionCount,
      observedMentionRate,
      configuredProviders: {
        openai: Boolean(process.env.OPENAI_API_KEY),
        perplexity: Boolean(process.env.PERPLEXITY_API_KEY),
        gemini: Boolean(process.env.GEMINI_API_KEY),
        groq: Boolean(process.env.GROQ_API_KEY),
      },
      results,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Visibility probe failed." },
      { status: 500 }
    );
  }
}