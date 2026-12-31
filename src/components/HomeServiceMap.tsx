import { useEffect, useRef, useState } from "react";
import {
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { LuCheck, LuX } from "react-icons/lu";
import {
  SHOP_COORDS,
  isWithinBohol,
  type HomeServiceRouteResponse,
  type LatLng,
  type LngLatTuple,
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
import HomeServiceMapControls from "./HomeServiceMapControls";

setWorkerUrl(maplibreWorkerUrl);

type HomeServiceMapProps = {
  selectedCoords: LatLng | null;
  routeData: HomeServiceRouteResponse | null;
  isAdjustingPin: boolean;
  locatingUser: boolean;
  showPinHint: boolean;
  recenterNonce: number;
  focusNonce: number;
  onMapInteract?: () => void;
  onEnterAdjustPin: () => void;
  onUseMyLocation: () => void;
  onRecenterBohol: () => void;
  onConfirmAdjustPin: (coords: LatLng) => void;
  onCancelAdjustPin: () => void;
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function HomeServiceMap({
  selectedCoords,
  routeData,
  isAdjustingPin,
  locatingUser,
  showPinHint,
  recenterNonce,
  focusNonce,
  onMapInteract,
  onEnterAdjustPin,
  onUseMyLocation,
  onRecenterBohol,
  onConfirmAdjustPin,
  onCancelAdjustPin,
}: HomeServiceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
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
  }, []);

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

  const handleZoomIn = () => {
    mapRef.current?.zoomIn({
      duration: prefersReducedMotion() ? 0 : MAP_ANIMATION_MS.zoom,
    });
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut({
      duration: prefersReducedMotion() ? 0 : MAP_ANIMATION_MS.zoom,
    });
  };

  const crosshairCenter = draggedCenter ?? selectedCoords ?? SHOP_COORDS;
  const isCrosshairValid = isWithinBohol(crosshairCenter);

  return (
    <div className="relative h-full w-full bg-surface-subtle overflow-hidden">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive map of Bohol"
      />

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-canvas/95 p-6 text-center z-20">
          <p className="text-sm text-secondary max-w-xs">{mapError}</p>
        </div>
      )}

      {/* Grab-style fixed center crosshair */}
      {isAdjustingPin && (
        <>
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="relative flex flex-col items-center -translate-y-4">
              <span
                className={`mb-2 rounded-full px-4 py-1 text-xs font-medium shadow-sm whitespace-nowrap transition-colors ${
                  isCrosshairValid
                    ? "bg-dark text-light"
                    : "bg-danger text-light"
                }`}
              >
                {isCrosshairValid
                  ? HOME_SERVICE_COPY.dragToPlacePin
                  : HOME_SERVICE_COPY.outsideServiceArea}
              </span>

              <div
                className={`flex flex-col items-center transition-transform duration-150 ease-out motion-reduce:transition-none ${
                  isDragging ? "-translate-y-2 scale-105" : "translate-y-0"
                }`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-light shadow-sm transition-colors ${
                    isCrosshairValid ? "bg-dark" : "bg-danger"
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-light" />
                </div>
                <span
                  className={`block h-3 w-0.5 -mt-0.5 transition-colors ${
                    isCrosshairValid ? "bg-dark" : "bg-danger"
                  }`}
                />
              </div>

              <span
                className={`block rounded-full bg-dark/30 transition-all duration-150 ${
                  isDragging
                    ? "h-1.5 w-2.5 opacity-60"
                    : "h-1.5 w-3.5 opacity-100"
                }`}
              />
            </div>
          </div>

          <div className="absolute inset-x-4 bottom-4 md:bottom-6 xl:bottom-8 z-20 flex justify-center pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center gap-2 rounded-2xl map-surface p-2">
              <button
                type="button"
                onClick={() => {
                  setDraggedCenter(null);
                  onCancelAdjustPin();
                }}
                className="btn-outline h-10 min-h-10 px-4 rounded-xl text-sm"
              >
                <LuX size={16} aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                disabled={!isCrosshairValid}
                onClick={() => {
                  const center = mapRef.current?.getCenter();
                  const committed = center
                    ? { lat: center.lat, lng: center.lng }
                    : crosshairCenter;
                  setDraggedCenter(null);
                  onConfirmAdjustPin(committed);
                }}
                className="btn-primary h-10 min-h-10 px-4 rounded-xl text-sm"
              >
                <LuCheck size={16} aria-hidden="true" />
                <span>Confirm pin</span>
              </button>
            </div>
          </div>
        </>
      )}

      <HomeServiceMapControls
        hasSelectedLocation={selectedCoords !== null}
        isAdjustingPin={isAdjustingPin}
        locatingUser={locatingUser}
        showPinHint={showPinHint}
        onEnterAdjustPin={onEnterAdjustPin}
        onUseMyLocation={onUseMyLocation}
        onRecenterBohol={onRecenterBohol}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
      />
    </div>
  );
}
