import { Send, X } from "lucide-react";
import {
  type FormEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  ChatMessage,
  PortfolioChatContext,
} from "../hooks/useAlphaChat";

type Props = {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  sending: boolean;
  onSend: (text: string) => void;
  onClear: () => void;
  context: PortfolioChatContext;
};

export function AlphaChatPanel({
  open,
  onClose,
  messages,
  sending,
  onSend,
  onClear,
  context,
}: Props) {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useLayoutEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, messages.length, sending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    onSend(draft);
    setDraft("");
  }

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]"
        aria-label="Close Alpha chat"
        onClick={onClose}
      />
      <aside
        className="fixed inset-y-0 right-0 z-[60] flex w-full max-w-md flex-col border-l border-border bg-panel shadow-2xl shadow-black/50"
        role="dialog"
        aria-labelledby="alpha-chat-title"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h2
              id="alpha-chat-title"
              className="text-sm font-bold text-white"
            >
              Alpha assistant
            </h2>
            <div className="mt-1 space-y-0.5 text-[10px] leading-snug text-muted">
              {context.holdingCount === 0 ? (
                <p>No holdings yet — add positions for richer context.</p>
              ) : (
                <>
                  <p>
                    {context.holdingCount} position
                    {context.holdingCount === 1 ? "" : "s"} ·{" "}
                    {context.portfolioValueLabel}
                    {context.hasCostBasis ? (
                      <>
                        {" "}
                        · {context.progressToGoalPct.toFixed(1)}% of{" "}
                        {context.goalMultiplier}×
                      </>
                    ) : null}
                  </p>
                  {context.hasCostBasis ? (
                    <p>
                      P/L {context.allTimePnlLabel} (
                      {context.allTimePnlPct >= 0 ? "+" : ""}
                      {context.allTimePnlPct.toFixed(1)}%)
                    </p>
                  ) : null}
                  {context.fearGreedValue != null ? (
                    <p>
                      Fear &amp; greed {context.fearGreedValue}
                      {context.fearGreedLabel
                        ? ` · ${context.fearGreedLabel}`
                        : ""}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted hover:bg-white/5 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-white"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-teal/20 text-white"
                    : "border border-border bg-black/40 text-muted"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {sending ? (
            <p className="text-xs italic text-muted">Thinking…</p>
          ) : null}
        </div>

        <form
          onSubmit={submit}
          className="border-t border-border p-3"
        >
          <div className="flex gap-2 rounded-xl border border-border bg-black/30 p-2">
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(e);
                }
              }}
              placeholder="Ask Alpha…"
              rows={2}
              className="min-h-[44px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-white outline-none placeholder:text-muted/70"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center self-end rounded-lg bg-teal text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send"
            >
              <Send className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
          <p className="mt-2 text-center text-[9px] text-muted">
            Not financial advice · verify any trades yourself
          </p>
        </form>
      </aside>
    </>
  );
}
