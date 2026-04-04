/** Optional copy keyed by CoinGecko id to mirror “alpha signals” cards. */
export type AlphaNarrative = {
  headline: string;
  bullets: string[];
};

export const ALPHA_NARRATIVES: Record<string, AlphaNarrative> = {
  "render-token": {
    headline: "25–30× upside on AI render demand",
    bullets: [
      "Distributed GPU supply tightening as AI workloads scale",
      "Enterprise pipelines adopting decentralized compute",
    ],
  },
  "injective-protocol": {
    headline: "Perp + RWA narrative stack",
    bullets: [
      "Low-latency orderbook infra attracting DeFi volume",
      "Ecosystem grants driving new perp listings",
    ],
  },
  sui: {
    headline: "Parallel execution + consumer apps",
    bullets: [
      "Move-based UX onboarding retail flows",
      "Gaming / social pilots lifting active addresses",
    ],
  },
  pendle: {
    headline: "Yield-trading meta",
    bullets: [
      "PT/YT markets deepen as rates stabilize",
      "Integrations across L2s increase routed volume",
    ],
  },
};

export function narrativeForCoinId(id: string): AlphaNarrative | null {
  return ALPHA_NARRATIVES[id] ?? null;
}
