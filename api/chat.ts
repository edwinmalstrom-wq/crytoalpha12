import OpenAI from "openai";
import type { VercelRequest, VercelResponse } from "@vercel/node";

type ChatTurn = { role: "user" | "assistant"; content: string };

function isChatTurn(x: unknown): x is ChatTurn {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    (o.role === "user" || o.role === "assistant") &&
    typeof o.content === "string" &&
    o.content.trim().length > 0
  );
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error:
        "Server missing OPENAI_API_KEY. Add it under Vercel → Project → Environment Variables.",
    });
  }

  let body: unknown = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body) as unknown;
    } catch {
      return res.status(400).json({ error: "Invalid JSON body" });
    }
  }

  if (!body || typeof body !== "object") {
    return res.status(400).json({ error: "Expected JSON object body" });
  }

  const rawMessages = (body as { messages?: unknown }).messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return res.status(400).json({ error: "messages must be a non-empty array" });
  }

  const messages: ChatTurn[] = rawMessages
    .filter(isChatTurn)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 12_000),
    }))
    .slice(-24);

  if (messages.length === 0) {
    return res.status(400).json({ error: "No valid user/assistant messages" });
  }

  const ctx = (body as { context?: unknown }).context;
  let contextLine =
    "No structured portfolio context was sent; the user may not have added holdings yet.";
  if (ctx && typeof ctx === "object" && ctx !== null) {
    const c = ctx as Record<string, unknown>;
    const n = Number(c.holdingCount);
    const holdingCount = Number.isFinite(n) ? n : 0;
    const portfolioValueLabel =
      typeof c.portfolioValueLabel === "string"
        ? c.portfolioValueLabel.slice(0, 80)
        : "unknown";
    const symbols = Array.isArray(c.symbols)
      ? c.symbols
          .filter((s): s is string => typeof s === "string")
          .slice(0, 24)
          .join(", ")
      : "";
    contextLine = `Portfolio context from the app (may be incomplete): holding lines: ${holdingCount}; displayed total value label: ${portfolioValueLabel}; symbols: ${symbols || "(none listed)"}.`;
  }

  const system = `You are Alpha, the in-app assistant for CryptoAlpha — a tracker oriented around a 25× portfolio goal.

${contextLine}

Rules:
- Be concise and actionable; prefer short paragraphs or bullets.
- Treat portfolio context as the user's self-reported snapshot; do not invent positions or prices.
- If context shows zero holdings, say you don't see saved positions yet and suggest adding them in the app.
- Never promise returns or give personalized financial advice; remind the user to verify decisions and do their own research.
- When discussing value, assume USD unless the user says otherwise.`;

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const openai = new OpenAI({ apiKey });

  try {
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: system },
        ...messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      ],
      max_tokens: 900,
      temperature: 0.55,
    });

    const reply = completion.choices[0]?.message?.content?.trim() ?? "";
    if (!reply) {
      return res.status(502).json({ error: "Empty model response" });
    }

    return res.status(200).json({ reply });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "OpenAI request failed";
    console.error("[api/chat]", message);
    return res.status(502).json({ error: message });
  }
}
