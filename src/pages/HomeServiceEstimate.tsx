import { useCallback, useEffect, useRef, useState } from "react";
import {
  FALLBACK_PIN_LABEL,
  HOME_SERVICE_API,
  isWithinBohol,
  type HomeServicePlaceSuggestion,
  type HomeServiceReverseGeocodeResponse,
  type HomeServiceRouteErrorResponse,
  type HomeServiceRouteResponse,
  type LatLng,
} from "../../shared/homeService";
import HomeServiceEstimateCard, {
  type SelectedPlaceInfo,
} from "../components/HomeServiceEstimateCard";
import HomeServiceMap from "../components/HomeServiceMap";
import HomeServiceMobileDrawer from "../components/HomeServiceMobileDrawer";
import HomeServiceSearch from "../components/HomeServiceSearch";
import Navbar from "../components/Navbar";
import {
  GEOLOCATION_OPTIONS,
  HOME_SERVICE_COPY,
} from "../constants/homeService";
import { navLinks } from "../constants/navLinks";

export default function HomeServiceEstimate() {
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
  const [pinHintDismissed, setPinHintDismissed] = useState(false);
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [focusNonce, setFocusNonce] = useState(0);

  const routeAbortRef = useRef<AbortController | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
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
      const response = await fetch(HOME_SERVICE_API.route, {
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
          setOutOfBoundsMessage(errPayload.error || HOME_SERVICE_COPY.outOfBohol);
        } else {
          setRouteError(errPayload.error || HOME_SERVICE_COPY.routeCalcError);
        }
        return;
      }

      setRouteData(payload as HomeServiceRouteResponse);
      setMobileSheetExpanded(true);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setRouteError(HOME_SERVICE_COPY.routeNetworkError);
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
        `${HOME_SERVICE_API.reverse}?lat=${encodeURIComponent(coords.lat)}&lng=${encodeURIComponent(coords.lng)}`,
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
    (
      coords: LatLng,
      options?: { presetPlace?: SelectedPlaceInfo; focusCamera?: boolean },
    ) => {
      if (!isWithinBohol(coords)) {
        setOutOfBoundsMessage(HOME_SERVICE_COPY.outOfBohol);
        return;
      }

      setOutOfBoundsMessage(null);
      setGeolocationError(null);
      setRouteError(null);
      setPinHintDismissed(true);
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
      setGeolocationError(HOME_SERVICE_COPY.geoUnsupported);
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
          setGeolocationError(HOME_SERVICE_COPY.geoOutsideBohol);
          return;
        }
        selectDestination(coords, { focusCamera: true });
      },
      (error) => {
        setLocatingUser(false);
        if (error.code === error.PERMISSION_DENIED) {
          setGeolocationError(HOME_SERVICE_COPY.geoDenied);
        } else {
          setGeolocationError(HOME_SERVICE_COPY.geoUnavailable);
        }
      },
      GEOLOCATION_OPTIONS,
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
    setPinHintDismissed(true);
    setIsAdjustingPin(true);
  }, []);

  const handleMapInteract = useCallback(() => {
    setMobileSheetExpanded(false);
  }, []);

  return (
    <div className="min-h-svh bg-canvas flex flex-col">
      <Navbar sectionLinks={navLinks} />

      {/* Main Estimator Canvas: Full-Bleed Map + Floating Overlays */}
      <main className="relative flex-1 h-[calc(100svh-4.5rem)] overflow-hidden">
        <section
          aria-label="Bohol map"
          className="relative h-full w-full overflow-hidden"
        >
          {/* Desktop / Tablet Floating Estimate Card (Top-Left) */}
          {!isAdjustingPin && (
            <aside
              aria-label="Home service price estimate"
              className="hidden sm:block absolute top-4 left-4 md:top-6 md:left-6 xl:top-8 xl:left-8 z-20 w-72 md:w-80 xl:w-88"
            >
              <HomeServiceEstimateCard
                selectedCoords={selectedCoords}
                selectedPlace={selectedPlace}
                routeData={routeData}
                loadingRoute={loadingRoute}
                loadingAddress={loadingAddress}
                outOfBoundsMessage={outOfBoundsMessage}
                geolocationError={geolocationError}
                routeError={routeError}
                onClearPin={handleClearSearch}
                onRecenterBohol={handleRecenterBohol}
                onDismissGeolocationError={() => setGeolocationError(null)}
                onRetryRoute={handleRetryRoute}
                variant="floating"
              />
            </aside>
          )}

          {/* Floating Search Bar (Full-Width on Mobile, Right of Card on sm–md, Centered on lg+) */}
          {!isAdjustingPin && (
            <div className="absolute top-4 inset-x-4 z-30 sm:left-80 sm:right-4 md:top-6 md:left-92 md:right-6 md:max-w-md md:ml-auto lg:ml-0 lg:max-w-none lg:right-auto lg:left-1/2 lg:-translate-x-1/2 lg:w-76 xl:top-8 xl:w-104">
              <HomeServiceSearch
                value={searchQuery}
                onValueChange={setSearchQuery}
                onSelectPlace={handleSelectPlace}
                onClear={handleClearSearch}
                placeholder={HOME_SERVICE_COPY.searchPlaceholder}
              />
            </div>
          )}

          <HomeServiceMap
            selectedCoords={selectedCoords}
            routeData={routeData}
            isAdjustingPin={isAdjustingPin}
            locatingUser={locatingUser}
            showPinHint={!pinHintDismissed}
            recenterNonce={recenterNonce}
            focusNonce={focusNonce}
            onMapInteract={handleMapInteract}
            onEnterAdjustPin={handleEnterAdjustPin}
            onUseMyLocation={handleUseMyLocation}
            onRecenterBohol={handleRecenterBohol}
            onConfirmAdjustPin={handleConfirmAdjustPin}
            onCancelAdjustPin={() => setIsAdjustingPin(false)}
          />

          {/* Mobile Bottom Drawer + Riding Floating Controls */}
          {!isAdjustingPin && (
            <HomeServiceMobileDrawer
              expanded={mobileSheetExpanded}
              onExpandedChange={setMobileSheetExpanded}
              selectedCoords={selectedCoords}
              selectedPlace={selectedPlace}
              routeData={routeData}
              loadingRoute={loadingRoute}
              loadingAddress={loadingAddress}
              locatingUser={locatingUser}
              outOfBoundsMessage={outOfBoundsMessage}
              geolocationError={geolocationError}
              routeError={routeError}
              onEnterAdjustPin={handleEnterAdjustPin}
              onUseMyLocation={handleUseMyLocation}
              onRecenterBohol={handleRecenterBohol}
              onClearPin={handleClearSearch}
              onDismissGeolocationError={() => setGeolocationError(null)}
              onRetryRoute={handleRetryRoute}
            />
          )}
        </section>
      </main>
    </div>
  );
}
