export type HomeServiceCacheStatus = "HIT" | "MISS" | "BYPASS";

export const HOME_SERVICE_CACHE_COORD_DECIMALS = 4;

export const HOME_SERVICE_RATE_LIMITS = {
  windowSeconds: 60,
  windowMs: 60_000,
  routePerMin: 12,
  reversePerMin: 12,
  autocompletePerMin: 20,
} as const;

export const HOME_SERVICE_HEADERS = {
  cache: "X-Home-Service-Cache",
  rateLimit: "X-Home-Service-RateLimit",
  rateLimitedValue: "limited",
} as const;

export const HOME_SERVICE_WORKER_ERRORS = {
  methodNotAllowed: "Method not allowed",
  outOfBohol: "Home service is currently available within Bohol only.",
  rateLimitedSearch:
    "Too many searches right now. Wait a moment or use the pin tool.",
} as const;

type HomeServiceResponseOptions = {
  cacheStatus?: HomeServiceCacheStatus;
  rateLimited?: boolean;
  retryAfterSeconds?: number;
};

export function homeServiceJsonResponse<T>(
  body: T,
  status: number,
  options: HomeServiceResponseOptions = {},
): Response {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
  };

  if (options.cacheStatus) {
    headers[HOME_SERVICE_HEADERS.cache] = options.cacheStatus;
  }
  if (options.rateLimited) {
    headers[HOME_SERVICE_HEADERS.rateLimit] =
      HOME_SERVICE_HEADERS.rateLimitedValue;
  }
  if (options.retryAfterSeconds !== undefined) {
    headers["Retry-After"] = String(options.retryAfterSeconds);
  }

  return Response.json(body, { status, headers });
}
