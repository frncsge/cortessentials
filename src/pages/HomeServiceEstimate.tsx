import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  LuChevronDown,
  LuChevronUp,
  LuCrosshair,
  LuExternalLink,
} from "react-icons/lu";
import {
  formatTravelDuration,
  isWithinBohol,
  type HomeServicePlaceSuggestion,
  type HomeServiceReverseGeocodeResponse,
  type HomeServiceRouteErrorResponse,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import BackButton from "../components/BackButton";
import HomeServiceEstimateCard, {
  type SelectedPlaceInfo,
} from "../components/HomeServiceEstimateCard";
import HomeServiceMap from "../components/HomeServiceMap";
import HomeServiceSearch from "../components/HomeServiceSearch";
import { Skeleton } from "../components/Skeleton";
import { HOME_SERVICE_URL, MESSENGER_URL } from "../constants/links";

const OUT_OF_BOHOL_MESSAGE =
  "Home service is currently available within road-accessible Bohol only.";

export default function HomeServiceEstimate() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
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
  const [isAdjustingPin, setIsAdjustingPin] = useState(false);
  const [locatingUser, setLocatingUser] = useState(false);
  const [geolocationError, setGeolocationError] = useState<string | null>(null);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [focusNonce, setFocusNonce] = useState(0);

  const routeAbortRef = useRef<AbortController | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      routeAbortRef.current?.abort();
      reverseAbortRef.current?.abort();
    };
  }, []);

  const fetchRouteEstimate = useCallback(async (coords: LatLng) => {
    routeAbortRef.current?.abort();
    const controller = new AbortController();
    routeAbortRef.current = controller;

    setLoadingRoute(true);
    setRouteError(null);

    try {
      const response = await fetch("/api/home-service/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: coords.lat, lng: coords.lng }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as
        | HomeServiceRouteResponse
        | HomeServiceRouteErrorResponse;

      if (controller.signal.aborted) return;

      if (!response.ok) {
        const errPayload = payload as HomeServiceRouteErrorResponse;
        if (errPayload.code === "OUT_OF_SERVICE_AREA") {
          setOutOfBoundsMessage(errPayload.error || OUT_OF_BOHOL_MESSAGE);
        } else {
          setRouteError(
            errPayload.error || "Could not calculate estimate. Try again.",
          );
        }
        return;
      }

      setRouteData(payload as HomeServiceRouteResponse);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setRouteError(
        "Network error while calculating route. Please try again.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoadingRoute(false);
      }
    }
  }, []);

  const fetchReverseGeocode = useCallback(async (coords: LatLng) => {
    reverseAbortRef.current?.abort();
    const controller = new AbortController();
    reverseAbortRef.current = controller;

    setLoadingAddress(true);

    try {
      const response = await fetch(
        `/api/home-service/reverse?lat=${encodeURIComponent(coords.lat)}&lng=${encodeURIComponent(coords.lng)}`,
        { signal: controller.signal },
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data =
        (await response.json()) as HomeServiceReverseGeocodeResponse;
      if (controller.signal.aborted) return;

      setSelectedPlace({
        primaryText: data.primaryText,
        secondaryText: data.secondaryText,
        formatted: data.formatted,
        isFallback: data.isFallback,
      });
      setSearchQuery(data.isFallback ? "" : data.primaryText);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setSelectedPlace({
        primaryText: "Pinned location in Bohol",
        secondaryText: `${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(4)}° E`,
        formatted: `Pinned location in Bohol (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
        isFallback: true,
      });
    } finally {
      if (!controller.signal.aborted) {
        setLoadingAddress(false);
      }
    }
  }, []);

  const selectDestination = useCallback(
    (
      coords: LatLng,
      options?: { presetPlace?: SelectedPlaceInfo; focusCamera?: boolean },
    ) => {
      if (!isWithinBohol(coords)) {
        setOutOfBoundsMessage(OUT_OF_BOHOL_MESSAGE);
        return;
      }

      setOutOfBoundsMessage(null);
      setGeolocationError(null);
      setRouteError(null);
      setSelectedCoords(coords);

      if (options?.focusCamera) {
        setFocusNonce((prev) => prev + 1);
      }

      if (options?.presetPlace) {
        reverseAbortRef.current?.abort();
        setLoadingAddress(false);
        setSelectedPlace(options.presetPlace);
        setSearchQuery(options.presetPlace.primaryText);
      } else {
        setSelectedPlace(null);
        void fetchReverseGeocode(coords);
      }

      void fetchRouteEstimate(coords);
    },
    [fetchReverseGeocode, fetchRouteEstimate],
  );

  const handleSelectPlace = useCallback(
    (place: HomeServicePlaceSuggestion) => {
      selectDestination(place.coords, {
        presetPlace: {
          primaryText: place.primaryText,
          secondaryText: place.secondaryText,
          formatted: place.formatted,
        },
        focusCamera: true,
      });
    },
    [selectDestination],
  );

  const handleMapPick = useCallback(
    (coords: LatLng) => {
      selectDestination(coords);
    },
    [selectDestination],
  );

  const handleConfirmAdjustPin = useCallback(
    (coords: LatLng) => {
      setIsAdjustingPin(false);
      selectDestination(coords);
    },
    [selectDestination],
  );

  const handleClearSearch = useCallback(() => {
    routeAbortRef.current?.abort();
    reverseAbortRef.current?.abort();
    setSearchQuery("");
    setSelectedCoords(null);
    setSelectedPlace(null);
    setRouteData(null);
    setLoadingRoute(false);
    setLoadingAddress(false);
    setOutOfBoundsMessage(null);
    setRouteError(null);
    setGeolocationError(null);
    setMobileSheetExpanded(false);
  }, []);

  const handleUseMyLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeolocationError("Location access is not supported in this browser.");
      return;
    }

    setLocatingUser(true);
    setGeolocationError(null);
    setOutOfBoundsMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocatingUser(false);
        const coords: LatLng = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        if (!isWithinBohol(coords)) {
          setGeolocationError(
            "Your current location is outside Bohol. Search or tap a spot in Bohol instead.",
          );
          return;
        }
        selectDestination(coords, { focusCamera: true });
      },
      (error) => {
        setLocatingUser(false);
        if (error.code === error.PERMISSION_DENIED) {
          setGeolocationError(
            "Location permission was denied. Search your area or tap on the map instead.",
          );
        } else {
          setGeolocationError(
            "Could not detect your location. Try searching or pinning on the map.",
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, [selectDestination]);

  const handleRecenterBohol = useCallback(() => {
    setOutOfBoundsMessage(null);
    setRecenterNonce((prev) => prev + 1);
  }, []);

  const handleRetryRoute = useCallback(() => {
    if (!selectedCoords) return;
    void fetchRouteEstimate(selectedCoords);
  }, [selectedCoords, fetchRouteEstimate]);

  const handleEnterAdjustPin = useCallback(() => {
    setOutOfBoundsMessage(null);
    setMobileSheetExpanded(false);
    setIsAdjustingPin(true);
  }, []);

  return (
    <div className="min-h-svh bg-canvas flex flex-col">
      {/* Focused Estimator Header (matches /book h-18 height) */}
      <header className="sticky top-0 z-30 border-b surface shrink-0">
        <div className="max-w-7xl mx-auto px-page h-18 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display text-subheading tracking-tight text-dark shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-4 rounded-sm"
          >
            CORTEssentials
          </Link>

          <BackButton
            label="Home service"
            onClick={() => navigate(HOME_SERVICE_URL)}
          />
        </div>
      </header>

      {/* Main Estimator Canvas: Desktop Split / Mobile Full-Bleed Map + Sheet */}
      <main className="relative flex-1 h-[calc(100svh-4.5rem)] lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)] overflow-hidden">
        {/* Desktop Left Panel */}
        <aside
          aria-label="Home service price estimator"
          className="hidden lg:flex lg:flex-col h-full bg-light border-r border-border-default overflow-y-auto"
        >
          <div className="p-5 space-y-5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-dark">
                Home service estimator
              </h1>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Search an address or tap anywhere in Bohol to estimate your home
                service price.
              </p>
            </div>

            <HomeServiceSearch
              value={searchQuery}
              onValueChange={setSearchQuery}
              onSelectPlace={handleSelectPlace}
              onClear={handleClearSearch}
              onUseMyLocation={handleUseMyLocation}
              locatingUser={locatingUser}
              geolocationError={geolocationError}
              disabled={isAdjustingPin}
            />

            <HomeServiceEstimateCard
              selectedCoords={selectedCoords}
              selectedPlace={selectedPlace}
              routeData={routeData}
              loadingRoute={loadingRoute}
              loadingAddress={loadingAddress}
              outOfBoundsMessage={outOfBoundsMessage}
              routeError={routeError}
              onAdjustPin={handleEnterAdjustPin}
              onRecenterBohol={handleRecenterBohol}
              onRetryRoute={handleRetryRoute}
            />
          </div>
        </aside>

        {/* Full-bleed Map Area (Right pane on desktop, full viewport on mobile) */}
        <section
          aria-label="Bohol map"
          className="relative h-full w-full overflow-hidden"
        >
          {/* Mobile Floating Search Bar */}
          {!isAdjustingPin && (
            <div className="lg:hidden absolute top-3 inset-x-3 z-20">
              <HomeServiceSearch
                value={searchQuery}
                onValueChange={setSearchQuery}
                onSelectPlace={handleSelectPlace}
                onClear={handleClearSearch}
                onUseMyLocation={handleUseMyLocation}
                locatingUser={locatingUser}
                geolocationError={geolocationError}
                placeholder="Search in Bohol or tap map"
                className="shadow-sm rounded-xl"
              />
            </div>
          )}

          <HomeServiceMap
            selectedCoords={selectedCoords}
            routeData={routeData}
            isAdjustingPin={isAdjustingPin}
            recenterNonce={recenterNonce}
            focusNonce={focusNonce}
            onMapPick={handleMapPick}
            onConfirmAdjustPin={handleConfirmAdjustPin}
            onCancelAdjustPin={() => setIsAdjustingPin(false)}
          />

          {/* Mobile Bottom Sheet */}
          {!isAdjustingPin && (
            <div className="lg:hidden fixed inset-x-0 bottom-0 z-20 bg-light border-t border-border-default rounded-t-2xl shadow-bar-up pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                aria-expanded={mobileSheetExpanded}
                aria-label={
                  mobileSheetExpanded
                    ? "Collapse estimate details"
                    : "Expand estimate details"
                }
                onClick={() => setMobileSheetExpanded((prev) => !prev)}
                className="w-full pt-2.5 pb-1.5 flex flex-col items-center cursor-pointer"
              >
                <span className="h-1 w-9 rounded-full bg-border-hover" />
              </button>

              {mobileSheetExpanded ? (
                <div className="px-4 pb-2 max-h-[68svh] overflow-y-auto">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-dark">
                      Price estimate
                    </h2>
                    <button
                      type="button"
                      onClick={() => setMobileSheetExpanded(false)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-dark cursor-pointer"
                    >
                      <span>Hide</span>
                      <LuChevronDown size={14} aria-hidden="true" />
                    </button>
                  </div>

                  <HomeServiceEstimateCard
                    selectedCoords={selectedCoords}
                    selectedPlace={selectedPlace}
                    routeData={routeData}
                    loadingRoute={loadingRoute}
                    loadingAddress={loadingAddress}
                    outOfBoundsMessage={outOfBoundsMessage}
                    routeError={routeError}
                    onAdjustPin={handleEnterAdjustPin}
                    onRecenterBohol={handleRecenterBohol}
                    onRetryRoute={handleRetryRoute}
                  />
                </div>
              ) : (
                <div className="px-4 pb-1 space-y-2.5">
                  {outOfBoundsMessage && (
                    <div
                      role="alert"
                      className="rounded-lg bg-danger-subtle border border-danger-border px-3 py-2 flex items-center justify-between gap-2 text-xs text-danger"
                    >
                      <span className="truncate">{outOfBoundsMessage}</span>
                      <button
                        type="button"
                        onClick={handleRecenterBohol}
                        className="font-medium underline shrink-0 cursor-pointer"
                      >
                        Recenter
                      </button>
                    </div>
                  )}

                  {!selectedCoords ? (
                    <div className="flex items-center justify-between gap-3 py-1">
                      <button
                        type="button"
                        onClick={() => setMobileSheetExpanded(true)}
                        className="min-w-0 text-left cursor-pointer"
                      >
                        <p className="text-sm font-semibold text-dark">
                          Tap anywhere in Bohol
                        </p>
                        <p className="text-xs text-muted truncate mt-0.5">
                          From ₱180 · See rate guide
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={handleEnterAdjustPin}
                        className="btn-primary h-9 min-h-9 px-3.5 text-xs shrink-0"
                      >
                        <LuCrosshair size={14} aria-hidden="true" />
                        <span>Set pin</span>
                      </button>
                    </div>
                  ) : loadingRoute && !routeData ? (
                    <div className="flex items-center justify-between gap-3 py-1.5">
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-5 w-20" />
                        <Skeleton className="h-3.5 w-40" />
                      </div>
                      <Skeleton className="h-9 w-24 rounded-lg shrink-0" />
                    </div>
                  ) : routeData ? (
                    <div className="flex items-center justify-between gap-3 py-1">
                      <button
                        type="button"
                        onClick={() => setMobileSheetExpanded(true)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl font-semibold tracking-tight text-dark tabular-nums">
                            ₱{routeData.pricing.totalPhp}
                          </span>
                          <span className="text-xs text-muted tabular-nums">
                            {routeData.source === "at_shop"
                              ? "At shop"
                              : `${routeData.pricing.distanceKm.toFixed(1)} km · ~${formatTravelDuration(routeData.durationSeconds)}`}
                          </span>
                        </div>
                        <p className="text-xs text-secondary truncate mt-0.5 flex items-center gap-1">
                          <span className="truncate">
                            {selectedPlace?.primaryText ??
                              (loadingAddress
                                ? "Finding address…"
                                : "Pinned location in Bohol")}
                          </span>
                          <LuChevronUp
                            size={13}
                            className="text-muted shrink-0"
                            aria-hidden="true"
                          />
                        </p>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleEnterAdjustPin}
                          aria-label="Adjust pin"
                          title="Adjust pin"
                          className="btn-outline h-9 w-9 min-h-9 px-0"
                        >
                          <LuCrosshair size={15} aria-hidden="true" />
                        </button>
                        <a
                          href={MESSENGER_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-primary h-9 min-h-9 px-3.5 text-xs"
                        >
                          <span>DM</span>
                          <LuExternalLink size={13} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ) : routeError ? (
                    <div className="flex items-center justify-between gap-3 py-1">
                      <p className="text-xs text-danger truncate">
                        {routeError}
                      </p>
                      <button
                        type="button"
                        onClick={handleRetryRoute}
                        className="btn-outline h-8 min-h-8 px-3 text-xs shrink-0"
                      >
                        Retry
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
