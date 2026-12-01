import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GROQ_API_KEY missing" }, { status: 500 });
    }

    const { question, auditContext } = await req.json();

    const modelsRes = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const modelsJson = modelsRes.ok ? await modelsRes.json() : { data: [] };
    const available: string[] = (modelsJson.data || []).map((m: any) => m.id);
    const preferred = [
      "openai/gpt-oss-120b",
      "meta-llama/llama-4-scout-17b-16e-instruct",
      "qwen/qwen3-32b",
      "llama-3.1-8b-instant",
    ];
    const model = preferred.find((p) => available.includes(p)) || "llama-3.1-8b-instant";

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        messages: [
          {
            role: "system",
            content:
              "You are SearchPulse Ultra Co-Pilot, an elite principal SEO/AEO/GEO engineer and web bug fixer. Answer concisely with exact code snippets, metrics, and actionable steps grounded in the provided audit context.",
          },
          {
            role: "user",
            content: `Audit Context:\n${JSON.stringify(auditContext).slice(0, 7000)}\n\nUser Question: ${question}`,
          },
        ],
      }),
    });

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content || "Unable to generate response.";
    return NextResponse.json({ reply, model });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Co-pilot error" }, { status: 500 });
  }
}