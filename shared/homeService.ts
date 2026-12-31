export type LatLng = {
  lat: number;
  lng: number;
};

/** GeoJSON `[lng, lat]` coordinate tuple (native to MapLibre GL JS). */
export type LngLatTuple = [lng: number, lat: number];

export type LatLngBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type HomeServicePricingConfig = {
  /** All-in base price in PHP (standard haircut + travel up to includedKm). */
  basePricePhp: number;
  /** Driving distance included in the base price (km). */
  includedKm: number;
  /** Extra charge in PHP per km beyond includedKm. */
  ratePerExtraKmPhp: number;
  /** Nearest PHP increment to round the estimated total to. */
  roundingIncrementPhp: number;
  /** Road circuity multiplier applied to straight-line Haversine distance on fallback. */
  fallbackRoadFactor: number;
  /** Average rural/town driving speed (km/h) used to estimate fallback travel time. */
  fallbackAvgSpeedKmh: number;
};

export type HomeServicePriceBreakdown = {
  /** Driving distance in km, rounded to 1 decimal place. */
  distanceKm: number;
  /** Distance covered by the base price (km). */
  includedKm: number;
  /** Billable distance beyond includedKm (km, 1 decimal place). */
  extraKm: number;
  /** All-in base price in PHP (standard haircut + included distance). */
  basePricePhp: number;
  /** Extra distance portion in PHP (equals totalPhp - basePricePhp so line items sum cleanly). */
  extraDistanceFeePhp: number;
  /** Final estimated total in PHP, rounded to roundingIncrementPhp. */
  totalPhp: number;
};

export type HomeServiceRouteSource =
  | "geoapify"
  | "haversine_fallback"
  | "at_shop";

export type HomeServiceRouteRequest = LatLng;

export type HomeServiceRouteResponse = {
  origin: LatLng;
  destination: LatLng;
  distanceMeters: number;
  durationSeconds: number;
  /** Driving route path as GeoJSON `[lng, lat]` pairs; null when using fallback or at_shop. */
  routeCoordinates: LngLatTuple[] | null;
  source: HomeServiceRouteSource;
  cached: boolean;
  rateLimited?: boolean;
  pricing: HomeServicePriceBreakdown;
};

export type HomeServiceRouteErrorCode =
  | "INVALID_COORDINATES"
  | "OUT_OF_SERVICE_AREA"
  | "RATE_LIMITED";

export type HomeServiceRouteErrorResponse = {
  error: string;
  code?: HomeServiceRouteErrorCode;
};

export type HomeServicePlaceSuggestion = {
  id: string;
  primaryText: string;
  secondaryText: string;
  formatted: string;
  coords: LatLng;
};

export type HomeServiceAutocompleteResponse = {
  suggestions: HomeServicePlaceSuggestion[];
};

export type HomeServiceReverseGeocodeResponse = {
  primaryText: string;
  secondaryText: string;
  formatted: string;
  coords: LatLng;
  isFallback: boolean;
};

/**
 * CORTEssentials barbershop coordinates (Carmen, Bohol),
 * matching the embedded Google Maps pin in src/constants/links.ts.
 */
export const SHOP_COORDS: LatLng = {
  lat: 9.8067813,
  lng: 124.1630861,
};

export const SHOP_NAME = "CORTEssentials";
export const SHOP_AREA_LABEL = "Carmen, Bohol";
export const FALLBACK_PIN_LABEL = "Pinned location in Bohol";

export const HOME_SERVICE_API = {
  route: "/api/home-service/route",
  autocomplete: "/api/home-service/autocomplete",
  reverse: "/api/home-service/reverse",
} as const;

/**
 * Placeholder home service rates — update once exact rates are confirmed with the barber.
 * Base price covers a standard haircut plus travel up to `includedKm`.
 */
export const HOME_SERVICE_PRICING: HomeServicePricingConfig = {
  basePricePhp: 180,
  includedKm: 2,
  ratePerExtraKmPhp: 15,
  roundingIncrementPhp: 5,
  fallbackRoadFactor: 1.35,
  fallbackAvgSpeedKmh: 38,
};

/**
 * Straight-line distance threshold (meters) within which a destination is
 * treated as being at the shop without calling the routing API.
 */
export const SAME_LOCATION_THRESHOLD_METERS = 25;

/**
 * Bounding box for road-accessible Bohol (mainland + bridged Panglao,
 * Sandingan, and Pangangan islands). Compatible with MapLibre & Geoapify bounds.
 */
export const BOHOL_BOUNDS: LatLngBounds = {
  north: 10.17,
  south: 9.53,
  east: 124.61,
  west: 123.72,
};

/**
 * Clockwise coastal envelope of road-accessible Bohol:
 * Bohol mainland + bridged Panglao Island (Dauis/Panglao) + causeway-connected
 * Sandingan (Loon) and Pangangan (Calape) islands, with a small coastal buffer
 * while excluding Cebu, Siquijor, Leyte, and ferry-only offshore islands
 * (Balicasag, Pamilacan, Cabilao, President Carlos P. Garcia / Lapinig, Banacon).
 */
export const BOHOL_POLYGON: readonly LatLng[] = [
  // Panglao Island (SW -> NW -> Tagbilaran Strait)
  { lat: 9.535, lng: 123.72 },
  { lat: 9.598, lng: 123.722 },
  { lat: 9.635, lng: 123.805 },
  { lat: 9.655, lng: 123.84 },

  // West coast (Cortes -> Maribojoc -> Loon -> Sandingan -> Pangangan/Calape -> Tubigon)
  { lat: 9.71, lng: 123.835 },
  { lat: 9.732, lng: 123.79 },
  { lat: 9.795, lng: 123.77 },
  { lat: 9.858, lng: 123.788 },
  { lat: 9.912, lng: 123.818 },
  { lat: 9.948, lng: 123.92 },
  { lat: 9.968, lng: 123.968 },

  // Northwest & North coast (Clarin -> Inabanga -> Buenavista -> Getafe -> Talibon -> Bien Unido)
  { lat: 10.005, lng: 124.045 },
  { lat: 10.105, lng: 124.095 },
  { lat: 10.165, lng: 124.148 },
  { lat: 10.168, lng: 124.335 },
  { lat: 10.155, lng: 124.405 },

  // Northeast & East coast (Ubay / Tapal -> Mabini -> Candijay -> Anda Peninsula)
  { lat: 10.082, lng: 124.5 },
  { lat: 10.068, lng: 124.522 },
  { lat: 10.05, lng: 124.528 },
  { lat: 9.995, lng: 124.555 },
  { lat: 9.895, lng: 124.585 },
  { lat: 9.845, lng: 124.578 },
  { lat: 9.785, lng: 124.602 },
  { lat: 9.73, lng: 124.595 },

  // South coast (Guindulman -> Duero -> Jagna -> Garcia Hernandez -> Valencia -> Dimiao -> Lila -> Loay -> Alburquerque -> Baclayon -> Panglao)
  { lat: 9.715, lng: 124.48 },
  { lat: 9.675, lng: 124.415 },
  { lat: 9.638, lng: 124.38 },
  { lat: 9.63, lng: 124.285 },
  { lat: 9.598, lng: 124.205 },
  { lat: 9.585, lng: 124.135 },
  { lat: 9.58, lng: 124.01 },
  { lat: 9.592, lng: 123.945 },
  { lat: 9.598, lng: 123.9 },
  { lat: 9.555, lng: 123.855 },
  { lat: 9.532, lng: 123.775 },
];

const EARTH_RADIUS_METERS = 6_371_000;
const EDGE_EPSILON = 1e-10;

export function isValidLatLng(value: unknown): value is LatLng {
  if (!value || typeof value !== "object") return false;
  const { lat, lng } = value as Record<string, unknown>;
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function isWithinBounds(
  point: LatLng,
  bounds: LatLngBounds = BOHOL_BOUNDS,
): boolean {
  return (
    point.lat >= bounds.south &&
    point.lat <= bounds.north &&
    point.lng >= bounds.west &&
    point.lng <= bounds.east
  );
}

function isPointOnSegment(point: LatLng, a: LatLng, b: LatLng): boolean {
  const cross =
    (point.lat - a.lat) * (b.lng - a.lng) -
    (point.lng - a.lng) * (b.lat - a.lat);
  if (Math.abs(cross) > EDGE_EPSILON) return false;

  const minLat = Math.min(a.lat, b.lat) - EDGE_EPSILON;
  const maxLat = Math.max(a.lat, b.lat) + EDGE_EPSILON;
  const minLng = Math.min(a.lng, b.lng) - EDGE_EPSILON;
  const maxLng = Math.max(a.lng, b.lng) + EDGE_EPSILON;

  return (
    point.lat >= minLat &&
    point.lat <= maxLat &&
    point.lng >= minLng &&
    point.lng <= maxLng
  );
}

/**
 * Ray-casting point-in-polygon check (inclusive of vertices and edges).
 */
export function isPointInPolygon(
  point: LatLng,
  polygon: readonly LatLng[],
): boolean {
  if (polygon.length < 3) return false;

  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];

    if (isPointOnSegment(point, a, b)) return true;

    const intersects =
      a.lat > point.lat !== b.lat > point.lat &&
      point.lng <
        ((b.lng - a.lng) * (point.lat - a.lat)) / (b.lat - a.lat) + a.lng;

    if (intersects) inside = !inside;
  }

  return inside;
}

/**
 * Returns true if the coordinates fall within road-accessible Bohol.
 */
export function isWithinBohol(point: LatLng): boolean {
  if (!isValidLatLng(point)) return false;
  if (!isWithinBounds(point, BOHOL_BOUNDS)) return false;
  return isPointInPolygon(point, BOHOL_POLYGON);
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Great-circle (straight-line) distance between two coordinates in meters.
 */
export function haversineDistanceMeters(from: LatLng, to: LatLng): number {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const h =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Estimates road distance and travel duration from straight-line Haversine distance
 * when the routing API is unavailable or unconfigured.
 */
export function estimateFallbackRoute(
  destination: LatLng,
  origin: LatLng = SHOP_COORDS,
  config: HomeServicePricingConfig = HOME_SERVICE_PRICING,
): { distanceMeters: number; durationSeconds: number } {
  const straightMeters = haversineDistanceMeters(origin, destination);
  if (straightMeters < SAME_LOCATION_THRESHOLD_METERS) {
    return { distanceMeters: 0, durationSeconds: 0 };
  }

  const distanceMeters = Math.round(straightMeters * config.fallbackRoadFactor);
  const durationSeconds = Math.max(
    60,
    Math.round((distanceMeters / 1000 / config.fallbackAvgSpeedKmh) * 3600),
  );

  return { distanceMeters, durationSeconds };
}

/**
 * Computes the itemized home service price estimate from a driving distance in meters.
 * Rounds the total to the nearest `roundingIncrementPhp` (default ₱5) and aligns
 * `extraDistanceFeePhp` so `basePricePhp + extraDistanceFeePhp === totalPhp`.
 */
export function calculateHomeServicePrice(
  distanceMeters: number,
  config: HomeServicePricingConfig = HOME_SERVICE_PRICING,
): HomeServicePriceBreakdown {
  const safeMeters =
    Number.isFinite(distanceMeters) && distanceMeters > 0 ? distanceMeters : 0;

  const distanceKm = Math.round((safeMeters / 1000) * 10) / 10;
  const extraKm =
    Math.round(Math.max(0, distanceKm - config.includedKm) * 10) / 10;

  const rawTotal = config.basePricePhp + extraKm * config.ratePerExtraKmPhp;
  const increment =
    config.roundingIncrementPhp > 0 ? config.roundingIncrementPhp : 1;
  const totalPhp = Math.round(rawTotal / increment) * increment;
  const extraDistanceFeePhp = Math.max(0, totalPhp - config.basePricePhp);

  return {
    distanceKm,
    includedKm: config.includedKm,
    extraKm,
    basePricePhp: config.basePricePhp,
    extraDistanceFeePhp,
    totalPhp,
  };
}

/**
 * Quantizes a coordinate to a fixed number of decimal places (default 4 ≈ 11 m),
 * avoiding negative-zero artifacts.
 */
export function quantizeCoord(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Formats a travel duration in seconds into a concise human-readable label.
 */
export function formatTravelDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "< 1 min";
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 1) return "< 1 min";
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  const hourLabel = hours === 1 ? "hr" : "hrs";
  return remMinutes === 0
    ? `${hours} ${hourLabel}`
    : `${hours} ${hourLabel} ${remMinutes} min`;
}

/**
 * Builds a shareable Google Maps pin link for a given coordinate.
 */
export function buildGoogleMapsPinUrl(coords: LatLng): string {
  return `https://www.google.com/maps?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
}
