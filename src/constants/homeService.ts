export const HOME_SERVICE_COPY = {
  emptyPrompt: "Pin your location to calculate your estimated price.",
  outOfBohol:
    "Home service is currently available within road-accessible Bohol only.",
  searchPlaceholder: "Search location in Bohol",
  searchEmpty:
    "No Bohol locations matched. Try a nearby town or use the pin tool.",
  searchRateLimited:
    "Too many searches right now. Wait a moment or use the pin tool.",
  searchingLocations: "Searching Bohol locations…",
  findingAddress: "Finding address…",
  routeCalcError: "Could not calculate estimate. Try again.",
  routeNetworkError:
    "Network error while calculating route. Please try again.",
  fallbackRoutingUnavailable:
    "Live road routing is temporarily unavailable — showing an approximate distance estimate.",
  fallbackRateLimited:
    "High request volume — showing an approximate distance estimate. Try again in a minute for live road routing.",
  finalRateNote: "Final rate and availability are confirmed via DM.",
  pinHint: "Pin your location",
  geoUnsupported: "Location access is not supported in this browser.",
  geoOutsideBohol:
    "Your current location is outside Bohol. Search or drop a pin in Bohol instead.",
  geoDenied:
    "Location permission was denied. Search your area or use the pin tool instead.",
  geoUnavailable:
    "Could not detect your location. Try searching or pinning on the map.",
  mapInitError: "Unable to initialize the interactive map in this browser.",
  dragToPlacePin: "Drag map to place pin",
  outsideServiceArea: "Outside Bohol service area",
  atShopLabel: "At shop",
} as const;

export const HOME_SERVICE_TOOL_LABELS = {
  dropPin: "Drop pin",
  adjustPin: "Adjust pin",
  useMyLocation: "Use my location",
  recenter: "Recenter on Bohol",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
} as const;

export const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10_000,
  maximumAge: 60_000,
};

export const HOME_SERVICE_SEARCH_CONFIG = {
  debounceMs: 350,
  minChars: 2,
} as const;
