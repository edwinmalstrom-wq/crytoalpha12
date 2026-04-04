import { useMemo, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
} from "lucide-react";
import { AddHoldingForm } from "./components/AddHoldingForm";
import { AlphaChatPanel } from "./components/AlphaChatPanel";
import { BridgeSwapPanel } from "./components/BridgeSwapPanel";
import { EVM_CHAIN_LABELS, MultiWalletBar } from "./components/MultiWalletBar";
import { Sparkline } from "./components/Sparkline";
import { narrativeForCoinId } from "./data/alphaNarratives";
import { TARGET_MULTIPLIER } from "./data/config";
import { Badge } from "./components/Badge";
import { Card } from "./components/Card";
import { ProgressBar } from "./components/ProgressBar";
import { useAlphaChat } from "./hooks/useAlphaChat";
import { useDashboard } from "./hooks/useDashboard";
import { useStoredPortfolio } from "./hooks/useStoredPortfolio";

function formatUsd(n: number) {
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatCompact(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return formatUsd(n);
}

function fearGreedVisual(value: number) {
  if (value <= 24) {
    return {
      border: "border-danger",
      text: "text-danger",
      glow: "rgba(255, 77, 77, 0.35)",
      barFrom: "from-danger/50",
    };
  }
  if (value <= 44) {
    return {
      border: "border-orange-600",
      text: "text-orange-400",
      glow: "rgba(234, 88, 12, 0.3)",
      barFrom: "from-orange-600/50",
    };
  }
  if (value <= 55) {
    return {
      border: "border-amber-500",
      text: "text-amber-300",
      glow: "rgba(245, 158, 11, 0.25)",
      barFrom: "from-amber-500/40",
    };
  }
  if (value <= 74) {
    return {
      border: "border-teal/80",
      text: "text-teal",
      glow: "rgba(0, 255, 163, 0.25)",
      barFrom: "from-teal/40",
    };
  }
  return {
    border: "border-teal",
    text: "text-teal",
    glow: "rgba(0, 255, 163, 0.45)",
    barFrom: "from-teal/60",
  };
}

export default function App() {
  const { holdings: stored, add, remove, exportJson, importJson } =
    useStoredPortfolio();
  const importInputRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [alphaChatOpen, setAlphaChatOpen] = useState(false);
  const {
    holdings,
    portfolioValue,
    targetValue,
    progressPct,
    allTimePnl,
    allTimePnlPct,
    marketOverview,
    trendingRows,
    fearGreed,
    gas,
    lastRefresh,
    forceRefresh,
    formatMoney,
    isRefreshing,
    hasLoadedOnce,
    error,
    usingFallback,
    totalCostBasis,
  } = useDashboard(stored);

  const fgStyle = useMemo(
    () => fearGreedVisual(fearGreed?.value ?? 50),
    [fearGreed?.value]
  );

  const sparkSeed = useMemo(
    () =>
      Math.floor(
        portfolioValue * 1_000 +
          holdings.length * 97 +
          (totalCostBasis % 1000)
      ),
    [portfolioValue, holdings.length, totalCostBasis]
  );

  const alphaContext = useMemo(() => {
    const feedNote = !hasLoadedOnce
      ? "Market data still loading."
      : error
        ? `Price feed: ${error.slice(0, 140)}${error.length > 140 ? "…" : ""}`
        : usingFallback
          ? "Some marks use cached or entry-based prices (not all live)."
          : null;

    return {
      holdingCount: stored.length,
      portfolioValueLabel: formatMoney(portfolioValue),
      symbols: holdings.map((h) => h.symbol),

      goalMultiplier: TARGET_MULTIPLIER,
      targetValueLabel: formatMoney(targetValue),
      progressToGoalPct: totalCostBasis > 0 ? progressPct : 0,
      totalCostBasisLabel: formatMoney(totalCostBasis),
      allTimePnlLabel: formatMoney(allTimePnl),
      allTimePnlPct: totalCostBasis > 0 ? allTimePnlPct : 0,
      hasCostBasis: totalCostBasis > 0,

      fearGreedValue: fearGreed?.value ?? null,
      fearGreedLabel: fearGreed?.label ?? null,
      gasAvgGwei: gas?.avg.gwei ?? null,
      gasActivity: gas?.networkActivity ?? null,

      marketSnapshot: marketOverview.map((m) => ({
        symbol: m.symbol,
        change24hPct:
          m.priceSource === "live" && Number.isFinite(m.change24h)
            ? m.change24h
            : null,
      })),

      trendingSymbols: trendingRows.slice(0, 10).map((t) => t.symbol),

      feedHealthy: hasLoadedOnce && !error,
      feedNote,

      holdings: holdings.slice(0, 20).map((h) => ({
        symbol: h.symbol,
        name: h.name,
        valueLabel: formatMoney(h.value),
        costBasisLabel: formatMoney(h.costBasis),
        pnlLabel: formatMoney(h.pnl),
        pnlPct: h.pnlPct,
        multi: h.multi,
        priceSource: h.priceSource,
      })),
    };
  }, [
    stored.length,
    portfolioValue,
    holdings,
    targetValue,
    progressPct,
    totalCostBasis,
    allTimePnl,
    allTimePnlPct,
    formatMoney,
    fearGreed,
    gas,
    marketOverview,
    trendingRows,
    hasLoadedOnce,
    error,
    usingFallback,
  ]);

  const {
    messages: alphaMessages,
    send: sendAlpha,
    sending: alphaSending,
    clear: clearAlpha,
  } = useAlphaChat(alphaContext);

  function scrollToAddHolding() {
    document
      .getElementById("add-holding")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-surface/80 shadow-[0_12px_40px_-16px_rgba(0,0,0,0.85)] backdrop-blur-xl backdrop-saturate-150 supports-[backdrop-filter]:bg-surface/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5 lg:px-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            CryptoAlpha
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted">
              25X Portfolio Tracker
            </p>
            <span className="hidden text-muted sm:inline" aria-hidden>
              ·
            </span>
            <button
              type="button"
              onClick={scrollToAddHolding}
              className="text-[10px] font-bold uppercase tracking-wider text-teal transition hover:underline"
            >
              Add position
            </button>
          </div>
        </div>
        <div className="flex w-full flex-col gap-3 lg:w-auto lg:items-end">
          <div className="flex w-full flex-wrap items-center justify-end gap-3">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-border bg-black/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted"
              title={
                stored.length === 0
                  ? "Add holdings to track your real portfolio."
                  : "Using your saved positions and live prices."
              }
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  stored.length === 0 ? "bg-amber-500" : "bg-teal"
                }`}
                aria-hidden
              />
              {stored.length === 0 ? "Demo data" : "Live portfolio"}
            </span>
            <MultiWalletBar />
          </div>
          <div
            className="flex flex-col items-end gap-0.5 text-[10px] font-semibold uppercase tracking-wider"
            title={error ?? undefined}
          >
            <span className="flex items-center gap-2 text-muted">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  !hasLoadedOnce && isRefreshing
                    ? "animate-pulse bg-amber-500"
                    : error && !hasLoadedOnce
                      ? "bg-danger"
                      : usingFallback
                        ? "bg-amber-500"
                        : "bg-teal"
                }`}
                aria-hidden
              />
              {!hasLoadedOnce && isRefreshing
                ? "Loading markets…"
                : error && !hasLoadedOnce
                  ? "Feeds offline"
                  : usingFallback
                    ? "Some prices cached"
                    : "Live feeds"}
            </span>
            {error && hasLoadedOnce ? (
              <span className="text-[10px] normal-case text-amber-500/90">
                Prices: {error.slice(0, 48)}
                {error.length > 48 ? "…" : ""}
              </span>
            ) : null}
          </div>
        </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 pb-28 pt-8 sm:px-6 lg:px-10">
        <section className="grid gap-4 lg:grid-cols-3 lg:items-stretch">
          <Card className="flex flex-col p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Portfolio value
            </p>
            {stored.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed text-muted">
                Add positions below (CoinGecko search). 25× target and multipliers
                use your amounts and average cost.
              </p>
            ) : (
              <>
                <div className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-2">
                  <span className="text-4xl font-bold tabular-nums text-white sm:text-5xl">
                    {formatMoney(portfolioValue)}
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {totalCostBasis > 0 ? (
                      <Sparkline
                        positive={allTimePnlPct >= 0}
                        seed={sparkSeed}
                      />
                    ) : null}
                    <span
                      className={`flex items-center gap-1 text-lg font-bold tabular-nums ${
                        allTimePnlPct >= 0 ? "text-gain" : "text-danger"
                      }`}
                    >
                      {allTimePnlPct >= 0 ? (
                        <TrendingUp className="h-5 w-5" />
                      ) : (
                        <TrendingDown className="h-5 w-5" />
                      )}
                      {totalCostBasis > 0
                        ? `${allTimePnlPct >= 0 ? "+" : ""}${allTimePnlPct.toFixed(2)}%`
                        : "—"}
                    </span>
                  </div>
                </div>
                <p
                  className={`mt-2 text-sm font-medium ${
                    allTimePnl >= 0 ? "text-gain" : "text-danger"
                  }`}
                >
                  {totalCostBasis > 0 ? (
                    <>
                      {allTimePnl >= 0 ? "+" : ""}
                      {formatMoney(allTimePnl)} all time
                    </>
                  ) : (
                    "Enter cost basis on each holding for P&L."
                  )}
                </p>
                <div className="mt-8 flex-1">
                  <ProgressBar
                    label="25X Target"
                    sublabel={
                      totalCostBasis > 0
                        ? formatMoney(targetValue)
                        : "Add holdings"
                    }
                    percent={totalCostBasis > 0 ? progressPct : 0}
                    footer={
                      totalCostBasis > 0
                        ? `${progressPct.toFixed(2)}% achieved`
                        : "Based on your total cost basis × 25"
                    }
                  />
                </div>
              </>
            )}
          </Card>

          <Card className="flex flex-col items-center p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Fear &amp; greed index
            </p>
            <p className="mt-1 text-[10px] text-muted">
              Alternative.me · updates ~daily
            </p>
            {fearGreed ? (
              <>
                <div
                  className={`relative mt-4 flex h-36 w-36 items-center justify-center rounded-full border-4 bg-gradient-to-b to-black ${fgStyle.border} ${fgStyle.barFrom}`}
                  style={{ boxShadow: `0 0 40px ${fgStyle.glow}` }}
                >
                  <div className="text-center">
                    <span
                      className={`text-5xl font-bold tabular-nums ${fgStyle.text}`}
                    >
                      {fearGreed.value}
                    </span>
                    <p
                      className={`mt-1 text-[10px] font-bold uppercase tracking-widest ${fgStyle.text}`}
                    >
                      {fearGreed.label}
                    </p>
                  </div>
                </div>
                <div className="mt-5 w-full max-w-[220px]">
                  <div className="relative h-2 w-full rounded-full bg-gradient-to-r from-danger via-amber-400 to-teal">
                    <div
                      className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded-sm bg-white shadow"
                      style={{
                        left: `${fearGreed.value}%`,
                        marginLeft: -2,
                      }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[9px] font-semibold uppercase tracking-wider text-muted">
                    <span>0 · Fear</span>
                    <span>100 · Greed</span>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-8 text-sm text-muted">Loading sentiment…</p>
            )}
          </Card>

          <Card className="flex flex-col p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Gas tracker
              </p>
              {gas ? (
                <span className="text-[10px] uppercase text-muted">
                  {gas.source === "etherscan" ? "Etherscan" : "ETH RPC"}
                </span>
              ) : null}
            </div>
            {gas ? (
              <>
                <div className="mt-4 grid flex-1 grid-cols-3 gap-2">
                  {(
                    [
                      ["Low", gas.low],
                      ["Avg", gas.avg],
                      ["Fast", gas.fast],
                    ] as const
                  ).map(([tier, g]) => (
                    <div
                      key={tier}
                      className="rounded-lg border border-border bg-black/40 px-2 py-3 text-center"
                    >
                      <p className="text-[10px] uppercase text-muted">
                        {tier}
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-white">
                        {g.gwei}
                      </p>
                      <p className="text-[10px] text-muted">{g.eta}</p>
                    </div>
                  ))}
                </div>
                <p
                  className={`mt-4 text-center text-xs font-semibold ${
                    gas.networkActivity.includes("Very high") ||
                    gas.networkActivity.includes("Elevated") ||
                    gas.networkActivity.includes("Busy")
                      ? "text-amber-400"
                      : "text-gain"
                  }`}
                >
                  {gas.networkActivity}
                </p>
              </>
            ) : (
              <p className="mt-4 text-sm text-muted">Fetching gas…</p>
            )}
          </Card>
        </section>

        <section className="space-y-4">
          <Card className="overflow-hidden p-0">
            <div className="max-h-[min(70vh,640px)] overflow-auto overscroll-contain">
              <table className="w-full min-w-[640px] text-left text-[13px] leading-tight tracking-tight">
                <thead>
                  <tr className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                    <th className="sticky top-0 z-20 border-b border-border bg-surface/95 px-4 py-3 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md backdrop-saturate-150">
                      Asset
                    </th>
                    <th className="sticky top-0 z-20 border-b border-border bg-surface/95 px-3 py-3 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md backdrop-saturate-150">
                      Price
                    </th>
                    <th className="sticky top-0 z-20 border-b border-border bg-surface/95 px-3 py-3 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md backdrop-saturate-150">
                      Amount
                    </th>
                    <th className="sticky top-0 z-20 border-b border-border bg-surface/95 px-3 py-3 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md backdrop-saturate-150">
                      Value
                    </th>
                    <th className="sticky top-0 z-20 border-b border-border bg-surface/95 px-3 py-3 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md backdrop-saturate-150">
                      P&amp;L
                    </th>
                    <th className="sticky top-0 z-20 border-b border-border bg-surface/95 px-3 py-3 text-right shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md backdrop-saturate-150">
                      Multi
                    </th>
                    <th
                      className="sticky top-0 z-20 w-11 border-b border-border bg-surface/95 px-1 py-3 shadow-[0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md backdrop-saturate-150"
                      aria-label="Remove"
                    />
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {holdings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-10 text-center text-sm text-muted"
                      >
                        No holdings yet. Use{" "}
                        <span className="text-white">Add holding</span> under
                        this table.
                      </td>
                    </tr>
                  ) : (
                    holdings.map((h) => {
                      const pos = h.pnl >= 0;
                      return (
                        <tr
                          key={h.id}
                          className="border-b border-border/80 transition-colors last:border-0 hover:bg-white/[0.03]"
                        >
                          <td className="px-4 py-2.5 align-middle">
                            <div className="flex items-center gap-2.5">
                              {h.thumb ? (
                                <img
                                  src={h.thumb}
                                  alt=""
                                  className="h-8 w-8 shrink-0 rounded-full border border-border object-cover"
                                />
                              ) : (
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-white/5 text-xs font-bold text-white">
                                  {h.symbol.slice(0, 1)}
                                </span>
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-white">
                                  {h.name}
                                </p>
                                <p className="text-[11px] text-muted">
                                  {h.symbol}
                                  {h.priceSource === "fallback" ? (
                                    <span className="ml-1 text-amber-500/90">
                                      · est.
                                    </span>
                                  ) : null}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 align-middle text-white">
                            {formatMoney(h.price)}
                          </td>
                          <td className="max-w-[140px] px-3 py-2.5 align-middle text-[12px] text-muted">
                            <span className="block truncate">
                              {h.amount.toLocaleString("en-US", {
                                maximumFractionDigits: 8,
                              })}{" "}
                              {h.symbol}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 align-middle font-medium text-white">
                            {formatMoney(h.value)}
                          </td>
                          <td className="px-3 py-2.5 align-middle">
                            <span
                              className={`font-semibold ${
                                pos ? "text-gain" : "text-danger"
                              }`}
                            >
                              {pos ? "+" : ""}
                              {formatMoney(h.pnl)}
                            </span>
                            <span
                              className={`ml-1.5 text-[11px] ${
                                pos ? "text-gain" : "text-danger"
                              }`}
                            >
                              ({pos ? "+" : ""}
                              {h.pnlPct.toFixed(2)}%)
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right align-middle">
                            <Badge variant={pos ? "positive" : "negative"}>
                              {h.multi.toFixed(2)}x
                            </Badge>
                          </td>
                          <td className="px-1 py-2.5 align-middle">
                            <button
                              type="button"
                              onClick={() => remove(h.id)}
                              className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-danger"
                              aria-label={`Remove ${h.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <div id="add-holding" className="space-y-3">
            <AddHoldingForm onAdd={add} />
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-black/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
                Portfolio backup
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([exportJson()], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "cryptoalpha-portfolio.json";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-black/40 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/5"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    void f.text().then((text) => {
                      const r = importJson(text);
                      if (r.ok) {
                        setImportMessage("Imported portfolio.");
                      } else {
                        setImportMessage(r.error);
                      }
                      window.setTimeout(() => setImportMessage(null), 5000);
                    });
                  }}
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-black/40 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import JSON
                </button>
              </div>
            </div>
            {importMessage ? (
              <p
                className={`text-center text-xs ${
                  importMessage === "Imported portfolio."
                    ? "text-gain"
                    : "text-amber-500"
                }`}
              >
                {importMessage}
              </p>
            ) : null}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-[10px] font-bold uppercase tracking-[0.28em] text-muted">
            Intelligence &amp; tools
          </h2>
          <div className="grid gap-4 lg:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  Alpha signals
                </h3>
                <span className="text-[10px] uppercase text-muted">
                  Live · Trending
                </span>
              </div>
              {trendingRows.length === 0 ? (
                <p className="mt-6 text-sm text-muted">Loading trending…</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {trendingRows.map((a) => {
                    const ch = a.change24h;
                    const hasCh = typeof ch === "number" && Number.isFinite(ch);
                    const story = narrativeForCoinId(a.id);
                    return (
                      <li
                        key={a.id}
                        className="rounded-lg border border-border bg-black/40 p-3"
                      >
                        <div className="flex items-center gap-2">
                          {a.thumb ? (
                            <img
                              src={a.thumb}
                              alt=""
                              className="h-8 w-8 rounded-full object-cover"
                            />
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-medium text-white">
                                {a.name}
                              </span>
                              <Badge variant="positive">Hot</Badge>
                            </div>
                            <p className="text-xs text-muted">
                              {a.symbol}
                              {a.marketCapRank != null
                                ? ` · #${a.marketCapRank} mcap`
                                : ""}
                            </p>
                          </div>
                        </div>
                        {story ? (
                          <p className="mt-2 text-xs font-semibold leading-snug text-gain">
                            {story.headline}
                          </p>
                        ) : null}
                        {story ? (
                          <ul className="mt-2 list-inside list-disc space-y-0.5 text-[11px] leading-relaxed text-muted">
                            {story.bullets.map((b) => (
                              <li key={b}>{b}</li>
                            ))}
                          </ul>
                        ) : null}
                        <p className="mt-2 text-xs leading-relaxed text-muted">
                          {a.priceUsd != null
                            ? `~${formatCompact(a.priceUsd)}`
                            : "Price loading…"}
                          {hasCh ? (
                            <span
                              className={
                                ch >= 0 ? " text-gain" : " text-danger"
                              }
                            >
                              {" "}
                              ({ch >= 0 ? "+" : ""}
                              {ch.toFixed(2)}% 24h)
                            </span>
                          ) : null}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card className="p-4">
              <BridgeSwapPanel evmChainLabels={EVM_CHAIN_LABELS} />
            </Card>

            <Card className="p-4">
              <h3 className="text-sm font-semibold text-white">
                Hyperliquid deposit
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Connect the same wallet in the official app and deposit USDC.
                Bridge to Arbitrum (or your target network) with Jumper if you
                need to move funds first.
              </p>
              <a
                href="https://app.hyperliquid.xyz/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg border border-teal py-2.5 text-sm font-semibold text-teal transition hover:bg-teal-dim"
              >
                Open Hyperliquid
                <ExternalLink className="h-4 w-4" strokeWidth={2} />
              </a>
            </Card>

            <Card className="p-4">
              <h3 className="text-sm font-semibold text-white">
                Market overview
              </h3>
              <ul className="mt-4 space-y-2">
                {marketOverview.map((m) => {
                  const up = m.change24h >= 0;
                  return (
                    <li
                      key={m.symbol}
                      className="flex items-center justify-between rounded-lg border border-border/60 bg-black/20 px-3 py-2"
                    >
                      <div>
                        <span className="font-medium text-white">
                          {m.symbol}
                        </span>
                        <span className="ml-2 text-xs text-muted">
                          {m.name}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm tabular-nums text-white">
                          {formatCompact(m.price)}
                        </p>
                        <p
                          className={`text-xs font-medium tabular-nums ${
                            up ? "text-gain" : "text-danger"
                          }`}
                        >
                          {m.priceSource === "live"
                            ? `${up ? "+" : ""}${m.change24h.toFixed(2)}%`
                            : "—"}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>
        </section>
      </main>

      <footer className="mx-auto mt-12 flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-border px-4 pb-8 pt-6 text-[10px] font-bold uppercase tracking-[0.2em] text-muted sm:px-6 lg:px-10">
        <p>Data from CoinGecko · Not financial advice</p>
        <button
          type="button"
          onClick={forceRefresh}
          className="flex items-center gap-2 text-teal transition hover:opacity-80"
        >
          Refreshes every 30s
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
          />
          <span className="sr-only">
            {lastRefresh
              ? `Last refresh: ${lastRefresh.toLocaleTimeString()}`
              : "Not loaded yet"}
          </span>
        </button>
      </footer>

      <button
        type="button"
        onClick={() => setAlphaChatOpen(true)}
        className={`fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full text-black shadow-lg shadow-teal/30 transition hover:scale-105 hover:brightness-110 ${
          alphaChatOpen
            ? "bg-teal ring-2 ring-teal ring-offset-2 ring-offset-black"
            : "bg-teal"
        }`}
        aria-label="Open Alpha assistant"
        aria-expanded={alphaChatOpen}
      >
        <MessageCircle className="h-7 w-7" strokeWidth={2} />
      </button>

      <AlphaChatPanel
        open={alphaChatOpen}
        onClose={() => setAlphaChatOpen(false)}
        messages={alphaMessages}
        sending={alphaSending}
        onSend={sendAlpha}
        onClear={clearAlpha}
        context={alphaContext}
      />
    </div>
  );
}
