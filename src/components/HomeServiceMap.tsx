import { useEffect, useRef, useState } from "react";
import {
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  setWorkerUrl,
  type GeoJSONSource,
  type MapMouseEvent,
} from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";

setWorkerUrl(maplibreWorkerUrl);
import {
  LuCheck,
  LuCompass,
  LuMinus,
  LuPlus,
  LuX,
} from "react-icons/lu";
import {
  SHOP_COORDS,
  isWithinBohol,
  type HomeServiceRouteResponse,
  type LatLng,
  type LngLatTuple,
} from "../../shared/homeService";
import {
  ADJUST_PIN_MIN_ZOOM,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  MAPLIBRE_MAX_BOUNDS,
  OPENFREEMAP_POSITRON_STYLE_URL,
  ROUTE_CASING_LAYER_ID,
  ROUTE_FALLBACK_LAYER_ID,
  ROUTE_LINE_LAYER_ID,
  ROUTE_SOURCE_ID,
  SELECTED_PLACE_ZOOM,
  buildEmptyRouteGeoJson,
  buildRouteGeoJson,
  computePointsBounds,
  createDestinationPinElement,
  createShopPinElement,
} from "../utils/homeServiceMap";

type HomeServiceMapProps = {
  selectedCoords: LatLng | null;
  routeData: HomeServiceRouteResponse | null;
  isAdjustingPin: boolean;
  recenterNonce: number;
  focusNonce: number;
  onMapPick: (coords: LatLng) => void;
  onConfirmAdjustPin: (coords: LatLng) => void;
  onCancelAdjustPin: () => void;
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function isDesktopViewport(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 1024px)").matches
  );
}

export default function HomeServiceMap({
  selectedCoords,
  routeData,
  isAdjustingPin,
  recenterNonce,
  focusNonce,
  onMapPick,
  onConfirmAdjustPin,
  onCancelAdjustPin,
}: HomeServiceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const destinationMarkerRef = useRef<MapLibreMarker | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedCenter, setDraggedCenter] = useState<LatLng | null>(null);

  const isAdjustingPinRef = useRef(isAdjustingPin);
  const onMapPickRef = useRef(onMapPick);

  useEffect(() => {
    isAdjustingPinRef.current = isAdjustingPin;
  }, [isAdjustingPin]);

  useEffect(() => {
    onMapPickRef.current = onMapPick;
  }, [onMapPick]);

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
        minZoom: 8.5,
        maxZoom: 18,
        maxBounds: MAPLIBRE_MAX_BOUNDS,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch {
      queueMicrotask(() => {
        setMapError("Unable to initialize the interactive map in this browser.");
      });
      return;
    }

    map.touchZoomRotate.disableRotation();
    mapRef.current = map;

    const shopMarker = new MapLibreMarker({
      element: createShopPinElement(),
      anchor: "bottom",
    })
      .setLngLat([SHOP_COORDS.lng, SHOP_COORDS.lat])
      .addTo(map);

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
            "line-color": "#ffffff",
            "line-width": 6.5,
            "line-opacity": 0.95,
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
            "line-color": "#000000",
            "line-width": 3.5,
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
            "line-color": "#525252",
            "line-width": 2.5,
            "line-dasharray": [2.5, 2.5],
          },
        });
      }

      setMapReady(true);
    });

    map.on("click", (event: MapMouseEvent) => {
      if (isAdjustingPinRef.current) return;
      onMapPickRef.current({
        lat: event.lngLat.lat,
        lng: event.lngLat.lng,
      });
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
      shopMarker.remove();
      destinationMarkerRef.current?.remove();
      destinationMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Enter Grab-style Adjust pin crosshair mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isAdjustingPin) return;

    const target = selectedCoords ?? SHOP_COORDS;

    map.flyTo({
      center: [target.lng, target.lat],
      zoom: Math.max(map.getZoom(), ADJUST_PIN_MIN_ZOOM),
      duration: prefersReducedMotion() ? 0 : 450,
    });
  }, [isAdjustingPin, selectedCoords]);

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

    const duration = prefersReducedMotion() ? 0 : 550;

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

    const desktop = isDesktopViewport();
    map.fitBounds(bounds, {
      padding: desktop
        ? { top: 72, bottom: 72, left: 72, right: 72 }
        : { top: 92, bottom: 185, left: 48, right: 48 },
      maxZoom: 15.5,
      duration,
    });
  }, [mapReady, isAdjustingPin, routeData]);

  // Immediate camera pan when a destination is picked via Search / GPS before route finishes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || focusNonce === 0 || !selectedCoords || isAdjustingPin) return;

    map.flyTo({
      center: [selectedCoords.lng, selectedCoords.lat],
      zoom: Math.max(map.getZoom(), 13.5),
      duration: prefersReducedMotion() ? 0 : 450,
    });
  }, [focusNonce, selectedCoords, isAdjustingPin]);

  // Recenter on Bohol
  useEffect(() => {
    const map = mapRef.current;
    if (!map || recenterNonce === 0) return;

    map.flyTo({
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      duration: prefersReducedMotion() ? 0 : 450,
    });
  }, [recenterNonce]);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn({ duration: prefersReducedMotion() ? 0 : 200 });
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut({ duration: prefersReducedMotion() ? 0 : 200 });
  };

  const handleRecenter = () => {
    mapRef.current?.flyTo({
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      duration: prefersReducedMotion() ? 0 : 400,
    });
  };

  const crosshairCenter = draggedCenter ?? selectedCoords ?? SHOP_COORDS;
  const isCrosshairValid = isWithinBohol(crosshairCenter);

  return (
    <div className="relative h-full w-full bg-surface-subtle overflow-hidden">
      <div
        ref={containerRef}
        className={`h-full w-full ${isAdjustingPin ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"}`}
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
                className={`mb-2 rounded-full px-3 py-1 text-xs font-medium shadow-sm whitespace-nowrap transition-colors ${
                  isCrosshairValid
                    ? "bg-dark text-light"
                    : "bg-danger text-light"
                }`}
              >
                {isCrosshairValid
                  ? "Drag map to place pin"
                  : "Outside Bohol service area"}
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
                  isDragging ? "h-1.5 w-2.5 opacity-60" : "h-1.5 w-3.5 opacity-100"
                }`}
              />
            </div>
          </div>

          <div className="absolute inset-x-4 bottom-5 z-20 flex justify-center pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center gap-2 rounded-xl bg-light border border-border-default p-2 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  setDraggedCenter(null);
                  onCancelAdjustPin();
                }}
                className="btn-outline h-10 min-h-10 px-4 text-sm"
              >
                <LuX size={15} aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                disabled={!isCrosshairValid}
                onClick={() => {
                  const committed = crosshairCenter;
                  setDraggedCenter(null);
                  onConfirmAdjustPin(committed);
                }}
                className="btn-primary h-10 min-h-10 px-5 text-sm"
              >
                <LuCheck size={15} aria-hidden="true" />
                <span>Confirm pin</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Minimalist Map Controls */}
      <div
        className={`absolute right-3 z-10 flex flex-col gap-1.5 transition-all ${
          isAdjustingPin
            ? "bottom-24 lg:bottom-12"
            : "bottom-40 lg:bottom-11"
        }`}
      >
        <div className="flex flex-col rounded-xl bg-light border border-border-strong overflow-hidden divide-y divide-border-subtle">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="h-9 w-9 flex items-center justify-center text-dark hover:bg-hover-subtle active:bg-surface-subtle cursor-pointer transition-colors"
          >
            <LuPlus size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="h-9 w-9 flex items-center justify-center text-dark hover:bg-hover-subtle active:bg-surface-subtle cursor-pointer transition-colors"
          >
            <LuMinus size={16} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleRecenter}
          title="Recenter on Bohol"
          aria-label="Recenter on Bohol"
          className="h-9 w-9 rounded-xl bg-light border border-border-strong flex items-center justify-center text-dark hover:bg-hover-subtle active:bg-surface-subtle cursor-pointer transition-colors"
        >
          <LuCompass size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Required OpenStreetMap, OpenFreeMap & Geoapify Attribution */}
      <div
        className={`absolute right-2.5 z-10 rounded-md bg-light/85 backdrop-blur-xs border border-border-subtle px-2 py-0.5 text-[10px] leading-tight text-muted ${
          isAdjustingPin
            ? "top-3 lg:top-auto lg:bottom-2.5"
            : "top-17 lg:top-auto lg:bottom-2.5"
        }`}
      >
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-dark transition-colors"
        >
          © OpenStreetMap
        </a>
        {" · "}
        <a
          href="https://openfreemap.org"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-dark transition-colors"
        >
          OpenFreeMap
        </a>
        {" · "}
        <a
          href="https://www.geoapify.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-dark transition-colors"
        >
          Powered by Geoapify
        </a>
      </div>
    </div>
  );
}
