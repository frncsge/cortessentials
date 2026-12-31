import {
  BOHOL_BOUNDS,
  SHOP_AREA_LABEL,
  SHOP_COORDS,
  SHOP_NAME,
  type LatLng,
  type LngLatTuple,
} from "../../shared/homeService";

export const OPENFREEMAP_POSITRON_STYLE_URL =
  "https://tiles.openfreemap.org/styles/positron";

const BOUNDS_PAN_PADDING_DEG = 0.1;

export const MAPLIBRE_MAX_BOUNDS: [[number, number], [number, number]] = [
  [
    BOHOL_BOUNDS.west - BOUNDS_PAN_PADDING_DEG,
    BOHOL_BOUNDS.south - BOUNDS_PAN_PADDING_DEG,
  ],
  [
    BOHOL_BOUNDS.east + BOUNDS_PAN_PADDING_DEG,
    BOHOL_BOUNDS.north + BOUNDS_PAN_PADDING_DEG,
  ],
];

export const DEFAULT_MAP_CENTER: [number, number] = [
  SHOP_COORDS.lng,
  SHOP_COORDS.lat,
];

export const DEFAULT_MAP_ZOOM = 10.2;
export const SELECTED_PLACE_ZOOM = 14.5;

export const MAP_ZOOM = {
  min: 8.5,
  max: 18,
  focusMin: 13.5,
  fitBoundsMax: 15.5,
} as const;

export const MAP_ANIMATION_MS = {
  zoom: 200,
  pan: 450,
  fitBounds: 550,
} as const;

export const MAP_ANIMATION_S = {
  pinHint: 0.18,
} as const;

export const ROUTE_STYLE = {
  casingColor: "#ffffff",
  casingWidth: 6.5,
  casingOpacity: 0.95,
  lineColor: "#000000",
  lineWidth: 3.5,
  fallbackColor: "#525252",
  fallbackWidth: 2.5,
  fallbackDashArray: [2.5, 2.5] as [number, number],
} as const;

export const FIT_BOUNDS_PADDING = {
  mobile: { top: 88, bottom: 320, left: 48, right: 48 },
  sm: { top: 88, bottom: 96, left: 320, right: 32 },
  md: { top: 104, bottom: 104, left: 368, right: 48 },
  xl: { top: 104, bottom: 104, left: 416, right: 48 },
} as const;

const MOBILE_MAX_BOTTOM_PADDING_RATIO = 0.44;
const MAP_BREAKPOINT_QUERIES = {
  sm: "(min-width: 640px)",
  md: "(min-width: 768px)",
  xl: "(min-width: 1280px)",
} as const;

export const HOME_SERVICE_ATTRIBUTION_LINKS = [
  { label: "© OpenStreetMap", href: "https://www.openstreetmap.org/copyright" },
  { label: "OpenFreeMap", href: "https://openfreemap.org" },
  { label: "Powered by Geoapify", href: "https://www.geoapify.com/" },
] as const;

export function getFitBoundsPadding() {
  if (typeof window === "undefined") {
    return FIT_BOUNDS_PADDING.mobile;
  }
  if (window.matchMedia(MAP_BREAKPOINT_QUERIES.xl).matches) {
    return FIT_BOUNDS_PADDING.xl;
  }
  if (window.matchMedia(MAP_BREAKPOINT_QUERIES.md).matches) {
    return FIT_BOUNDS_PADDING.md;
  }
  if (window.matchMedia(MAP_BREAKPOINT_QUERIES.sm).matches) {
    return FIT_BOUNDS_PADDING.sm;
  }
  return {
    ...FIT_BOUNDS_PADDING.mobile,
    bottom: Math.min(
      FIT_BOUNDS_PADDING.mobile.bottom,
      Math.round(window.innerHeight * MOBILE_MAX_BOTTOM_PADDING_RATIO),
    ),
  };
}

export const ROUTE_SOURCE_ID = "home-service-route-source";
export const ROUTE_CASING_LAYER_ID = "home-service-route-casing";
export const ROUTE_LINE_LAYER_ID = "home-service-route-line";
export const ROUTE_FALLBACK_LAYER_ID = "home-service-route-fallback";

export type RouteGeoJsonFeatureCollection = {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    properties: {
      fallback: boolean;
    };
    geometry: {
      type: "LineString";
      coordinates: LngLatTuple[];
    };
  }>;
};

export function buildEmptyRouteGeoJson(): RouteGeoJsonFeatureCollection {
  return {
    type: "FeatureCollection",
    features: [],
  };
}

export function buildRouteGeoJson(
  origin: LatLng,
  destination: LatLng | null,
  routeCoordinates: LngLatTuple[] | null,
  isFallback: boolean,
): RouteGeoJsonFeatureCollection {
  if (!destination) return buildEmptyRouteGeoJson();

  if (routeCoordinates && routeCoordinates.length >= 2) {
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { fallback: false },
          geometry: {
            type: "LineString",
            coordinates: routeCoordinates,
          },
        },
      ],
    };
  }

  if (isFallback) {
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { fallback: true },
          geometry: {
            type: "LineString",
            coordinates: [
              [origin.lng, origin.lat],
              [destination.lng, destination.lat],
            ],
          },
        },
      ],
    };
  }

  return buildEmptyRouteGeoJson();
}

export function computePointsBounds(
  points: LngLatTuple[],
): [[number, number], [number, number]] | null {
  if (points.length === 0) return null;

  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (const [lng, lat] of points) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  if (
    !Number.isFinite(minLng) ||
    !Number.isFinite(minLat) ||
    !Number.isFinite(maxLng) ||
    !Number.isFinite(maxLat)
  ) {
    return null;
  }

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

/**
 * Monochrome shop marker pinned at CORTEssentials (Carmen, Bohol).
 */
export function createShopPinElement(): HTMLDivElement {
  const wrapper = document.createElement("div");
  wrapper.className = "flex flex-col items-center pointer-events-none select-none";
  wrapper.setAttribute("aria-label", `${SHOP_NAME} shop in ${SHOP_AREA_LABEL}`);

  const label = document.createElement("span");
  label.className =
    "mb-1 rounded-full bg-dark px-2.5 py-0.5 text-[11px] font-medium tracking-tight text-light border border-light/80 shadow-sm whitespace-nowrap";
  label.textContent = SHOP_NAME;

  const dot = document.createElement("span");
  dot.className =
    "block h-3.5 w-3.5 rounded-full bg-dark border-2 border-light shadow-sm";

  wrapper.append(label, dot);
  return wrapper;
}

/**
 * High-contrast monochrome destination pin anchored at the tip (`anchor: "bottom"`).
 */
export function createDestinationPinElement(): HTMLDivElement {
  const wrapper = document.createElement("div");
  wrapper.className = "flex flex-col items-center pointer-events-none select-none";
  wrapper.setAttribute("aria-label", "Selected home service location");

  const head = document.createElement("div");
  head.className =
    "flex h-7 w-7 items-center justify-center rounded-full bg-dark border-2 border-light shadow-sm";

  const innerDot = document.createElement("span");
  innerDot.className = "block h-2 w-2 rounded-full bg-light";
  head.append(innerDot);

  const stem = document.createElement("span");
  stem.className = "block h-2.5 w-0.5 bg-dark -mt-0.5";

  const groundDot = document.createElement("span");
  groundDot.className = "block h-1.5 w-3 rounded-full bg-dark/25 -mt-0.5";

  wrapper.append(head, stem, groundDot);
  return wrapper;
}
