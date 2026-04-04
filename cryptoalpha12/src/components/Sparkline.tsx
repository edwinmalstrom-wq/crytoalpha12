import { useMemo } from "react";

type Props = {
  /** Upward trend when true, downward when false */
  positive: boolean;
  /** Stable hash so the shape does not flicker every render */
  seed: number;
  className?: string;
};

/** Decorative SVG sparkline (not real price history). */
export function Sparkline({ positive, seed, className = "" }: Props) {
  const points = useMemo(() => {
    const n = 16;
    const w = 100;
    const h = 28;
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const drift = positive ? t * 0.62 + 0.12 : (1 - t) * 0.62 + 0.12;
      const wobble =
        Math.sin(seed * 0.0007 + i * 1.31) * 0.11 +
        Math.cos(seed * 0.0003 + i * 0.87) * 0.06;
      const yNorm = Math.min(0.92, Math.max(0.08, drift + wobble));
      const x = t * w;
      const y = h - yNorm * h;
      out.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return out.join(" ");
  }, [positive, seed]);

  const stroke = positive ? "#39ff14" : "#ff4d4d";

  return (
    <svg
      viewBox="0 0 100 28"
      className={`h-7 w-[72px] shrink-0 sm:h-8 sm:w-[88px] ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <polyline
        points={points}
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.95}
      />
    </svg>
  );
}
