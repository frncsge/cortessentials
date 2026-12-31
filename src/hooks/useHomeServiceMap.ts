import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import type {
  HomeServiceRouteResponse,
  LatLng,
  LngLatTuple,
} from "../../shared/homeService";
import { HOME_SERVICE_COPY } from "../constants/homeService";
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  MAPLIBRE_MAX_BOUNDS,
  MAP_ANIMATION_MS,
  MAP_ZOOM,
  OPENFREEMAP_POSITRON_STYLE_URL,
  ROUTE_CASING_LAYER_ID,
  ROUTE_FALLBACK_LAYER_ID,
  ROUTE_LINE_LAYER_ID,
  ROUTE_SOURCE_ID,
  ROUTE_STYLE,
  SELECTED_PLACE_ZOOM,
  buildEmptyRouteGeoJson,
  buildRouteGeoJson,
  computePointsBounds,
  createDestinationPinElement,
  createShopPinElement,
  getFitBoundsPadding,
} from "../utils/homeServiceMap";

setWorkerUrl(maplibreWorkerUrl);

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

type UseHomeServiceMapParams = {
  containerRef: RefObject<HTMLDivElement | null>;
  selectedCoords: LatLng | null;
  routeData: HomeServiceRouteResponse | null;
  isAdjustingPin: boolean;
  recenterNonce: number;
  focusNonce: number;
  onMapInteract?: () => void;
};

export function useHomeServiceMap({
  containerRef,
  selectedCoords,
  routeData,
  isAdjustingPin,
  recenterNonce,
  focusNonce,
  onMapInteract,
}: UseHomeServiceMapParams) {
  const mapRef = useRef<MapLibreMap | null>(null);
  const shopMarkerRef = useRef<MapLibreMarker | null>(null);
  const destinationMarkerRef = useRef<MapLibreMarker | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedCenter, setDraggedCenter] = useState<LatLng | null>(null);

  const isAdjustingPinRef = useRef(isAdjustingPin);
  const onMapInteractRef = useRef(onMapInteract);

  useEffect(() => {
    isAdjustingPinRef.current = isAdjustingPin;
  }, [isAdjustingPin]);

  useEffect(() => {
    onMapInteractRef.current = onMapInteract;
  }, [onMapInteract]);

  // Initialize MapLibre GL JS with OpenFreeMap Positron monochrome style
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: OPENFREEMAP_POSITRON_STYLE_URL,
        center: DEFAULT_MAP_CENTER,
        zoom: DEFAULT_MAP_ZOOM,
        minZoom: MAP_ZOOM.min,
        maxZoom: MAP_ZOOM.max,
        maxBounds: MAPLIBRE_MAX_BOUNDS,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch {
      queueMicrotask(() => {
        setMapError(HOME_SERVICE_COPY.mapInitError);
      });
      return;
    }

    map.touchZoomRotate.disableRotation();
    mapRef.current = map;

    map.on("load", () => {
      if (!map.getSource(ROUTE_SOURCE_ID)) {
        map.addSource(ROUTE_SOURCE_ID, {
          type: "geojson",
          data: buildEmptyRouteGeoJson(),
        });

        map.addLayer({
          id: ROUTE_CASING_LAYER_ID,
          type: "line",
          source: ROUTE_SOURCE_ID,
          filter: ["==", ["get", "fallback"], false],
          layout: {
            "line-cap": "round",
            "line-join": "round",
          },
          paint: {
            "line-color": ROUTE_STYLE.casingColor,
            "line-width": ROUTE_STYLE.casingWidth,
            "line-opacity": ROUTE_STYLE.casingOpacity,
          },
        });

        map.addLayer({
          id: ROUTE_LINE_LAYER_ID,
          type: "line",
          source: ROUTE_SOURCE_ID,
          filter: ["==", ["get", "fallback"], false],
          layout: {
            "line-cap": "round",
            "line-join": "round",
          },
          paint: {
            "line-color": ROUTE_STYLE.lineColor,
            "line-width": ROUTE_STYLE.lineWidth,
          },
        });

        map.addLayer({
          id: ROUTE_FALLBACK_LAYER_ID,
          type: "line",
          source: ROUTE_SOURCE_ID,
          filter: ["==", ["get", "fallback"], true],
          layout: {
            "line-cap": "round",
            "line-join": "round",
          },
          paint: {
            "line-color": ROUTE_STYLE.fallbackColor,
            "line-width": ROUTE_STYLE.fallbackWidth,
            "line-dasharray": ROUTE_STYLE.fallbackDashArray,
          },
        });
      }

      setMapReady(true);
    });

    map.on("click", () => {
      if (!isAdjustingPinRef.current) {
        onMapInteractRef.current?.();
      }
    });

    map.on("dragstart", () => {
      if (!isAdjustingPinRef.current) {
        onMapInteractRef.current?.();
      }
    });

    map.on("movestart", () => {
      if (isAdjustingPinRef.current) {
        setIsDragging(true);
      }
    });

    map.on("move", () => {
      if (!isAdjustingPinRef.current) return;
      const center = map.getCenter();
      setDraggedCenter({ lat: center.lat, lng: center.lng });
    });

    map.on("moveend", () => {
      setIsDragging(false);
      if (isAdjustingPinRef.current) {
        const center = map.getCenter();
        setDraggedCenter({ lat: center.lat, lng: center.lng });
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      shopMarkerRef.current?.remove();
      shopMarkerRef.current = null;
      destinationMarkerRef.current?.remove();
      destinationMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [containerRef]);

  // Sync crosshair coordinates to the current map center without moving/zooming the camera
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isAdjustingPin) return;

    const currentCenter = map.getCenter();
    queueMicrotask(() => {
      setDraggedCenter({ lat: currentCenter.lat, lng: currentCenter.lng });
    });
  }, [isAdjustingPin]);

  // Show shop origin marker only while an active driving route is displayed
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const shouldShowShopMarker =
      !isAdjustingPin &&
      selectedCoords !== null &&
      routeData !== null &&
      routeData.source !== "at_shop";

    if (!shouldShowShopMarker) {
      shopMarkerRef.current?.remove();
      shopMarkerRef.current = null;
      return;
    }

    const origin = routeData.origin;
    if (!shopMarkerRef.current) {
      shopMarkerRef.current = new MapLibreMarker({
        element: createShopPinElement(),
        anchor: "bottom",
      })
        .setLngLat([origin.lng, origin.lat])
        .addTo(map);
    } else {
      shopMarkerRef.current.setLngLat([origin.lng, origin.lat]);
    }
  }, [isAdjustingPin, selectedCoords, routeData]);

  // Sync destination pin marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!selectedCoords || isAdjustingPin) {
      destinationMarkerRef.current?.remove();
      destinationMarkerRef.current = null;
      return;
    }

    if (!destinationMarkerRef.current) {
      destinationMarkerRef.current = new MapLibreMarker({
        element: createDestinationPinElement(),
        anchor: "bottom",
      })
        .setLngLat([selectedCoords.lng, selectedCoords.lat])
        .addTo(map);
    } else {
      destinationMarkerRef.current.setLngLat([
        selectedCoords.lng,
        selectedCoords.lat,
      ]);
    }
  }, [selectedCoords, isAdjustingPin]);

  // Sync driving route line layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const source = map.getSource(ROUTE_SOURCE_ID) as
      | GeoJSONSource
      | undefined;
    if (!source) return;

    if (isAdjustingPin || !selectedCoords || !routeData) {
      source.setData(buildEmptyRouteGeoJson());
      return;
    }

    const isFallback = routeData.source === "haversine_fallback";
    const geojson = buildRouteGeoJson(
      routeData.origin,
      routeData.destination,
      routeData.routeCoordinates,
      isFallback,
    );
    source.setData(geojson);
  }, [mapReady, isAdjustingPin, selectedCoords, routeData]);

  // Fit bounds when a route arrives
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || isAdjustingPin || !routeData) return;

    const duration = prefersReducedMotion() ? 0 : MAP_ANIMATION_MS.fitBounds;

    if (routeData.source === "at_shop") {
      map.flyTo({
        center: [routeData.destination.lng, routeData.destination.lat],
        zoom: SELECTED_PLACE_ZOOM,
        duration,
      });
      return;
    }

    const points: LngLatTuple[] = [
      [routeData.origin.lng, routeData.origin.lat],
      [routeData.destination.lng, routeData.destination.lat],
      ...(routeData.routeCoordinates ?? []),
    ];

    const bounds = computePointsBounds(points);
    if (!bounds) return;

    map.fitBounds(bounds, {
      padding: getFitBoundsPadding(),
      maxZoom: MAP_ZOOM.fitBoundsMax,
      duration,
    });
  }, [mapReady, isAdjustingPin, routeData]);

  // Immediate camera pan when a destination is picked via Search / GPS before route finishes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || focusNonce === 0 || !selectedCoords || isAdjustingPin) return;

    map.flyTo({
      center: [selectedCoords.lng, selectedCoords.lat],
      zoom: Math.max(map.getZoom(), MAP_ZOOM.focusMin),
      duration: prefersReducedMotion() ? 0 : MAP_ANIMATION_MS.pan,
    });
  }, [focusNonce, selectedCoords, isAdjustingPin]);

  // Recenter on Bohol
  useEffect(() => {
    const map = mapRef.current;
    if (!map || recenterNonce === 0) return;

    map.flyTo({
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      duration: prefersReducedMotion() ? 0 : MAP_ANIMATION_MS.pan,
    });
  }, [recenterNonce]);

  const zoomIn = useCallback(() => {
    mapRef.current?.zoomIn({
      duration: prefersReducedMotion() ? 0 : MAP_ANIMATION_MS.zoom,
    });
  }, []);

  const zoomOut = useCallback(() => {
    mapRef.current?.zoomOut({
      duration: prefersReducedMotion() ? 0 : MAP_ANIMATION_MS.zoom,
    });
  }, []);

  const getCenter = useCallback((): LatLng | null => {
    const center = mapRef.current?.getCenter();
    return center ? { lat: center.lat, lng: center.lng } : null;
  }, []);

  const clearDraggedCenter = useCallback(() => {
    setDraggedCenter(null);
  }, []);

  return {
    mapError,
    isDragging,
    draggedCenter,
    clearDraggedCenter,
    getCenter,
    zoomIn,
    zoomOut,
  };
}
