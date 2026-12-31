const MAX_FALLBACK_KEYS = 1_000;
const fallbackWindows = new Map<string, number[]>();

export function getClientIp(request: Request): string | undefined {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || undefined;
}

export function getRateLimitClientKey(request: Request): string {
  return getClientIp(request) ?? "local";
}

function checkFallbackWindow(
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = fallbackWindows.get(key) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= limit) {
    fallbackWindows.set(key, active);
    return false;
  }

  active.push(now);
  fallbackWindows.set(key, active);

  if (fallbackWindows.size > MAX_FALLBACK_KEYS) {
    for (const [entryKey, timestamps] of fallbackWindows) {
      if (timestamps.every((ts) => ts <= cutoff)) {
        fallbackWindows.delete(entryKey);
      }
      if (fallbackWindows.size <= MAX_FALLBACK_KEYS) break;
    }
    if (fallbackWindows.size > MAX_FALLBACK_KEYS) {
      const oldestKey = fallbackWindows.keys().next().value;
      if (oldestKey !== undefined) {
        fallbackWindows.delete(oldestKey);
      }
    }
  }

  return true;
}

type CheckRateLimitOptions = {
  limiter?: RateLimit;
  key: string;
  fallbackLimit: number;
  fallbackWindowMs: number;
};

/**
 * Checks per-key rate limits via Cloudflare's native Workers Rate Limiting
 * binding, falling back to a bounded in-memory sliding window when the binding
 * is unavailable (e.g. non-Workers test harnesses).
 */
export async function checkRateLimit({
  limiter,
  key,
  fallbackLimit,
  fallbackWindowMs,
}: CheckRateLimitOptions): Promise<boolean> {
  if (limiter) {
    try {
      const { success } = await limiter.limit({ key });
      return success;
    } catch (err) {
      console.warn(`Rate limit check failed for "${key}":`, err);
      return true;
    }
  }

  return checkFallbackWindow(key, fallbackLimit, fallbackWindowMs);
}
