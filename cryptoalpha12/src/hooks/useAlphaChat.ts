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

export type PortfolioChatContext = {
  holdingCount: number;
  portfolioValueLabel: string;
  symbols: string[];
};

/**
 * Alpha assistant messages. When `VITE_ALPHA_CHAT_API_URL` is set, POSTs
 * `{ messages, context }` as JSON and expects `{ reply: string }` or `{ message: string }`.
 * Otherwise uses a local stub for UI iteration.
 */
export function useAlphaChat(context: PortfolioChatContext) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      at: Date.now(),
      content:
        "I'm your Alpha assistant. Ask about your portfolio, risk, or market context. " +
        "I use your live summary below once you add holdings. " +
        "(Backend wiring: set VITE_ALPHA_CHAT_API_URL when your chat API is ready.)",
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

      const api = import.meta.env.VITE_ALPHA_CHAT_API_URL?.trim();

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
          if (!res.ok) {
            throw new Error(`Chat API ${res.status}`);
          }
          const data = (await res.json()) as {
            reply?: string;
            message?: string;
          };
          const reply = data.reply ?? data.message ?? "";
          if (!reply) throw new Error("Empty reply from API");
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
              : `Stub mode: you have ${context.holdingCount} line(s) (${sym}), portfolio ~${context.portfolioValueLabel}. Hook up VITE_ALPHA_CHAT_API_URL to stream real answers. What would you like to dig into?`;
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
            content: `Could not reach the assistant (${msg}). Check VITE_ALPHA_CHAT_API_URL and your network, then try again.`,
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
