import { useEffect, useState } from "react";

/**
 * Rupee or dollar prices, decided by the visitor's country.
 * The country comes from `/api/region` (an IP lookup done by the host, no permission prompt, nothing stored or logged).
 * While that is loading, or if it fails, the browser time zone decides (Asia/Kolkata or Asia/Calcutta means India),
 * and anything unknown shows US dollars.
 */

const STORAGE_KEY = "juskoe:region";
const TIMEOUT_MS = 2000;

/** The time zone guess: true for an India time zone. Never throws. */
export function isIndiaTimeZone(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return tz.startsWith("Asia/Kolkata") || tz.startsWith("Asia/Calcutta");
  } catch {
    return false;
  }
}

/** The country saved for this session, or null. */
export function readCachedCountry(storage: Pick<Storage, "getItem"> | undefined = safeSessionStorage()): string | null {
  try {
    const v = storage?.getItem(STORAGE_KEY);
    return v && /^[A-Z]{2}$/.test(v) ? v : null;
  } catch {
    return null;
  }
}

function safeSessionStorage(): Storage | undefined {
  try {
    return typeof sessionStorage === "undefined" ? undefined : sessionStorage;
  } catch {
    return undefined; // storage blocked
  }
}

/**
 * Asks `/api/region` for the country code, once per session. Resolves to a 2 letter code, or null when the lookup
 * failed, timed out after 2 s, or the host sent no country (local development).
 */
export async function fetchCountry(
  fetchImpl: typeof fetch = (...a) => fetch(...a),
  storage: Pick<Storage, "getItem" | "setItem"> | undefined = safeSessionStorage(),
  timeoutMs = TIMEOUT_MS,
): Promise<string | null> {
  const cached = readCachedCountry(storage);
  if (cached) return cached;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl("/api/region", { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const data = (await res.json()) as { country?: unknown };
    const country = typeof data.country === "string" ? data.country.trim().toUpperCase() : "";
    if (!/^[A-Z]{2}$/.test(country)) return null;
    try { storage?.setItem(STORAGE_KEY, country); } catch { /* storage full or blocked */ }
    return country;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** True for a visitor in India: the IP country when known, else the time zone. */
export function useIsIndia(): boolean {
  const [isIndia, setIsIndia] = useState(false);
  useEffect(() => {
    let alive = true;
    const cached = readCachedCountry();
    if (cached) {
      setIsIndia(cached === "IN");
      return;
    }
    setIsIndia(isIndiaTimeZone()); // the guess while the lookup runs, and the answer if it fails
    void fetchCountry().then((country) => {
      if (alive && country) setIsIndia(country === "IN");
    });
    return () => { alive = false; };
  }, []);
  return isIndia;
}

export interface PriceSet {
  currency: "INR" | "USD";
  free: string;
  monthly: string;
  yearly: string;
}

/** The Free and Pro prices. Pro yearly is the per month price when billed yearly. */
export const pricesFor = (isIndia: boolean): PriceSet =>
  isIndia
    ? { currency: "INR", free: "₹0", monthly: "₹359", yearly: "₹300" }
    : { currency: "USD", free: "$0", monthly: "$10", yearly: "$8" };
