import { useRef, type ReactNode } from "react";
import { LuCheck, LuX } from "react-icons/lu";
import {
  SHOP_COORDS,
  isWithinBohol,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import { HOME_SERVICE_COPY } from "../constants/homeService";
import { useHomeServiceMap } from "../hooks/useHomeServiceMap";

export type MapControlActions = {
  zoomIn: () => void;
  zoomOut: () => void;
};

type HomeServiceMapProps = {
  selectedCoords: LatLng | null;
  routeData: HomeServiceRouteResponse | null;
  isAdjustingPin: boolean;
  recenterNonce: number;
  focusNonce: number;
  onMapInteract?: () => void;
  onConfirmAdjustPin: (coords: LatLng) => void;
  onCancelAdjustPin: () => void;
  renderControls?: (actions: MapControlActions) => ReactNode;
};

export default function HomeServiceMap({
  selectedCoords,
  routeData,
  isAdjustingPin,
  recenterNonce,
  focusNonce,
  onMapInteract,
  onConfirmAdjustPin,
  onCancelAdjustPin,
  renderControls,
}: HomeServiceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    mapError,
    isDragging,
    draggedCenter,
    clearDraggedCenter,
    getCenter,
    zoomIn,
    zoomOut,
  } = useHomeServiceMap({
    containerRef,
    selectedCoords,
    routeData,
    isAdjustingPin,
    recenterNonce,
    focusNonce,
    onMapInteract,
  });

  const crosshairCenter = draggedCenter ?? selectedCoords ?? SHOP_COORDS;
  const isCrosshairValid = isWithinBohol(crosshairCenter);

  return (
    <div className="absolute inset-0 bg-surface-subtle overflow-hidden">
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
                  clearDraggedCenter();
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
                  const committed = getCenter() ?? crosshairCenter;
                  clearDraggedCenter();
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

      {renderControls?.({ zoomIn, zoomOut })}
    </div>
  );
}
