import { useConnectModal } from "@rainbow-me/rainbowkit";
import { ChevronDown, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useAccount } from "wagmi";

type Props = {
  evmChainLabels: string;
};

export function BridgeSwapPanel({ evmChainLabels }: Props) {
  const { openConnectModal } = useConnectModal();
  const { isConnected } = useAccount();
  const [amount, setAmount] = useState("");

  return (
    <div>
      <h3 className="text-sm font-semibold text-white">Bridge &amp; swap</h3>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        Route across {evmChainLabels} via LI.FI. Connect, then confirm the
        route in Jumper.
      </p>

      <div className="mt-5 space-y-3">
        <div className="rounded-lg border border-border bg-black/50 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            From
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-white">Ethereum</p>
              <p className="text-xs text-muted">ETH</p>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
          </div>
          <label className="mt-3 block text-[10px] uppercase tracking-wider text-muted">
            Amount
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              className="mt-1 w-full rounded-md border border-border bg-black/40 px-3 py-2 text-sm tabular-nums text-white outline-none ring-teal/25 placeholder:text-muted/60 focus:ring-2"
            />
          </label>
        </div>

        <div className="flex justify-center">
          <div className="rounded-full border border-border bg-panel p-2">
            <ChevronDown className="h-4 w-4 text-muted" />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-black/50 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            To
          </p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-white">Arbitrum</p>
              <p className="text-xs text-muted">USDC</p>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
          </div>
        </div>

        {isConnected ? (
          <a
            href="https://jumper.exchange/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal py-3 text-sm font-bold text-black transition hover:brightness-110"
          >
            Open Jumper
            <ExternalLink className="h-4 w-4" strokeWidth={2} />
          </a>
        ) : (
          <button
            type="button"
            onClick={() => openConnectModal?.()}
            className="w-full rounded-lg bg-teal py-3 text-sm font-bold uppercase tracking-wide text-black transition hover:brightness-110"
          >
            Connect wallet
          </button>
        )}
      </div>

      <p className="mt-4 text-center text-[10px] uppercase tracking-wider text-muted">
        Powered by LI.FI
      </p>
    </div>
  );
}
