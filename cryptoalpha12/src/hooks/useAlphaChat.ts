import { useCallback, useState } from "react";

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  at: number;
};

function id() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** One line per saved position (sent to Alpha / OpenAI). */
export type AlphaHoldingLine = {
  symbol: string;
  name: string;
  valueLabel: string;
  costBasisLabel: string;
  pnlLabel: string;
  pnlPct: number;
  multi: number;
  priceSource: "live" | "fallback";
};

export type MarketSnapshotRow = {
  symbol: string;
  change24hPct: number | null;
};

/** Snapshot passed with every chat request (portfolio + market widgets). */
export type PortfolioChatContext = {
  holdingCount: number;
  portfolioValueLabel: string;
  symbols: string[];

  goalMultiplier: number;
  targetValueLabel: string;
  progressToGoalPct: number;
  totalCostBasisLabel: string;
  allTimePnlLabel: string;
  allTimePnlPct: number;
  hasCostBasis: boolean;

  fearGreedValue: number | null;
  fearGreedLabel: string | null;
  gasAvgGwei: number | null;
  gasActivity: string | null;

  marketSnapshot: MarketSnapshotRow[];
  trendingSymbols: string[];

  feedHealthy: boolean;
  feedNote: string | null;

  holdings: AlphaHoldingLine[];
};

function resolveChatApiUrl(): string | null {
  const explicit = import.meta.env.VITE_ALPHA_CHAT_API_URL?.trim();
  if (explicit) return explicit;
  if (import.meta.env.PROD) return "/api/chat";
  return null;
}

/**
 * Alpha assistant: POSTs `{ messages, context }` to the resolved API URL.
 * Production default: `/api/chat` (Vercel serverless + OpenAI — see repo `api/chat.ts`).
 * Override with `VITE_ALPHA_CHAT_API_URL`. Local Vite proxies `/api/chat` → `127.0.0.1:3000` when you run `vercel dev`.
 */
export function useAlphaChat(context: PortfolioChatContext) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      at: Date.now(),
      content:
        "I'm your Alpha assistant (OpenAI on Vercel in production). Ask about your portfolio, risk, or market context. " +
        "Locally: run `npx vercel dev` from the repo root (port 3000) so `/api/chat` works, or set VITE_ALPHA_CHAT_API_URL.",
    },
  ]);
  const [sending, setSending] = useState(false);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;

      const userMsg: ChatMessage = {
        id: id(),
        role: "user",
        content: trimmed,
        at: Date.now(),
      };
      const history = [...messages, userMsg];
      setMessages(history);
      setSending(true);

      const api = resolveChatApiUrl();

      try {
        if (api) {
          const res = await fetch(api, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages: history.map(({ role, content }) => ({ role, content })),
              context,
            }),
          });
          const data = (await res.json()) as {
            reply?: string;
            message?: string;
            error?: string;
          };
          if (!res.ok) {
            throw new Error(data.error || `Chat API ${res.status}`);
          }
          const reply = data.reply ?? data.message ?? "";
          if (!reply) throw new Error(data.error || "Empty reply from API");
          setMessages((m) => [
            ...m,
            { id: id(), role: "assistant", content: reply, at: Date.now() },
          ]);
        } else {
          await new Promise((r) => setTimeout(r, 450 + Math.random() * 400));
          const sym = context.symbols.length
            ? context.symbols.slice(0, 5).join(", ")
            : "your positions";
          const stub =
            context.holdingCount === 0
              ? "Add holdings from CoinGecko so I can reference size, cost basis, and progress toward your 25× target. Until then I can still discuss general crypto concepts—what do you want to explore?"
              : `Stub mode: ${context.holdingCount} position(s) (${sym}), ~${context.portfolioValueLabel}. ${
                  context.hasCostBasis
                    ? `${context.progressToGoalPct.toFixed(1)}% toward ${context.goalMultiplier}× (${context.targetValueLabel} target), all-time P/L ${context.allTimePnlPct >= 0 ? "+" : ""}${context.allTimePnlPct.toFixed(1)}%.`
                    : "Add average cost on each line for P/L and 25× progress."
                } ${
                  context.fearGreedValue != null
                    ? `Fear & Greed ${context.fearGreedValue} (${context.fearGreedLabel ?? "n/a"}). `
                    : ""
                }Deploy with OPENAI_API_KEY on Vercel or \`vercel dev\` locally for full answers. What should we dig into?`;
          setMessages((m) => [
            ...m,
            { id: id(), role: "assistant", content: stub, at: Date.now() },
          ]);
        }
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Something went wrong with chat.";
        setMessages((m) => [
          ...m,
          {
            id: id(),
            role: "assistant",
            content: `Could not reach the assistant (${msg}). On Vercel, set OPENAI_API_KEY. Locally, try \`npx vercel dev\` (port 3000) with the Vite proxy, or set VITE_ALPHA_CHAT_API_URL.`,
            at: Date.now(),
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [context, messages, sending]
  );

  const clear = useCallback(() => {
    setMessages([
      {
        id: id(),
        role: "assistant",
        at: Date.now(),
        content: "Conversation cleared. How can I help?",
      },
    ]);
  }, []);

  return { messages, send, sending, clear };
}
