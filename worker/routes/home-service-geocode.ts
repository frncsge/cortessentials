import {
  BOHOL_BOUNDS,
  FALLBACK_PIN_LABEL,
  SHOP_COORDS,
  isValidLatLng,
  isWithinBohol,
  quantizeCoord,
  type HomeServiceAutocompleteResponse,
  type HomeServicePlaceSuggestion,
  type HomeServiceReverseGeocodeResponse,
  type HomeServiceRouteErrorResponse,
  type LatLng,
} from "../../shared/homeService";
import type { Env } from "../env";
import {
  HOME_SERVICE_CACHE_COORD_DECIMALS,
  HOME_SERVICE_RATE_LIMITS,
  HOME_SERVICE_WORKER_ERRORS,
  homeServiceJsonResponse,
} from "../utils/homeService";
import { checkRateLimit, getRateLimitClientKey } from "../utils/rateLimit";

const GEOAPIFY_AUTOCOMPLETE_ENDPOINT =
  "https://api.geoapify.com/v1/geocode/autocomplete";
const GEOAPIFY_REVERSE_ENDPOINT =
  "https://api.geoapify.com/v1/geocode/reverse";

const AUTOCOMPLETE_CACHE_TTL_SECONDS = 60 * 60 * 6; // 6 hours
const REVERSE_CACHE_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const GEOCODE_CACHE_VERSION = "v1";
const GEOCODE_FETCH_TIMEOUT_MS = 5_000;
const MAX_SUGGESTIONS = 6;
const AUTOCOMPLETE_UPSTREAM_LIMIT = 8;
const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 120;

type GeoapifyGeocodeResult = {
  place_id?: string;
  name?: string;
  street?: string;
  suburb?: string;
  district?: string;
  city?: string;
  county?: string;
  state?: string;
  formatted?: string;
  address_line1?: string;
  address_line2?: string;
  lat?: number;
  lon?: number;
};

type GeoapifyGeocodeResponse = {
  results?: GeoapifyGeocodeResult[];
};

type CachedReverseAddress = {
  primaryText: string;
  secondaryText: string;
  formatted: string;
};

function buildCacheKey(
  requestUrl: string,
  cachePath: string,
  params: Record<string, string>,
): Request {
  const url = new URL(requestUrl);
  url.pathname = cachePath;
  url.search = new URLSearchParams({
    v: GEOCODE_CACHE_VERSION,
    ...params,
  }).toString();
  url.hash = "";
  return new Request(url.toString(), { method: "GET" });
}

function formatAddressParts(item: GeoapifyGeocodeResult): CachedReverseAddress | null {
  const line1 = item.address_line1?.trim() ?? "";
  const line2 = item.address_line2?.trim() ?? "";
  const name = item.name?.trim() ?? "";
  const street = item.street?.trim() ?? "";
  const locality =
    item.suburb?.trim() ||
    item.district?.trim() ||
    item.city?.trim() ||
    item.county?.trim() ||
    "";
  const formattedRaw = item.formatted?.trim() ?? "";

  const primaryText = line1 || name || street || locality || formattedRaw;
  if (!primaryText) return null;

  const secondaryCandidate =
    line2 || (locality && locality !== primaryText ? `${locality}, Bohol` : "");
  const secondaryText =
    secondaryCandidate && secondaryCandidate !== primaryText
      ? secondaryCandidate
      : "";

  const formatted =
    formattedRaw ||
    (secondaryText ? `${primaryText}, ${secondaryText}` : primaryText);

  return { primaryText, secondaryText, formatted };
}

function buildFallbackReverseResponse(
  coords: LatLng,
): HomeServiceReverseGeocodeResponse {
  const latLabel = `${Math.abs(coords.lat).toFixed(4)}° ${coords.lat >= 0 ? "N" : "S"}`;
  const lngLabel = `${Math.abs(coords.lng).toFixed(4)}° ${coords.lng >= 0 ? "E" : "W"}`;
  return {
    primaryText: FALLBACK_PIN_LABEL,
    secondaryText: `${latLabel}, ${lngLabel}`,
    formatted: `${FALLBACK_PIN_LABEL} (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
    coords,
    isFallback: true,
  };
}

function isValidCachedSuggestions(
  value: unknown,
): value is HomeServiceAutocompleteResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.suggestions)) return false;
  return candidate.suggestions.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const item = entry as Record<string, unknown>;
    return (
      typeof item.id === "string" &&
      typeof item.primaryText === "string" &&
      typeof item.secondaryText === "string" &&
      typeof item.formatted === "string" &&
      isValidLatLng(item.coords)
    );
  });
}

function isValidCachedReverse(value: unknown): value is CachedReverseAddress {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.primaryText === "string" &&
    candidate.primaryText.length > 0 &&
    typeof candidate.secondaryText === "string" &&
    typeof candidate.formatted === "string" &&
    candidate.formatted.length > 0
  );
}

export async function handleHomeServiceAutocomplete(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  if (request.method !== "GET") {
    return homeServiceJsonResponse<HomeServiceRouteErrorResponse>(
      { error: HOME_SERVICE_WORKER_ERRORS.methodNotAllowed },
      405,
    );
  }

  const reqUrl = new URL(request.url);
  const rawQuery = (reqUrl.searchParams.get("q") ?? "").trim();

  if (rawQuery.length < MIN_QUERY_LENGTH || rawQuery.length > MAX_QUERY_LENGTH) {
    return homeServiceJsonResponse<HomeServiceAutocompleteResponse>(
      { suggestions: [] },
      200,
      { cacheStatus: "BYPASS" },
    );
  }

  const normalizedQuery = rawQuery.toLowerCase().replace(/\s+/g, " ");
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = buildCacheKey(
    request.url,
    "/__cache/home-service/autocomplete",
    { q: normalizedQuery },
  );

  if (cache) {
    try {
      const cachedRes = await cache.match(cacheKey);
      if (cachedRes) {
        const cachedData: unknown = await cachedRes.json();
        if (isValidCachedSuggestions(cachedData)) {
          return homeServiceJsonResponse(cachedData, 200, {
            cacheStatus: "HIT",
          });
        }
      }
    } catch (err) {
      console.warn("Autocomplete edge cache read failed:", err);
    }
  }

  const allowed = await checkRateLimit({
    limiter: env.HOME_SERVICE_AUTOCOMPLETE_LIMITER,
    key: `autocomplete:${getRateLimitClientKey(request)}`,
    fallbackLimit: HOME_SERVICE_RATE_LIMITS.autocompletePerMin,
    fallbackWindowMs: HOME_SERVICE_RATE_LIMITS.windowMs,
  });

  if (!allowed) {
    return homeServiceJsonResponse<HomeServiceRouteErrorResponse>(
      {
        error: HOME_SERVICE_WORKER_ERRORS.rateLimitedSearch,
        code: "RATE_LIMITED",
      },
      429,
      {
        cacheStatus: "BYPASS",
        rateLimited: true,
        retryAfterSeconds: HOME_SERVICE_RATE_LIMITS.windowSeconds,
      },
    );
  }

  const apiKey = env.GEOAPIFY_API_KEY?.trim();
  if (!apiKey) {
    console.warn("GEOAPIFY_API_KEY is not configured; returning empty autocomplete");
    return homeServiceJsonResponse<HomeServiceAutocompleteResponse>(
      { suggestions: [] },
      200,
      { cacheStatus: "BYPASS" },
    );
  }

  const upstreamUrl = new URL(GEOAPIFY_AUTOCOMPLETE_ENDPOINT);
  upstreamUrl.searchParams.set("text", rawQuery);
  upstreamUrl.searchParams.set(
    "filter",
    `rect:${BOHOL_BOUNDS.west},${BOHOL_BOUNDS.south},${BOHOL_BOUNDS.east},${BOHOL_BOUNDS.north}`,
  );
  upstreamUrl.searchParams.set(
    "bias",
    `proximity:${SHOP_COORDS.lng},${SHOP_COORDS.lat}`,
  );
  upstreamUrl.searchParams.set("limit", String(AUTOCOMPLETE_UPSTREAM_LIMIT));
  upstreamUrl.searchParams.set("lang", "en");
  upstreamUrl.searchParams.set("format", "json");
  upstreamUrl.searchParams.set("apiKey", apiKey);

  let response: Response;
  try {
    response = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(GEOCODE_FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    console.warn(`Geoapify Autocomplete failed (${message})`);
    return homeServiceJsonResponse<HomeServiceAutocompleteResponse>(
      { suggestions: [] },
      200,
      { cacheStatus: "BYPASS" },
    );
  }

  if (!response.ok) {
    console.warn(`Geoapify Autocomplete returned HTTP ${response.status}`);
    return homeServiceJsonResponse<HomeServiceAutocompleteResponse>(
      { suggestions: [] },
      200,
      { cacheStatus: "BYPASS" },
    );
  }

  let data: GeoapifyGeocodeResponse;
  try {
    data = (await response.json()) as GeoapifyGeocodeResponse;
  } catch {
    console.warn("Failed to parse Geoapify Autocomplete response");
    return homeServiceJsonResponse<HomeServiceAutocompleteResponse>(
      { suggestions: [] },
      200,
      { cacheStatus: "BYPASS" },
    );
  }

  const seen = new Set<string>();
  const suggestions: HomeServicePlaceSuggestion[] = [];

  for (const item of data.results ?? []) {
    if (suggestions.length >= MAX_SUGGESTIONS) break;
    if (typeof item.lat !== "number" || typeof item.lon !== "number") continue;

    const coords: LatLng = { lat: item.lat, lng: item.lon };
    if (!isWithinBohol(coords)) continue;

    const parts = formatAddressParts(item);
    if (!parts) continue;

    const dedupeKey = `${parts.formatted.toLowerCase()}|${coords.lat.toFixed(HOME_SERVICE_CACHE_COORD_DECIMALS)},${coords.lng.toFixed(HOME_SERVICE_CACHE_COORD_DECIMALS)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    suggestions.push({
      id:
        item.place_id?.trim() ||
        `${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}-${suggestions.length}`,
      primaryText: parts.primaryText,
      secondaryText: parts.secondaryText,
      formatted: parts.formatted,
      coords,
    });
  }

  const payload: HomeServiceAutocompleteResponse = { suggestions };

  if (cache) {
    const responseToCache = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${AUTOCOMPLETE_CACHE_TTL_SECONDS}`,
      },
    });
    ctx.waitUntil(
      cache.put(cacheKey, responseToCache).catch((err) => {
        console.warn("Autocomplete edge cache write failed:", err);
      }),
    );
  }

  return homeServiceJsonResponse(payload, 200, { cacheStatus: "MISS" });
}

export async function handleHomeServiceReverseGeocode(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  if (request.method !== "GET") {
    return homeServiceJsonResponse<HomeServiceRouteErrorResponse>(
      { error: HOME_SERVICE_WORKER_ERRORS.methodNotAllowed },
      405,
    );
  }

  const reqUrl = new URL(request.url);
  const rawLat = reqUrl.searchParams.get("lat");
  const rawLng = reqUrl.searchParams.get("lng");

  if (
    rawLat === null ||
    rawLng === null ||
    rawLat.trim() === "" ||
    rawLng.trim() === ""
  ) {
    return homeServiceJsonResponse<HomeServiceRouteErrorResponse>(
      {
        error: "Please provide valid latitude and longitude parameters.",
        code: "INVALID_COORDINATES",
      },
      400,
    );
  }

  const coords: LatLng = {
    lat: Number(rawLat),
    lng: Number(rawLng),
  };

  if (!isValidLatLng(coords)) {
    return homeServiceJsonResponse<HomeServiceRouteErrorResponse>(
      {
        error: "Please provide valid latitude and longitude parameters.",
        code: "INVALID_COORDINATES",
      },
      400,
    );
  }

  if (!isWithinBohol(coords)) {
    return homeServiceJsonResponse<HomeServiceRouteErrorResponse>(
      {
        error: HOME_SERVICE_WORKER_ERRORS.outOfBohol,
        code: "OUT_OF_SERVICE_AREA",
      },
      422,
    );
  }

  const quantized: LatLng = {
    lat: quantizeCoord(coords.lat, HOME_SERVICE_CACHE_COORD_DECIMALS),
    lng: quantizeCoord(coords.lng, HOME_SERVICE_CACHE_COORD_DECIMALS),
  };

  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = buildCacheKey(
    request.url,
    "/__cache/home-service/reverse",
    {
      c: `${quantized.lat.toFixed(HOME_SERVICE_CACHE_COORD_DECIMALS)},${quantized.lng.toFixed(HOME_SERVICE_CACHE_COORD_DECIMALS)}`,
    },
  );

  if (cache) {
    try {
      const cachedRes = await cache.match(cacheKey);
      if (cachedRes) {
        const cachedData: unknown = await cachedRes.json();
        if (isValidCachedReverse(cachedData)) {
          return homeServiceJsonResponse<HomeServiceReverseGeocodeResponse>(
            {
              ...cachedData,
              coords,
              isFallback: false,
            },
            200,
            { cacheStatus: "HIT" },
          );
        }
      }
    } catch (err) {
      console.warn("Reverse geocode edge cache read failed:", err);
    }
  }

  const allowed = await checkRateLimit({
    limiter: env.HOME_SERVICE_GEO_LIMITER,
    key: `reverse:${getRateLimitClientKey(request)}`,
    fallbackLimit: HOME_SERVICE_RATE_LIMITS.reversePerMin,
    fallbackWindowMs: HOME_SERVICE_RATE_LIMITS.windowMs,
  });

  if (!allowed) {
    return homeServiceJsonResponse(buildFallbackReverseResponse(coords), 200, {
      cacheStatus: "BYPASS",
      rateLimited: true,
    });
  }

  const apiKey = env.GEOAPIFY_API_KEY?.trim();
  if (!apiKey) {
    console.warn("GEOAPIFY_API_KEY is not configured; using fallback reverse address");
    return homeServiceJsonResponse(buildFallbackReverseResponse(coords), 200, {
      cacheStatus: "BYPASS",
    });
  }

  const upstreamUrl = new URL(GEOAPIFY_REVERSE_ENDPOINT);
  upstreamUrl.searchParams.set("lat", String(quantized.lat));
  upstreamUrl.searchParams.set("lon", String(quantized.lng));
  upstreamUrl.searchParams.set("lang", "en");
  upstreamUrl.searchParams.set("format", "json");
  upstreamUrl.searchParams.set("apiKey", apiKey);

  let response: Response;
  try {
    response = await fetch(upstreamUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(GEOCODE_FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    console.warn(`Geoapify Reverse Geocode failed (${message})`);
    return homeServiceJsonResponse(buildFallbackReverseResponse(coords), 200, {
      cacheStatus: "BYPASS",
    });
  }

  if (!response.ok) {
    console.warn(`Geoapify Reverse Geocode returned HTTP ${response.status}`);
    return homeServiceJsonResponse(buildFallbackReverseResponse(coords), 200, {
      cacheStatus: "BYPASS",
    });
  }

  let data: GeoapifyGeocodeResponse;
  try {
    data = (await response.json()) as GeoapifyGeocodeResponse;
  } catch {
    console.warn("Failed to parse Geoapify Reverse Geocode response");
    return homeServiceJsonResponse(buildFallbackReverseResponse(coords), 200, {
      cacheStatus: "BYPASS",
    });
  }

  const first = data.results?.[0];
  const parts = first ? formatAddressParts(first) : null;
  if (!parts) {
    return homeServiceJsonResponse(buildFallbackReverseResponse(coords), 200, {
      cacheStatus: "BYPASS",
    });
  }

  if (cache) {
    const responseToCache = new Response(JSON.stringify(parts), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${REVERSE_CACHE_TTL_SECONDS}`,
      },
    });
    ctx.waitUntil(
      cache.put(cacheKey, responseToCache).catch((err) => {
        console.warn("Reverse geocode edge cache write failed:", err);
      }),
    );
  }

  return homeServiceJsonResponse<HomeServiceReverseGeocodeResponse>(
    {
      ...parts,
      coords,
      isFallback: false,
    },
    200,
    { cacheStatus: "MISS" },
  );
}
