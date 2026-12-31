import { useRef } from "react";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { LuMapPinPlus } from "react-icons/lu";
import {
  FALLBACK_PIN_LABEL,
  formatTravelDuration,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import {
  HOME_SERVICE_COPY,
  HOME_SERVICE_TOOL_LABELS,
} from "../constants/homeService";
import { EASE_OUT_EXPO } from "../constants/motion";
import HomeServiceEstimateCard, {
  EstimateEmptyPrompt,
  EstimateLocationAlerts,
  type SelectedPlaceInfo,
} from "./HomeServiceEstimateCard";
import {
  MobileMapButton,
  MobileRightMapControls,
} from "./HomeServiceMapControls";
import { Skeleton } from "./Skeleton";

const DRAG_SNAP_OFFSET_PX = 40;
const DRAG_SNAP_VELOCITY_PX_S = 300;
const DRAWER_TRANSITION_S = 0.22;
const DRAWER_ELASTIC = {
  primary: 0.4,
  resistance: 0.06,
} as const;

type HomeServiceMobileDrawerProps = {
  expanded: boolean;
  onExpandedChange: (next: boolean) => void;
  selectedCoords: LatLng | null;
  selectedPlace: SelectedPlaceInfo | null;
  routeData: HomeServiceRouteResponse | null;
  loadingRoute: boolean;
  loadingAddress: boolean;
  locatingUser: boolean;
  outOfBoundsMessage: string | null;
  geolocationError: string | null;
  routeError: string | null;
  onEnterAdjustPin: () => void;
  onUseMyLocation: () => void;
  onRecenterBohol: () => void;
  onClearPin: () => void;
  onDismissGeolocationError: () => void;
  onRetryRoute: () => void;
};

export default function HomeServiceMobileDrawer({
  expanded,
  onExpandedChange,
  selectedCoords,
  selectedPlace,
  routeData,
  loadingRoute,
  loadingAddress,
  locatingUser,
  outOfBoundsMessage,
  geolocationError,
  routeError,
  onEnterAdjustPin,
  onUseMyLocation,
  onRecenterBohol,
  onClearPin,
  onDismissGeolocationError,
  onRetryRoute,
}: HomeServiceMobileDrawerProps) {
  const dragControls = useDragControls();
  const reducedMotion = useReducedMotion();
  const didDragRef = useRef(false);

  const canExpand = selectedCoords !== null;
  const isExpanded = canExpand && expanded;
  const pinLabel = selectedCoords
    ? HOME_SERVICE_TOOL_LABELS.adjustPin
    : HOME_SERVICE_TOOL_LABELS.dropPin;

  const handleDragStart = () => {
    didDragRef.current = true;
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    requestAnimationFrame(() => {
      didDragRef.current = false;
    });

    if (!canExpand) return;

    const draggedUp =
      info.offset.y < -DRAG_SNAP_OFFSET_PX ||
      info.velocity.y < -DRAG_SNAP_VELOCITY_PX_S;
    const draggedDown =
      info.offset.y > DRAG_SNAP_OFFSET_PX ||
      info.velocity.y > DRAG_SNAP_VELOCITY_PX_S;

    if (!isExpanded && draggedUp) {
      onExpandedChange(true);
    } else if (isExpanded && draggedDown) {
      onExpandedChange(false);
    }
  };

  const handleToggleTap = () => {
    if (didDragRef.current) return;
    onExpandedChange(!isExpanded);
  };

  const handleExpandTap = () => {
    if (didDragRef.current) return;
    onExpandedChange(true);
  };

  const panelTransition = reducedMotion
    ? { duration: 0 }
    : { duration: DRAWER_TRANSITION_S, ease: EASE_OUT_EXPO };

  return (
    <motion.div
      drag={canExpand ? "y" : false}
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={
        isExpanded
          ? { top: DRAWER_ELASTIC.resistance, bottom: DRAWER_ELASTIC.primary }
          : { top: DRAWER_ELASTIC.primary, bottom: DRAWER_ELASTIC.resistance }
      }
      dragMomentum={false}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className="sm:hidden fixed inset-x-0 bottom-0 z-20"
    >
      {/* Floating map controls anchored 16px above the drawer's top edge */}
      <div className="pointer-events-none absolute bottom-full inset-x-4 mb-4 flex items-end justify-between">
        <MobileMapButton
          label={pinLabel}
          onClick={onEnterAdjustPin}
          size="lg"
          className="pointer-events-auto focus-visible:ring-offset-2"
        >
          <LuMapPinPlus size={20} aria-hidden="true" />
        </MobileMapButton>

        <MobileRightMapControls
          locatingUser={locatingUser}
          onUseMyLocation={onUseMyLocation}
          onRecenterBohol={onRecenterBohol}
        />
      </div>

      {/* Bottom Sheet Surface */}
      <div className="bg-light border-t border-border-default rounded-t-2xl shadow-bar-up pb-[max(1rem,env(safe-area-inset-bottom))]">
        {canExpand && (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={
              isExpanded
                ? "Collapse estimate details"
                : "Expand estimate details"
            }
            onPointerDown={(e) => dragControls.start(e)}
            onClick={handleToggleTap}
            style={{ touchAction: "none" }}
            className="w-full pt-3 pb-4 flex flex-col items-center cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-dark rounded-t-2xl"
          >
            <span className="h-1 w-10 rounded-full bg-border-hover" />
          </button>
        )}

        <AnimatePresence initial={false}>
          {isExpanded ? (
            <motion.div
              key="mobile-drawer-expanded"
              initial={reducedMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
              transition={panelTransition}
              className="overflow-hidden"
            >
              <div className="px-4 max-h-[60svh] overflow-y-auto">
                <HomeServiceEstimateCard
                  selectedCoords={selectedCoords}
                  selectedPlace={selectedPlace}
                  routeData={routeData}
                  loadingRoute={loadingRoute}
                  loadingAddress={loadingAddress}
                  outOfBoundsMessage={outOfBoundsMessage}
                  geolocationError={geolocationError}
                  routeError={routeError}
                  onClearPin={onClearPin}
                  onRecenterBohol={onRecenterBohol}
                  onDismissGeolocationError={onDismissGeolocationError}
                  onRetryRoute={onRetryRoute}
                  variant="bare"
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="mobile-drawer-collapsed"
              initial={reducedMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
              transition={panelTransition}
              className="overflow-hidden"
            >
              <div className={`px-4 space-y-2 ${canExpand ? "" : "pt-4"}`}>
                <EstimateLocationAlerts
                  outOfBoundsMessage={outOfBoundsMessage}
                  geolocationError={geolocationError}
                  onRecenterBohol={onRecenterBohol}
                  onDismissGeolocationError={onDismissGeolocationError}
                  compact
                />

                {!selectedCoords ? (
                  <EstimateEmptyPrompt />
                ) : loadingRoute && !routeData ? (
                  <div className="space-y-2 py-1">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-3.5 w-44" />
                  </div>
                ) : routeData ? (
                  <button
                    type="button"
                    onPointerDown={(e) => dragControls.start(e)}
                    onClick={handleExpandTap}
                    style={{ touchAction: "none" }}
                    className="w-full text-left py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark rounded-lg"
                  >
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="text-xl font-semibold tracking-tight text-dark tabular-nums">
                        ₱{routeData.pricing.totalPhp}
                      </span>
                      <span className="text-xs text-muted tabular-nums truncate">
                        {routeData.source === "at_shop"
                          ? HOME_SERVICE_COPY.atShopLabel
                          : `${routeData.pricing.distanceKm.toFixed(1)} km · ~${formatTravelDuration(routeData.durationSeconds)}`}
                      </span>
                    </div>
                    <p className="text-xs text-secondary truncate mt-1">
                      {selectedPlace?.primaryText ??
                        (loadingAddress
                          ? HOME_SERVICE_COPY.findingAddress
                          : FALLBACK_PIN_LABEL)}
                    </p>
                  </button>
                ) : routeError ? (
                  <div className="flex items-center justify-between gap-4 py-1">
                    <p className="text-xs text-danger truncate">{routeError}</p>
                    <button
                      type="button"
                      disabled={loadingRoute}
                      onClick={onRetryRoute}
                      className="btn-outline h-8 min-h-8 px-4 text-xs shrink-0"
                    >
                      Retry
                    </button>
                  </div>
                ) : null}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
