import { useCallback, useEffect, useState } from "react";
import {
  isWithinBohol,
  type HomeServicePlaceSuggestion,
  type LatLng,
} from "../../shared/homeService";
import HomeServiceEstimateCard, {
  EstimateLocationAlerts,
} from "../components/HomeServiceEstimateCard";
import HomeServiceMap from "../components/HomeServiceMap";
import HomeServiceMapControls from "../components/HomeServiceMapControls";
import HomeServiceMobileDrawer from "../components/HomeServiceMobileDrawer";
import HomeServiceSearch from "../components/HomeServiceSearch";
import Navbar from "../components/Navbar";
import { HOME_SERVICE_COPY } from "../constants/homeService";
import { navLinks } from "../constants/navLinks";
import { useGeolocation } from "../hooks/useGeolocation";
import {
  useHomeServiceEstimate,
  type SelectedPlaceInfo,
} from "../hooks/useHomeServiceEstimate";

export default function HomeServiceEstimate() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAdjustingPin, setIsAdjustingPin] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [pinHintDismissed, setPinHintDismissed] = useState(false);
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [focusNonce, setFocusNonce] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleRouteLoaded = useCallback(() => {
    setMobileSheetExpanded(true);
  }, []);

  const handlePlaceResolved = useCallback((place: SelectedPlaceInfo) => {
    setSearchQuery(place.isFallback ? "" : place.primaryText);
  }, []);

  const {
    selectedCoords,
    selectedPlace,
    routeData,
    loadingRoute,
    loadingAddress,
    outOfBoundsMessage,
    routeError,
    selectDestination: selectEstimateDestination,
    retryRoute,
    clearEstimate,
    clearOutOfBounds,
  } = useHomeServiceEstimate({
    onRouteLoaded: handleRouteLoaded,
    onPlaceResolved: handlePlaceResolved,
  });

  const {
    locating: locatingUser,
    error: geolocationError,
    setError: setGeolocationError,
    clearError: clearGeolocationError,
    requestLocation,
  } = useGeolocation();

  const selectDestination = useCallback(
    (
      coords: LatLng,
      options?: { presetPlace?: SelectedPlaceInfo; focusCamera?: boolean },
    ) => {
      const accepted = selectEstimateDestination(coords, {
        presetPlace: options?.presetPlace,
      });
      if (!accepted) return;

      clearGeolocationError();
      setPinHintDismissed(true);

      if (options?.focusCamera) {
        setFocusNonce((prev) => prev + 1);
      }
      if (options?.presetPlace) {
        setSearchQuery(options.presetPlace.primaryText);
      }
    },
    [selectEstimateDestination, clearGeolocationError],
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
    clearEstimate();
    clearGeolocationError();
    setSearchQuery("");
    setMobileSheetExpanded(false);
  }, [clearEstimate, clearGeolocationError]);

  const handleUseMyLocation = useCallback(() => {
    clearOutOfBounds();
    requestLocation((coords) => {
      if (!isWithinBohol(coords)) {
        setGeolocationError(HOME_SERVICE_COPY.geoOutsideBohol);
        return;
      }
      selectDestination(coords, { focusCamera: true });
    });
  }, [
    clearOutOfBounds,
    requestLocation,
    setGeolocationError,
    selectDestination,
  ]);

  const handleRecenterBohol = useCallback(() => {
    clearOutOfBounds();
    setRecenterNonce((prev) => prev + 1);
  }, [clearOutOfBounds]);

  const handleEnterAdjustPin = useCallback(() => {
    clearOutOfBounds();
    setMobileSheetExpanded(false);
    setPinHintDismissed(true);
    setIsAdjustingPin(true);
  }, [clearOutOfBounds]);

  const handleMapInteract = useCallback(() => {
    setMobileSheetExpanded(false);
  }, []);

  const hasSelection = selectedCoords !== null;

  return (
    <div className="h-dvh bg-canvas flex flex-col">
      <Navbar sectionLinks={navLinks} />

      {/* Main Estimator Canvas: Full-Bleed Map + Floating Overlays */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        <section
          aria-label="Bohol map"
          className="absolute inset-0 overflow-hidden"
        >
          {/* Desktop / Tablet Floating Estimate Card (Top-Left) */}
          {!isAdjustingPin && (
            <aside
              aria-label="Home service price estimate"
              className="hidden sm:block absolute top-4 left-4 md:top-6 md:left-6 xl:top-8 xl:left-8 z-20 w-72 md:w-80 xl:w-88"
            >
              <HomeServiceEstimateCard
                hasSelection={hasSelection}
                selectedPlace={selectedPlace}
                routeSummary={routeData}
                loadingRoute={loadingRoute}
                loadingAddress={loadingAddress}
                outOfBoundsMessage={outOfBoundsMessage}
                geolocationError={geolocationError}
                routeError={routeError}
                onClearPin={handleClearSearch}
                onRecenterBohol={handleRecenterBohol}
                onDismissGeolocationError={clearGeolocationError}
                onRetryRoute={retryRoute}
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
            recenterNonce={recenterNonce}
            focusNonce={focusNonce}
            onMapInteract={handleMapInteract}
            onConfirmAdjustPin={handleConfirmAdjustPin}
            onCancelAdjustPin={() => setIsAdjustingPin(false)}
            renderControls={({ zoomIn, zoomOut }) => (
              <HomeServiceMapControls
                hasSelectedLocation={hasSelection}
                isAdjustingPin={isAdjustingPin}
                locatingUser={locatingUser}
                showPinHint={!pinHintDismissed}
                onEnterAdjustPin={handleEnterAdjustPin}
                onUseMyLocation={handleUseMyLocation}
                onRecenterBohol={handleRecenterBohol}
                onZoomIn={zoomIn}
                onZoomOut={zoomOut}
              />
            )}
          />

          {/* Mobile Bottom Drawer + Riding Floating Controls */}
          {!isAdjustingPin && (
            <HomeServiceMobileDrawer
              expanded={mobileSheetExpanded}
              onExpandedChange={setMobileSheetExpanded}
              hasSelection={hasSelection}
              placeLabel={selectedPlace?.primaryText ?? null}
              routeSummary={routeData}
              loadingRoute={loadingRoute}
              loadingAddress={loadingAddress}
              locatingUser={locatingUser}
              routeError={routeError}
              onEnterAdjustPin={handleEnterAdjustPin}
              onUseMyLocation={handleUseMyLocation}
              onRecenterBohol={handleRecenterBohol}
              onRetryRoute={retryRoute}
              alerts={
                <EstimateLocationAlerts
                  outOfBoundsMessage={outOfBoundsMessage}
                  geolocationError={geolocationError}
                  onRecenterBohol={handleRecenterBohol}
                  onDismissGeolocationError={clearGeolocationError}
                  compact
                />
              }
            >
              <HomeServiceEstimateCard
                hasSelection={hasSelection}
                selectedPlace={selectedPlace}
                routeSummary={routeData}
                loadingRoute={loadingRoute}
                loadingAddress={loadingAddress}
                outOfBoundsMessage={outOfBoundsMessage}
                geolocationError={geolocationError}
                routeError={routeError}
                onClearPin={handleClearSearch}
                onRecenterBohol={handleRecenterBohol}
                onDismissGeolocationError={clearGeolocationError}
                onRetryRoute={retryRoute}
                variant="bare"
              />
            </HomeServiceMobileDrawer>
          )}
        </section>
      </main>
    </div>
  );
}
