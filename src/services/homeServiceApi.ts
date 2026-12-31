import {
  HOME_SERVICE_API,
  type HomeServiceAutocompleteResponse,
  type HomeServicePlaceSuggestion,
  type HomeServiceReverseGeocodeResponse,
  type HomeServiceRouteErrorResponse,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import { HOME_SERVICE_COPY } from "../constants/homeService";

export type RouteEstimateResult =
  | { status: "ok"; data: HomeServiceRouteResponse }
  | { status: "out_of_service_area"; message: string }
  | { status: "error"; message: string };

export type PlaceAutocompleteResult =
  | { status: "ok"; suggestions: HomeServicePlaceSuggestion[] }
  | { status: "rate_limited" };

export async function fetchRouteEstimate(
  coords: LatLng,
  signal?: AbortSignal,
): Promise<RouteEstimateResult> {
  const response = await fetch(HOME_SERVICE_API.route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat: coords.lat, lng: coords.lng }),
    signal,
  });

  const payload = (await response.json().catch(() => ({}))) as
    | HomeServiceRouteResponse
    | HomeServiceRouteErrorResponse;

  if (!response.ok) {
    const errPayload = payload as HomeServiceRouteErrorResponse;
    if (errPayload.code === "OUT_OF_SERVICE_AREA") {
      return {
        status: "out_of_service_area",
        message: errPayload.error || HOME_SERVICE_COPY.outOfBohol,
      };
    }
    return {
      status: "error",
      message: errPayload.error || HOME_SERVICE_COPY.routeCalcError,
    };
  }

  return { status: "ok", data: payload as HomeServiceRouteResponse };
}

export async function fetchReverseGeocode(
  coords: LatLng,
  signal?: AbortSignal,
): Promise<HomeServiceReverseGeocodeResponse> {
  const response = await fetch(
    `${HOME_SERVICE_API.reverse}?lat=${encodeURIComponent(coords.lat)}&lng=${encodeURIComponent(coords.lng)}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as HomeServiceReverseGeocodeResponse;
}

export async function fetchPlaceSuggestions(
  query: string,
  signal?: AbortSignal,
): Promise<PlaceAutocompleteResult> {
  const response = await fetch(
    `${HOME_SERVICE_API.autocomplete}?q=${encodeURIComponent(query)}`,
    { signal },
  );

  if (response.status === 429) {
    return { status: "rate_limited" };
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as HomeServiceAutocompleteResponse;
  const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];

  return { status: "ok", suggestions };
}
