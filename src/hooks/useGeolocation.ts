import { useCallback, useState } from "react";
import type { LatLng } from "../../shared/homeService";
import {
  GEOLOCATION_OPTIONS,
  HOME_SERVICE_COPY,
} from "../constants/homeService";

type UseGeolocationOptions = {
  positionOptions?: PositionOptions;
  unsupportedMessage?: string;
  deniedMessage?: string;
  unavailableMessage?: string;
};

export function useGeolocation({
  positionOptions = GEOLOCATION_OPTIONS,
  unsupportedMessage = HOME_SERVICE_COPY.geoUnsupported,
  deniedMessage = HOME_SERVICE_COPY.geoDenied,
  unavailableMessage = HOME_SERVICE_COPY.geoUnavailable,
}: UseGeolocationOptions = {}) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const requestLocation = useCallback(
    (onSuccess: (coords: LatLng) => void) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        setError(unsupportedMessage);
        return;
      }

      setLocating(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocating(false);
          onSuccess({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (geoError) => {
          setLocating(false);
          if (geoError.code === geoError.PERMISSION_DENIED) {
            setError(deniedMessage);
          } else {
            setError(unavailableMessage);
          }
        },
        positionOptions,
      );
    },
    [positionOptions, unsupportedMessage, deniedMessage, unavailableMessage],
  );

  return {
    locating,
    error,
    setError,
    clearError,
    requestLocation,
  };
}
