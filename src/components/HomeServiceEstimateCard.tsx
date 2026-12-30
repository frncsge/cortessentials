import {
  LuCircleAlert,
  LuClock,
  LuCrosshair,
  LuExternalLink,
  LuMapPin,
  LuRotateCcw,
  LuRoute,
} from "react-icons/lu";
import {
  HOME_SERVICE_PRICING,
  SHOP_AREA_LABEL,
  formatTravelDuration,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import { MESSENGER_URL } from "../constants/links";
import { Skeleton } from "./Skeleton";

export type SelectedPlaceInfo = {
  primaryText: string;
  secondaryText: string;
  formatted: string;
  isFallback?: boolean;
};

type HomeServiceEstimateCardProps = {
  selectedCoords: LatLng | null;
  selectedPlace: SelectedPlaceInfo | null;
  routeData: HomeServiceRouteResponse | null;
  loadingRoute: boolean;
  loadingAddress: boolean;
  outOfBoundsMessage: string | null;
  routeError: string | null;
  onAdjustPin: () => void;
  onRecenterBohol: () => void;
  onRetryRoute: () => void;
};

function EstimateSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Calculating estimate">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 flex-1 min-w-0">
          <Skeleton className="h-4 w-44 max-w-full" />
          <Skeleton className="h-3.5 w-32" />
        </div>
        <Skeleton className="h-8 w-24 rounded-lg shrink-0" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-11 rounded-lg" />
        <Skeleton className="h-11 rounded-lg" />
      </div>

      <div className="space-y-2.5 pt-2 border-t border-border-subtle">
        <div className="flex justify-between">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3.5 w-12" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3.5 w-12" />
        </div>
        <div className="flex justify-between items-baseline pt-2 border-t border-border-subtle">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-7 w-20" />
        </div>
      </div>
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
  routeError,
  onAdjustPin,
  onRecenterBohol,
  onRetryRoute,
}: HomeServiceEstimateCardProps) {
  return (
    <div className="space-y-4">
      {outOfBoundsMessage && (
        <div
          role="alert"
          className="rounded-xl bg-danger-subtle border border-danger-border px-3.5 py-3 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <LuCircleAlert
              size={15}
              className="text-danger shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-danger">
              {outOfBoundsMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={onRecenterBohol}
            className="text-xs font-medium text-danger underline underline-offset-2 shrink-0 cursor-pointer hover:opacity-80"
          >
            Recenter
          </button>
        </div>
      )}

      {!selectedCoords ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-surface-subtle border border-border-subtle p-4 space-y-2.5">
            <p className="text-sm font-medium text-dark">
              Pin your location in Bohol
            </p>
            <p className="text-xs text-secondary leading-relaxed">
              Search your barangay or landmark above, tap anywhere on the map,
              or position the crosshair pin to get an instant home service
              estimate from {SHOP_AREA_LABEL}.
            </p>
            <button
              type="button"
              onClick={onAdjustPin}
              className="btn-outline h-8 min-h-8 px-3 text-xs mt-1"
            >
              <LuCrosshair size={14} aria-hidden="true" />
              <span>Set pin on map</span>
            </button>
          </div>

          <div className="rounded-xl border border-border-default p-4 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Estimated rate guide
            </p>
            <dl className="divide-y divide-border-subtle text-sm">
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-secondary">
                  Base (haircut + up to {HOME_SERVICE_PRICING.includedKm} km)
                </dt>
                <dd className="font-medium text-dark tabular-nums">
                  ₱{HOME_SERVICE_PRICING.basePricePhp}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <dt className="text-secondary">Extra distance</dt>
                <dd className="font-medium text-dark tabular-nums">
                  +₱{HOME_SERVICE_PRICING.ratePerExtraKmPhp} / km
                </dd>
              </div>
              <div className="pt-2 flex items-center justify-between gap-3">
                <dt className="text-secondary">Coverage</dt>
                <dd className="font-medium text-dark">Bohol (road-accessible)</dd>
              </div>
            </dl>
            <p className="text-xs text-muted pt-1">
              Totals are rounded to the nearest ₱
              {HOME_SERVICE_PRICING.roundingIncrementPhp}.
            </p>
          </div>
        </div>
      ) : loadingRoute && !routeData ? (
        <div className="rounded-xl border border-border-default bg-light p-4">
          <EstimateSkeleton />
        </div>
      ) : routeError && !routeData ? (
        <div
          role="alert"
          className="rounded-xl border border-danger-border bg-danger-subtle p-4 space-y-3"
        >
          <p className="text-sm font-medium text-danger">{routeError}</p>
          <button
            type="button"
            onClick={onRetryRoute}
            className="btn-outline h-8 min-h-8 px-3 text-xs"
          >
            <LuRotateCcw size={13} aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : routeData ? (
        <div
          className={`rounded-xl border border-border-default bg-light p-4 space-y-4 transition-opacity duration-150 ${
            loadingRoute ? "opacity-60" : "opacity-100"
          }`}
        >
          {/* Selected Location Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <LuMapPin
                size={16}
                className="text-dark shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                {loadingAddress && !selectedPlace ? (
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-dark leading-snug break-words">
                      {selectedPlace?.primaryText ?? "Pinned location in Bohol"}
                    </p>
                    {selectedPlace?.secondaryText && (
                      <p className="text-xs text-muted mt-0.5 leading-snug break-words">
                        {selectedPlace.secondaryText}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onAdjustPin}
              className="btn-outline h-8 min-h-8 px-2.5 text-xs shrink-0"
            >
              <LuCrosshair size={13} aria-hidden="true" />
              <span>Adjust pin</span>
            </button>
          </div>

          {/* Route Metrics */}
          {routeData.source === "at_shop" ? (
            <div className="rounded-lg bg-surface-subtle px-3 py-2 text-xs text-secondary">
              Pinned at the shop location ({SHOP_AREA_LABEL}).
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-surface-subtle px-3 py-2 flex items-center gap-2">
                <LuRoute
                  size={15}
                  className="text-muted shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted leading-none">Distance</p>
                  <p className="text-sm font-semibold text-dark tabular-nums mt-1">
                    {routeData.pricing.distanceKm.toFixed(1)} km
                  </p>
                </div>
              </div>
              <div className="rounded-lg bg-surface-subtle px-3 py-2 flex items-center gap-2">
                <LuClock
                  size={15}
                  className="text-muted shrink-0"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[11px] text-muted leading-none">
                    Est. travel
                  </p>
                  <p className="text-sm font-semibold text-dark tabular-nums mt-1">
                    ~{formatTravelDuration(routeData.durationSeconds)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {routeData.source === "haversine_fallback" && (
            <div className="rounded-lg bg-warning-subtle border border-warning-border px-3 py-2 text-xs text-warning leading-relaxed">
              Live road routing is temporarily unavailable — showing an
              approximate distance estimate.
            </div>
          )}

          {routeError && (
            <div className="rounded-lg bg-danger-subtle border border-danger-border px-3 py-2 flex items-center justify-between gap-2 text-xs text-danger">
              <span>{routeError}</span>
              <button
                type="button"
                onClick={onRetryRoute}
                className="font-medium underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Itemized Price Breakdown */}
          <dl className="border-t border-border-subtle pt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-secondary">
                Base (haircut + up to {routeData.pricing.includedKm} km)
              </dt>
              <dd className="font-medium text-dark tabular-nums">
                ₱{routeData.pricing.basePricePhp}
              </dd>
            </div>

            {routeData.pricing.extraKm > 0 && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-secondary">
                  Extra distance ({routeData.pricing.extraKm.toFixed(1)} km × ₱
                  {HOME_SERVICE_PRICING.ratePerExtraKmPhp})
                </dt>
                <dd className="font-medium text-dark tabular-nums">
                  ₱{routeData.pricing.extraDistanceFeePhp}
                </dd>
              </div>
            )}

            <div className="border-t border-border-subtle pt-3 flex items-baseline justify-between gap-3">
              <dt className="font-semibold text-dark">Estimated total</dt>
              <dd className="text-2xl font-semibold tracking-tight text-dark tabular-nums">
                ₱{routeData.pricing.totalPhp}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-muted leading-relaxed">
            Rounded to nearest ₱{HOME_SERVICE_PRICING.roundingIncrementPhp}.
            Final rate and availability are confirmed via DM.
          </p>

          <a
            href={MESSENGER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full h-10 min-h-10 text-sm"
          >
            <span>DM on Messenger</span>
            <LuExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      ) : null}
    </div>
  );
}
