import type { ReactNode } from "react";
import {
  LuClock,
  LuMapPin,
  LuRotateCcw,
  LuRoute,
  LuX,
} from "react-icons/lu";
import {
  FALLBACK_PIN_LABEL,
  SHOP_AREA_LABEL,
  formatTravelDuration,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import { HOME_SERVICE_COPY } from "../constants/homeService";
import InlineAlert from "./InlineAlert";
import MessengerLink from "./MessengerLink";
import { Skeleton } from "./Skeleton";

export type SelectedPlaceInfo = {
  primaryText: string;
  secondaryText: string;
  formatted: string;
  isFallback?: boolean;
};

type EstimateLocationAlertsProps = {
  outOfBoundsMessage: string | null;
  geolocationError: string | null;
  onRecenterBohol: () => void;
  onDismissGeolocationError: () => void;
  floating?: boolean;
  compact?: boolean;
};

export function EstimateLocationAlerts({
  outOfBoundsMessage,
  geolocationError,
  onRecenterBohol,
  onDismissGeolocationError,
  floating = false,
  compact = false,
}: EstimateLocationAlertsProps) {
  const textClass = compact ? "block truncate" : "";

  return (
    <>
      {outOfBoundsMessage && (
        <InlineAlert
          floating={floating}
          compact={compact}
          showIcon={!compact}
          action={
            <button
              type="button"
              onClick={onRecenterBohol}
              className="text-xs font-medium underline underline-offset-2 shrink-0 cursor-pointer hover:opacity-80"
            >
              Recenter
            </button>
          }
        >
          <p className={textClass}>{outOfBoundsMessage}</p>
        </InlineAlert>
      )}

      {geolocationError && (
        <InlineAlert
          floating={floating}
          compact={compact}
          showIcon={!compact}
          dismissLabel="Dismiss location error"
          onDismiss={onDismissGeolocationError}
        >
          <p className={textClass}>{geolocationError}</p>
        </InlineAlert>
      )}
    </>
  );
}

export function EstimateEmptyPrompt() {
  return (
    <div className="flex items-start gap-2">
      <LuMapPin
        size={16}
        className="text-muted shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <p className="text-sm text-secondary leading-snug">
        {HOME_SERVICE_COPY.emptyPrompt}
      </p>
    </div>
  );
}

type HomeServiceEstimateCardProps = {
  selectedCoords: LatLng | null;
  selectedPlace: SelectedPlaceInfo | null;
  routeData: HomeServiceRouteResponse | null;
  loadingRoute: boolean;
  loadingAddress: boolean;
  outOfBoundsMessage: string | null;
  geolocationError: string | null;
  routeError: string | null;
  onClearPin: () => void;
  onRecenterBohol: () => void;
  onDismissGeolocationError: () => void;
  onRetryRoute: () => void;
  variant?: "floating" | "bare";
};

type MetricTileProps = {
  icon: ReactNode;
  label: string;
  value: string;
};

function MetricTile({ icon, label, value }: MetricTileProps) {
  return (
    <div className="rounded-xl bg-surface-subtle p-2 flex items-center gap-2">
      {icon}
      <div className="min-w-0">
        <p className="text-[11px] text-muted leading-none">{label}</p>
        <p className="text-sm font-semibold text-dark tabular-nums mt-1">
          {value}
        </p>
      </div>
    </div>
  );
}

function EstimateSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Calculating estimate">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-2 flex-1 min-w-0">
          <Skeleton className="h-4 w-40 max-w-full" />
          <Skeleton className="h-3.5 w-28" />
        </div>
        <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-12 rounded-xl" />
        <Skeleton className="h-12 rounded-xl" />
      </div>

      <div className="flex justify-between items-baseline pt-4 border-t border-border-subtle">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-7 w-16" />
      </div>

      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  );
}

export default function HomeServiceEstimateCard({
  selectedCoords,
  selectedPlace,
  routeData,
  loadingRoute,
  loadingAddress,
  outOfBoundsMessage,
  geolocationError,
  routeError,
  onClearPin,
  onRecenterBohol,
  onDismissGeolocationError,
  onRetryRoute,
  variant = "floating",
}: HomeServiceEstimateCardProps) {
  const isFloating = variant === "floating";
  const cardSurfaceClass = isFloating ? "rounded-2xl map-surface p-4" : "";

  const alertCardClass = isFloating
    ? "rounded-2xl bg-danger-subtle border border-danger-border shadow-map-float p-4"
    : "rounded-xl bg-danger-subtle border border-danger-border p-4";

  return (
    <div className="space-y-2">
      <EstimateLocationAlerts
        outOfBoundsMessage={outOfBoundsMessage}
        geolocationError={geolocationError}
        onRecenterBohol={onRecenterBohol}
        onDismissGeolocationError={onDismissGeolocationError}
        floating={isFloating}
      />

      {!selectedCoords ? (
        <div className={cardSurfaceClass}>
          <EstimateEmptyPrompt />
        </div>
      ) : loadingRoute && !routeData ? (
        <div className={cardSurfaceClass}>
          <EstimateSkeleton />
        </div>
      ) : routeError && !routeData ? (
        <div role="alert" className={`${alertCardClass} space-y-4`}>
          <p className="text-sm font-medium text-danger">{routeError}</p>
          <button
            type="button"
            disabled={loadingRoute}
            onClick={onRetryRoute}
            className="btn-outline h-8 min-h-8 px-4 text-xs"
          >
            <LuRotateCcw size={14} aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : routeData ? (
        <div
          className={`${cardSurfaceClass} space-y-4 transition-opacity duration-150 ${
            isFloating ? "max-h-[calc(100svh-14rem)] overflow-y-auto" : ""
          } ${loadingRoute ? "opacity-60" : "opacity-100"}`}
        >
          {/* Selected Location Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <LuMapPin
                size={16}
                className="text-dark shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                {loadingAddress && !selectedPlace ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-dark leading-snug break-words">
                      {selectedPlace?.primaryText ?? FALLBACK_PIN_LABEL}
                    </p>
                    {selectedPlace?.secondaryText && (
                      <p className="text-xs text-muted mt-1 leading-snug break-words">
                        {selectedPlace.secondaryText}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClearPin}
              aria-label="Clear pinned location"
              title="Clear pin"
              className="h-8 w-8 -mt-1 -mr-1 inline-flex items-center justify-center rounded-lg text-muted hover:text-dark hover:bg-hover-subtle active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark shrink-0 cursor-pointer transition"
            >
              <LuX size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Route Metrics */}
          {routeData.source === "at_shop" ? (
            <div className="rounded-xl bg-surface-subtle px-4 py-2 text-xs text-secondary">
              Pinned at the shop location ({SHOP_AREA_LABEL}).
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <MetricTile
                icon={
                  <LuRoute
                    size={16}
                    className="text-muted shrink-0"
                    aria-hidden="true"
                  />
                }
                label="Distance"
                value={`${routeData.pricing.distanceKm.toFixed(1)} km`}
              />
              <MetricTile
                icon={
                  <LuClock
                    size={16}
                    className="text-muted shrink-0"
                    aria-hidden="true"
                  />
                }
                label="Est. travel"
                value={`~${formatTravelDuration(routeData.durationSeconds)}`}
              />
            </div>
          )}

          {routeData.source === "haversine_fallback" && (
            <InlineAlert tone="warning" compact>
              {routeData.rateLimited
                ? HOME_SERVICE_COPY.fallbackRateLimited
                : HOME_SERVICE_COPY.fallbackRoutingUnavailable}
            </InlineAlert>
          )}

          {routeError && (
            <InlineAlert
              compact
              action={
                <button
                  type="button"
                  disabled={loadingRoute}
                  onClick={onRetryRoute}
                  className="font-medium underline underline-offset-2 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Retry
                </button>
              }
            >
              <span>{routeError}</span>
            </InlineAlert>
          )}

          {/* Estimated Price */}
          <div className="border-t border-border-subtle pt-4 flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-secondary">
              Estimated price
            </span>
            <span className="text-2xl font-semibold tracking-tight text-dark tabular-nums">
              ₱{routeData.pricing.totalPhp}
            </span>
          </div>

          <p className="text-xs text-muted leading-relaxed">
            {HOME_SERVICE_COPY.finalRateNote}
          </p>

          <MessengerLink
            label="DM on Messenger"
            className="w-full h-10 min-h-10 text-sm"
          />
        </div>
      ) : null}
    </div>
  );
}
