import { useCallback, useEffect, useRef, useState } from "react";
import {
  FALLBACK_PIN_LABEL,
  isWithinBohol,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import { HOME_SERVICE_COPY } from "../constants/homeService";
import {
  fetchReverseGeocode,
  fetchRouteEstimate,
} from "../services/homeServiceApi";

export type SelectedPlaceInfo = {
  primaryText: string;
  secondaryText: string;
  formatted: string;
  isFallback?: boolean;
};

type UseHomeServiceEstimateOptions = {
  onRouteLoaded?: () => void;
  onPlaceResolved?: (place: SelectedPlaceInfo) => void;
};

type SelectDestinationOptions = {
  presetPlace?: SelectedPlaceInfo;
};

export function useHomeServiceEstimate({
  onRouteLoaded,
  onPlaceResolved,
}: UseHomeServiceEstimateOptions = {}) {
  const [selectedCoords, setSelectedCoords] = useState<LatLng | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<SelectedPlaceInfo | null>(
    null,
  );
  const [routeData, setRouteData] = useState<HomeServiceRouteResponse | null>(
    null,
  );
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [outOfBoundsMessage, setOutOfBoundsMessage] = useState<string | null>(
    null,
  );
  const [routeError, setRouteError] = useState<string | null>(null);

  const routeAbortRef = useRef<AbortController | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const onRouteLoadedRef = useRef(onRouteLoaded);
  const onPlaceResolvedRef = useRef(onPlaceResolved);

  useEffect(() => {
    onRouteLoadedRef.current = onRouteLoaded;
    onPlaceResolvedRef.current = onPlaceResolved;
  }, [onRouteLoaded, onPlaceResolved]);

  useEffect(() => {
    return () => {
      routeAbortRef.current?.abort();
      reverseAbortRef.current?.abort();
    };
  }, []);

  const loadRouteEstimate = useCallback(async (coords: LatLng) => {
    routeAbortRef.current?.abort();
    const controller = new AbortController();
    routeAbortRef.current = controller;

    setLoadingRoute(true);
    setRouteError(null);

    try {
      const result = await fetchRouteEstimate(coords, controller.signal);
      if (controller.signal.aborted) return;

      if (result.status === "out_of_service_area") {
        setOutOfBoundsMessage(result.message);
        return;
      }

      if (result.status === "error") {
        setRouteError(result.message);
        return;
      }

      setRouteData(result.data);
      onRouteLoadedRef.current?.();
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setRouteError(HOME_SERVICE_COPY.routeNetworkError);
    } finally {
      if (!controller.signal.aborted) {
        setLoadingRoute(false);
      }
    }
  }, []);

  const loadReverseGeocode = useCallback(async (coords: LatLng) => {
    reverseAbortRef.current?.abort();
    const controller = new AbortController();
    reverseAbortRef.current = controller;

    setLoadingAddress(true);

    try {
      const data = await fetchReverseGeocode(coords, controller.signal);
      if (controller.signal.aborted) return;

      const resolved: SelectedPlaceInfo = {
        primaryText: data.primaryText,
        secondaryText: data.secondaryText,
        formatted: data.formatted,
        isFallback: data.isFallback,
      };
      setSelectedPlace(resolved);
      onPlaceResolvedRef.current?.(resolved);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setSelectedPlace({
        primaryText: FALLBACK_PIN_LABEL,
        secondaryText: `${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(4)}° E`,
        formatted: `${FALLBACK_PIN_LABEL} (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
        isFallback: true,
      });
    } finally {
      if (!controller.signal.aborted) {
        setLoadingAddress(false);
      }
    }
  }, []);

  const selectDestination = useCallback(
    (coords: LatLng, options?: SelectDestinationOptions): boolean => {
      if (!isWithinBohol(coords)) {
        setOutOfBoundsMessage(HOME_SERVICE_COPY.outOfBohol);
        return false;
      }

      setOutOfBoundsMessage(null);
      setRouteError(null);
      setSelectedCoords(coords);

      if (options?.presetPlace) {
        reverseAbortRef.current?.abort();
        setLoadingAddress(false);
        setSelectedPlace(options.presetPlace);
      } else {
        setSelectedPlace(null);
        void loadReverseGeocode(coords);
      }

      void loadRouteEstimate(coords);
      return true;
    },
    [loadReverseGeocode, loadRouteEstimate],
  );

  const retryRoute = useCallback(() => {
    if (!selectedCoords) return;
    void loadRouteEstimate(selectedCoords);
  }, [selectedCoords, loadRouteEstimate]);

  const clearEstimate = useCallback(() => {
    routeAbortRef.current?.abort();
    reverseAbortRef.current?.abort();
    setSelectedCoords(null);
    setSelectedPlace(null);
    setRouteData(null);
    setLoadingRoute(false);
    setLoadingAddress(false);
    setOutOfBoundsMessage(null);
    setRouteError(null);
  }, []);

  const clearOutOfBounds = useCallback(() => {
    setOutOfBoundsMessage(null);
  }, []);

  return {
    selectedCoords,
    selectedPlace,
    routeData,
    loadingRoute,
    loadingAddress,
    outOfBoundsMessage,
    routeError,
    selectDestination,
    retryRoute,
    clearEstimate,
    clearOutOfBounds,
  };
}
