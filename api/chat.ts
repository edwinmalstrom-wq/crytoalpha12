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

function num(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

/** Turn client `context` JSON into markdown-ish blocks for the system prompt. */
function buildPortfolioContextBlock(ctx: unknown): string {
  if (!ctx || typeof ctx !== "object" || ctx === null) {
    return "No structured app context was provided.";
  }

  const c = ctx as Record<string, unknown>;
  const parts: string[] = [];

  const holdingCount = num(c.holdingCount) ?? 0;
  parts.push("## Portfolio summary (user app snapshot)");
  parts.push(
    `- Position lines: ${holdingCount}; displayed total value: ${str(c.portfolioValueLabel, 80) || "unknown"}`
  );

  const hasCost = c.hasCostBasis === true;
  if (hasCost || str(c.totalCostBasisLabel, 80)) {
    parts.push(
      `- Total cost basis (labeled): ${str(c.totalCostBasisLabel, 80) || "unknown"}; all-time P/L (labeled): ${str(c.allTimePnlLabel, 80) || "unknown"} (${num(c.allTimePnlPct)?.toFixed(2) ?? "?"}%)`
    );
    const gm = num(c.goalMultiplier);
    const p = num(c.progressToGoalPct);
    if (gm != null && p != null) {
      parts.push(
        `- Goal: ${gm}× target value (labeled): ${str(c.targetValueLabel, 80)}; progress toward goal: ${p.toFixed(2)}%`
      );
    }
  }

  const holdings = Array.isArray(c.holdings) ? c.holdings.slice(0, 20) : [];
  if (holdings.length > 0) {
    parts.push("## Holdings (one row per saved position)");
    for (const raw of holdings) {
      if (!raw || typeof raw !== "object") continue;
      const h = raw as Record<string, unknown>;
      const sym = str(h.symbol, 20);
      const nm = str(h.name, 60);
      const src =
        h.priceSource === "fallback" ? "estimated/fallback" : "live-ish";
      parts.push(
        `- **${sym}**${nm ? ` (${nm})` : ""}: value ${str(h.valueLabel, 40)}; cost ${str(h.costBasisLabel, 40)}; P/L ${str(h.pnlLabel, 40)} (${num(h.pnlPct)?.toFixed(2) ?? "?"}%); **${num(h.multi)?.toFixed(2) ?? "?"}×** vs cost; price ${src}`
      );
    }
  }

  const fg = num(c.fearGreedValue);
  if (fg != null || str(c.fearGreedLabel, 80)) {
    parts.push("## Sentiment (dashboard)");
    parts.push(
      `- Fear & Greed: ${fg ?? "n/a"}${str(c.fearGreedLabel, 60) ? ` — ${str(c.fearGreedLabel, 60)}` : ""}`
    );
  }

  const gasGwei = num(c.gasAvgGwei);
  if (gasGwei != null || str(c.gasActivity, 120)) {
    parts.push("## Ethereum gas (dashboard)");
    parts.push(
      `- Avg tier ~${gasGwei ?? "?"} gwei; ${str(c.gasActivity, 120) || "activity unknown"}`
    );
  }

  const mkt = Array.isArray(c.marketSnapshot)
    ? c.marketSnapshot.slice(0, 12)
    : [];
  if (mkt.length > 0) {
    parts.push("## Market overview widget (24h % when live)");
    for (const raw of mkt) {
      if (!raw || typeof raw !== "object") continue;
      const m = raw as Record<string, unknown>;
      const ch = num(m.change24hPct);
      parts.push(
        `- ${str(m.symbol, 12)}: 24h ${ch == null ? "n/a" : `${ch >= 0 ? "+" : ""}${ch.toFixed(2)}%`}`
      );
    }
  }

  const trend = Array.isArray(c.trendingSymbols)
    ? c.trendingSymbols
        .filter((s): s is string => typeof s === "string")
        .slice(0, 12)
    : [];
  if (trend.length > 0) {
    parts.push(`## Trending (CoinGecko): ${trend.join(", ")}`);
  }

  if (c.feedHealthy === false || str(c.feedNote, 220)) {
    parts.push("## Data quality");
    parts.push(
      `- Feed OK: ${c.feedHealthy === true ? "yes" : c.feedHealthy === false ? "no" : "unknown"}${str(c.feedNote, 220) ? `. ${str(c.feedNote, 220)}` : ""}`
    );
  }

  const legacySymbols = Array.isArray(c.symbols)
    ? c.symbols.filter((s): s is string => typeof s === "string").slice(0, 24)
    : [];
  if (legacySymbols.length > 0 && holdings.length === 0) {
    parts.push(`Legacy symbol list only: ${legacySymbols.join(", ")}`);
  }

  let out = parts.join("\n");
  if (out.length > 12_000) out = `${out.slice(0, 12_000)}\n…(truncated)`;
  return out;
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
  const contextBlock = buildPortfolioContextBlock(ctx);

  const system = `You are Alpha, the in-app assistant for CryptoAlpha — a tracker oriented around a configurable multiplicative portfolio goal (often 25×).

The following blocks are a **snapshot from the user's browser** at send time. They may be stale, rounded, or partially estimated (see Data quality). Do not treat them as exchange or on-chain truth.

${contextBlock}

Rules:
- Be concise and actionable; prefer short paragraphs or bullets.
- Use the snapshot for *their* book and dashboard widgets; do not invent positions, sizes, or prices.
- If there are zero position lines, say you don't see saved holdings and suggest adding them in the app.
- When comparing to the goal, use the labeled progress % and target value; explain that multipliers are vs. cost basis they entered.
- Reference Fear & Greed / gas / market rows only as general context, not as trade signals.
- Never promise returns or personalized financial advice; remind the user to verify and do their own research.
- Assume USD for labeled values unless the user says otherwise.`;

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
