import { useCallback, useEffect, useState } from "react";
import type { StoredHolding } from "../types/portfolio";

const STORAGE_KEY = "cryptoalpha-portfolio-v1";

function holdingsFromUnknown(data: unknown): StoredHolding[] | null {
  if (!Array.isArray(data)) return null;
  return data.filter(isValidHolding);
}

function load(): StoredHolding[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return holdingsFromUnknown(parsed) ?? [];
  } catch {
    return [];
  }
}

function isValidHolding(x: unknown): x is StoredHolding {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.coingeckoId === "string" &&
    typeof o.name === "string" &&
    typeof o.symbol === "string" &&
    typeof o.amount === "number" &&
    Number.isFinite(o.amount) &&
    typeof o.entryPrice === "number" &&
    Number.isFinite(o.entryPrice) &&
    o.amount >= 0 &&
    o.entryPrice >= 0
  );
}

function persist(holdings: StoredHolding[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(holdings));
}

export function useStoredPortfolio() {
  const [holdings, setHoldings] = useState<StoredHolding[]>(() =>
    typeof window === "undefined" ? [] : load()
  );

  useEffect(() => {
    persist(holdings);
  }, [holdings]);

  const add = useCallback((h: Omit<StoredHolding, "id">) => {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setHoldings((prev) => [...prev, { ...h, id }]);
  }, []);

  const remove = useCallback((id: string) => {
    setHoldings((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clear = useCallback(() => setHoldings([]), []);

  const exportJson = useCallback(() => {
    return JSON.stringify(holdings, null, 2);
  }, [holdings]);

  const importJson = useCallback(
    (
      json: string
    ): { ok: true } | { ok: false; error: string } => {
      try {
        const parsed = JSON.parse(json) as unknown;
        const next = holdingsFromUnknown(parsed);
        if (next == null) {
          return { ok: false, error: "File must be a JSON array of holdings." };
        }
        if (next.length === 0 && Array.isArray(parsed) && parsed.length > 0) {
          return {
            ok: false,
            error: "No valid holdings found (check id, amounts, and prices).",
          };
        }
        setHoldings(next);
        return { ok: true };
      } catch {
        return { ok: false, error: "Could not parse JSON." };
      }
    },
    []
  );

  return { holdings, add, remove, clear, exportJson, importJson };
}
