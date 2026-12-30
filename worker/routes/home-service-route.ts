import {
  HOME_SERVICE_PRICING,
  SAME_LOCATION_THRESHOLD_METERS,
  SHOP_COORDS,
  calculateHomeServicePrice,
  estimateFallbackRoute,
  haversineDistanceMeters,
  isValidLatLng,
  isWithinBohol,
  quantizeCoord,
  type HomeServiceRouteErrorResponse,
  type HomeServiceRouteResponse,
  type LatLng,
  type LngLatTuple,
} from "../../shared/homeService";
import type { Env } from "../env";

const GEOAPIFY_ROUTING_ENDPOINT = "https://api.geoapify.com/v1/routing";
const ROUTE_CACHE_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const ROUTE_CACHE_VERSION = "v1";
const CACHE_COORD_DECIMALS = 4;
const GEOMETRY_COORD_DECIMALS = 5;
const ROUTE_FETCH_TIMEOUT_MS = 8_000;

type CachedRouteData = {
  distanceMeters: number;
  durationSeconds: number;
  routeCoordinates: LngLatTuple[] | null;
};

type GeoapifyRoutingResponse = {
  features?: Array<{
    properties?: {
      distance?: number;
      time?: number;
    };
    geometry?:
      | {
          type?: "LineString";
          coordinates?: unknown[];
        }
      | {
          type?: "MultiLineString";
          coordinates?: unknown[][];
        };
  }>;
};

function isValidLngLatTuple(value: unknown): value is LngLatTuple {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    value[1] >= -90 &&
    value[1] <= 90
  );
}

function isValidCachedRouteData(value: unknown): value is CachedRouteData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  const coords = candidate.routeCoordinates;
  const validCoords =
    coords === null ||
    (Array.isArray(coords) && coords.every((pt) => isValidLngLatTuple(pt)));

  return (
    typeof candidate.distanceMeters === "number" &&
    Number.isFinite(candidate.distanceMeters) &&
    candidate.distanceMeters >= 0 &&
    typeof candidate.durationSeconds === "number" &&
    Number.isFinite(candidate.durationSeconds) &&
    candidate.durationSeconds >= 0 &&
    validCoords
  );
}

function normalizeGeoapifyGeometry(
  geometry: NonNullable<GeoapifyRoutingResponse["features"]>[number]["geometry"],
): LngLatTuple[] | null {
  if (!geometry || !Array.isArray(geometry.coordinates)) return null;

  const rawPoints: unknown[] =
    geometry.type === "MultiLineString"
      ? geometry.coordinates.flat()
      : geometry.type === "LineString"
        ? geometry.coordinates
        : [];

  const result: LngLatTuple[] = [];
  for (const point of rawPoints) {
    if (!isValidLngLatTuple(point)) continue;
    const lng = quantizeCoord(point[0], GEOMETRY_COORD_DECIMALS);
    const lat = quantizeCoord(point[1], GEOMETRY_COORD_DECIMALS);
    const prev = result[result.length - 1];
    if (prev && prev[0] === lng && prev[1] === lat) continue;
    result.push([lng, lat]);
  }

  return result.length >= 2 ? result : null;
}

function buildRouteCacheKey(
  requestUrl: string,
  origin: LatLng,
  destination: LatLng,
): Request {
  const url = new URL(requestUrl);
  url.pathname = "/__cache/home-service/route";
  url.search = new URLSearchParams({
    v: ROUTE_CACHE_VERSION,
    o: `${origin.lat.toFixed(CACHE_COORD_DECIMALS)},${origin.lng.toFixed(CACHE_COORD_DECIMALS)}`,
    d: `${destination.lat.toFixed(CACHE_COORD_DECIMALS)},${destination.lng.toFixed(CACHE_COORD_DECIMALS)}`,
  }).toString();
  url.hash = "";
  return new Request(url.toString(), { method: "GET" });
}

function jsonResponse(
  body: HomeServiceRouteResponse | HomeServiceRouteErrorResponse,
  status: number,
  cacheStatus?: "HIT" | "MISS" | "BYPASS",
): Response {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
  };
  if (cacheStatus) {
    headers["X-Home-Service-Cache"] = cacheStatus;
  }
  return Response.json(body, { status, headers });
}

async function fetchGeoapifyDrivingRoute(
  apiKey: string,
  origin: LatLng,
  destination: LatLng,
): Promise<CachedRouteData | null> {
  const url = new URL(GEOAPIFY_ROUTING_ENDPOINT);
  url.searchParams.set(
    "waypoints",
    `${origin.lat},${origin.lng}|${destination.lat},${destination.lng}`,
  );
  url.searchParams.set("mode", "drive");
  url.searchParams.set("avoid", "ferries");
  url.searchParams.set("format", "geojson");
  url.searchParams.set("apiKey", apiKey);

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(ROUTE_FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    console.warn(
      `Geoapify Routing API request failed (${message}); falling back to Haversine`,
    );
    return null;
  }

  if (!response.ok) {
    console.warn(
      `Geoapify Routing API returned HTTP ${response.status}; falling back to Haversine`,
    );
    return null;
  }

  let data: GeoapifyRoutingResponse;
  try {
    data = (await response.json()) as GeoapifyRoutingResponse;
  } catch {
    console.warn(
      "Failed to parse Geoapify Routing API response; falling back to Haversine",
    );
    return null;
  }

  const feature = data.features?.[0];
  const rawDistance = feature?.properties?.distance;
  if (
    !feature ||
    typeof rawDistance !== "number" ||
    !Number.isFinite(rawDistance) ||
    rawDistance < 0
  ) {
    console.warn(
      "Geoapify Routing API returned no usable route; falling back to Haversine",
    );
    return null;
  }

  const distanceMeters = Math.round(rawDistance);
  const rawTime = feature.properties?.time;
  const durationSeconds =
    typeof rawTime === "number" && Number.isFinite(rawTime) && rawTime >= 0
      ? Math.round(rawTime)
      : distanceMeters === 0
        ? 0
        : Math.max(
            60,
            Math.round(
              (distanceMeters / 1000 / HOME_SERVICE_PRICING.fallbackAvgSpeedKmh) *
                3600,
            ),
          );

  const routeCoordinates = normalizeGeoapifyGeometry(feature.geometry);

  return {
    distanceMeters,
    durationSeconds,
    routeCoordinates,
  };
}

export async function handleHomeServiceRoute(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse(
      { error: "Invalid request payload.", code: "INVALID_COORDINATES" },
      400,
    );
  }

  if (!isValidLatLng(rawBody)) {
    return jsonResponse(
      {
        error: "Please provide valid destination latitude and longitude.",
        code: "INVALID_COORDINATES",
      },
      400,
    );
  }

  const destination: LatLng = {
    lat: rawBody.lat,
    lng: rawBody.lng,
  };

  if (!isWithinBohol(destination)) {
    return jsonResponse(
      {
        error: "Home service is currently available within Bohol only.",
        code: "OUT_OF_SERVICE_AREA",
      },
      422,
    );
  }

  // Short-circuit destinations effectively at the shop without spending API credits.
  if (
    haversineDistanceMeters(SHOP_COORDS, destination) <
    SAME_LOCATION_THRESHOLD_METERS
  ) {
    return jsonResponse(
      {
        origin: SHOP_COORDS,
        destination,
        distanceMeters: 0,
        durationSeconds: 0,
        routeCoordinates: null,
        source: "at_shop",
        cached: false,
        pricing: calculateHomeServicePrice(0),
      },
      200,
      "BYPASS",
    );
  }

  const quantizedDestination: LatLng = {
    lat: quantizeCoord(destination.lat, CACHE_COORD_DECIMALS),
    lng: quantizeCoord(destination.lng, CACHE_COORD_DECIMALS),
  };

  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = buildRouteCacheKey(
    request.url,
    SHOP_COORDS,
    quantizedDestination,
  );

  // 1. Check 24-hour Cloudflare edge cache (keyed by 4-decimal quantized destination).
  if (cache) {
    try {
      const cachedResponse = await cache.match(cacheKey);
      if (cachedResponse) {
        const cachedData: unknown = await cachedResponse.json();
        if (isValidCachedRouteData(cachedData)) {
          return jsonResponse(
            {
              origin: SHOP_COORDS,
              destination,
              distanceMeters: cachedData.distanceMeters,
              durationSeconds: cachedData.durationSeconds,
              routeCoordinates: cachedData.routeCoordinates,
              source: "geoapify",
              cached: true,
              pricing: calculateHomeServicePrice(cachedData.distanceMeters),
            },
            200,
            "HIT",
          );
        }
      }
    } catch (err) {
      console.warn("Edge cache read failed:", err);
    }
  }

  // 2. Call Geoapify Routing API (free tier, drive mode, avoid ferries, GeoJSON geometry).
  const apiKey = env.GEOAPIFY_API_KEY?.trim();
  if (apiKey) {
    const route = await fetchGeoapifyDrivingRoute(
      apiKey,
      SHOP_COORDS,
      quantizedDestination,
    );

    if (route) {
      if (cache) {
        const responseToCache = new Response(JSON.stringify(route), {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${ROUTE_CACHE_TTL_SECONDS}`,
          },
        });
        ctx.waitUntil(
          cache.put(cacheKey, responseToCache).catch((err) => {
            console.warn("Edge cache write failed:", err);
          }),
        );
      }

      return jsonResponse(
        {
          origin: SHOP_COORDS,
          destination,
          distanceMeters: route.distanceMeters,
          durationSeconds: route.durationSeconds,
          routeCoordinates: route.routeCoordinates,
          source: "geoapify",
          cached: false,
          pricing: calculateHomeServicePrice(route.distanceMeters),
        },
        200,
        "MISS",
      );
    }
  } else {
    console.warn(
      "GEOAPIFY_API_KEY is not configured; using Haversine fallback",
    );
  }

  // 3. Graceful Haversine fallback (intentionally never edge-cached).
  const fallback = estimateFallbackRoute(destination, SHOP_COORDS);
  return jsonResponse(
    {
      origin: SHOP_COORDS,
      destination,
      distanceMeters: fallback.distanceMeters,
      durationSeconds: fallback.durationSeconds,
      routeCoordinates: null,
      source: "haversine_fallback",
      cached: false,
      pricing: calculateHomeServicePrice(fallback.distanceMeters),
    },
    200,
    "BYPASS",
  );
}
