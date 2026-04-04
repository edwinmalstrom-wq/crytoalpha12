import {
  ConnectModal,
  useCurrentAccount,
  useDisconnectWallet,
} from "@mysten/dapp-kit";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { ChevronDown, MoreHorizontal, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { arbitrum, base, bsc, mainnet } from "wagmi/chains";

function shortAddr(s: string, n = 4) {
  if (s.length <= n * 2 + 3) return s;
  return `${s.slice(0, n + 2)}…${s.slice(-n)}`;
}

const cell =
  "flex min-h-[2.5rem] min-w-0 flex-1 flex-col justify-center sm:min-w-[5.75rem]";

function ChainMenuPanel({
  onClose,
  evmConnected,
  solConnected,
  suiConnected,
  openConnectModal,
  openAccountModal,
  openChainModal,
  openSolModal,
  openSuiModal,
  disconnectSol,
  disconnectSui,
}: {
  onClose: () => void;
  evmConnected: boolean;
  solConnected: boolean;
  suiConnected: boolean;
  openConnectModal?: () => void;
  openAccountModal: () => void;
  openChainModal: () => void;
  openSolModal: () => void;
  openSuiModal: () => void;
  disconnectSol: () => void;
  disconnectSui: () => void;
}) {
  return (
    <div
      className="absolute right-0 top-[calc(100%+6px)] z-50 w-[min(100vw-2rem,17.5rem)] rounded-xl border border-border bg-panel py-1 shadow-xl ring-1 ring-white/5"
      role="menu"
    >
      <button
        type="button"
        role="menuitem"
        className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm text-white hover:bg-white/5"
        onClick={() => {
          if (evmConnected) openAccountModal();
          else openConnectModal?.();
          onClose();
        }}
      >
        <span>Ethereum &amp; L2s</span>
        <span className="text-[10px] uppercase text-muted">
          {evmConnected ? "Manage" : "Connect"}
        </span>
      </button>
      {evmConnected ? (
        <button
          type="button"
          role="menuitem"
          className="flex w-full px-3 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-white"
          onClick={() => {
            openChainModal();
            onClose();
          }}
        >
          Switch EVM network…
        </button>
      ) : null}
      <button
        type="button"
        role="menuitem"
        className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm text-white hover:bg-white/5"
        onClick={() => {
          openSolModal();
          onClose();
        }}
      >
        <span>Solana</span>
        <span className="text-[10px] uppercase text-muted">
          {solConnected ? "Wallet" : "Connect"}
        </span>
      </button>
      {solConnected ? (
        <button
          type="button"
          role="menuitem"
          className="flex w-full px-3 py-2 text-left text-xs text-danger/90 hover:bg-white/5"
          onClick={() => {
            disconnectSol();
            onClose();
          }}
        >
          Disconnect Solana
        </button>
      ) : null}
      <button
        type="button"
        role="menuitem"
        className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm text-white hover:bg-white/5"
        onClick={() => {
          openSuiModal();
          onClose();
        }}
      >
        <span>Sui</span>
        <span className="text-[10px] uppercase text-muted">
          {suiConnected ? "Wallet" : "Connect"}
        </span>
      </button>
      {suiConnected ? (
        <button
          type="button"
          role="menuitem"
          className="flex w-full px-3 py-2 text-left text-xs text-danger/90 hover:bg-white/5"
          onClick={() => {
            disconnectSui();
            onClose();
          }}
        >
          Disconnect Sui
        </button>
      ) : null}
      <p className="border-t border-border px-3 py-2 text-[10px] leading-snug text-muted">
        Run <span className="text-muted/90">EVM + Solana + Sui</span> at the
        same time. WalletConnect &amp; Ledger need{" "}
        <code className="text-muted/90">VITE_WALLETCONNECT_PROJECT_ID</code>.
      </p>
    </div>
  );
}

export function MultiWalletBar() {
  const suiAccount = useCurrentAccount();
  const { mutate: disconnectSuiMut } = useDisconnectWallet();
  const { publicKey, disconnect, connected, wallet } = useWallet();
  const { setVisible } = useWalletModal();
  const [menuOpen, setMenuOpen] = useState(false);
  const [suiModalOpen, setSuiModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        mounted,
      }) => {
        const ready = mounted;
        const evmConnected = !!(ready && account);
        const solConnected = !!(connected && publicKey);
        const suiConnected = !!suiAccount;
        const chainCount =
          Number(evmConnected) + Number(solConnected) + Number(suiConnected);

        const stripShell =
          "inline-flex max-w-full divide-x divide-border overflow-hidden rounded-xl border border-border bg-black/40 shadow-inner ring-1 ring-inset ring-white/[0.05]";

        return (
          <div className="flex flex-col items-end gap-1">
            <ConnectModal
              open={suiModalOpen}
              onOpenChange={setSuiModalOpen}
              trigger={
                <button type="button" className="sr-only" tabIndex={-1}>
                  Sui wallet modal
                </button>
              }
            />

            <div className="flex flex-wrap items-stretch justify-end gap-1.5">
              <div
                role="group"
                aria-label={`Multi-chain wallets, ${chainCount} of 3 connected`}
                className={stripShell}
              >
                {/* EVM */}
                <div className={cell}>
                  {evmConnected && chain && account ? (
                    <div className="flex min-h-[2.5rem] min-w-0 flex-1 items-stretch">
                      <button
                        type="button"
                        onClick={openAccountModal}
                        className="min-w-0 flex-1 px-2.5 py-2 text-left transition hover:bg-white/[0.04]"
                        title="EVM account"
                      >
                        <span className="block text-[9px] font-semibold uppercase tracking-wider text-muted">
                          EVM
                        </span>
                        <span className="block truncate text-xs font-semibold tabular-nums text-teal">
                          {shortAddr(account.address)}
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-muted">
                          {chain.name}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={openChainModal}
                        className="flex shrink-0 items-center border-l border-border/80 px-1.5 text-muted transition hover:bg-white/[0.04] hover:text-white"
                        title="Switch network"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openConnectModal?.()}
                      className="flex min-h-[2.5rem] w-full flex-col items-center justify-center px-2 py-2 transition hover:bg-teal-dim/25"
                    >
                      <Wallet
                        className="mb-0.5 h-3.5 w-3.5 text-teal"
                        strokeWidth={2}
                      />
                      <span className="text-[10px] font-bold uppercase tracking-wide text-teal">
                        EVM
                      </span>
                    </button>
                  )}
                </div>

                {/* Solana */}
                <div className={cell}>
                  {solConnected && publicKey ? (
                    <button
                      type="button"
                      onClick={() => setVisible(true)}
                      className="w-full px-2.5 py-2 text-left transition hover:bg-white/[0.04]"
                      title={wallet?.adapter.name ?? "Solana wallet"}
                    >
                      <span className="block text-[9px] font-semibold uppercase tracking-wider text-muted">
                        Solana
                      </span>
                      <span className="block truncate text-xs font-semibold tabular-nums text-teal">
                        {shortAddr(publicKey.toBase58())}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVisible(true)}
                      className="flex min-h-[2.5rem] w-full flex-col items-center justify-center px-2 py-2 transition hover:bg-teal-dim/25"
                    >
                      <Wallet
                        className="mb-0.5 h-3.5 w-3.5 text-teal"
                        strokeWidth={2}
                      />
                      <span className="text-[10px] font-bold uppercase tracking-wide text-teal">
                        SOL
                      </span>
                    </button>
                  )}
                </div>

                {/* Sui */}
                <div className={cell}>
                  {suiConnected && suiAccount ? (
                    <button
                      type="button"
                      onClick={() => setSuiModalOpen(true)}
                      className="w-full px-2.5 py-2 text-left transition hover:bg-white/[0.04]"
                      title="Sui wallet — open wallet menu"
                    >
                      <span className="block text-[9px] font-semibold uppercase tracking-wider text-muted">
                        Sui
                      </span>
                      <span className="block truncate text-xs font-semibold tabular-nums text-teal">
                        {shortAddr(suiAccount.address)}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSuiModalOpen(true)}
                      className="flex min-h-[2.5rem] w-full flex-col items-center justify-center px-2 py-2 transition hover:bg-teal-dim/25"
                    >
                      <Wallet
                        className="mb-0.5 h-3.5 w-3.5 text-teal"
                        strokeWidth={2}
                      />
                      <span className="text-[10px] font-bold uppercase tracking-wide text-teal">
                        Sui
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <div className="relative flex items-center" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex h-full min-h-[2.5rem] items-center gap-1 rounded-xl border border-border bg-black/40 px-2.5 text-muted transition hover:bg-white/[0.05] hover:text-white"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  title="Add or manage chains"
                >
                  <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
                  <span className="hidden text-[10px] font-bold uppercase tracking-wide sm:inline">
                    Menu
                  </span>
                </button>
                {menuOpen ? (
                  <ChainMenuPanel
                    onClose={() => setMenuOpen(false)}
                    evmConnected={evmConnected}
                    solConnected={solConnected}
                    suiConnected={suiConnected}
                    openConnectModal={openConnectModal}
                    openAccountModal={openAccountModal}
                    openChainModal={openChainModal}
                    openSolModal={() => setVisible(true)}
                    openSuiModal={() => setSuiModalOpen(true)}
                    disconnectSol={() => disconnect()}
                    disconnectSui={() => disconnectSuiMut()}
                  />
                ) : null}
              </div>
            </div>

            <p className="max-w-[280px] text-right text-[10px] leading-snug text-muted sm:max-w-none">
              <span className="font-semibold tabular-nums text-muted/90">
                {chainCount}/3
              </span>{" "}
              chains connected · multi-wallet strip
            </p>
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}

/** Human-readable EVM chain list for copy in the app */
export const EVM_CHAIN_LABELS = [
  mainnet.name,
  arbitrum.name,
  base.name,
  bsc.name,
].join(" · ");
