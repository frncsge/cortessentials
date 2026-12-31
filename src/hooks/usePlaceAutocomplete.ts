import { useCallback, useEffect, useRef, useState } from "react";
import type { HomeServicePlaceSuggestion } from "../../shared/homeService";
import { HOME_SERVICE_SEARCH_CONFIG } from "../constants/homeService";
import { fetchPlaceSuggestions } from "../services/homeServiceApi";

type UsePlaceAutocompleteOptions = {
  minChars?: number;
  debounceMs?: number;
  onResults?: (suggestions: HomeServicePlaceSuggestion[]) => void;
};

export function usePlaceAutocomplete({
  minChars = HOME_SERVICE_SEARCH_CONFIG.minChars,
  debounceMs = HOME_SERVICE_SEARCH_CONFIG.debounceMs,
  onResults,
}: UsePlaceAutocompleteOptions = {}) {
  const [suggestions, setSuggestions] = useState<HomeServicePlaceSuggestion[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);

  const debounceTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const onResultsRef = useRef(onResults);

  useEffect(() => {
    onResultsRef.current = onResults;
  }, [onResults]);

  const cancel = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, []);

  useEffect(() => cancel, [cancel]);

  const reset = useCallback(() => {
    cancel();
    setLoading(false);
    setSuggestions([]);
    setHasSearched(false);
    setRateLimited(false);
  }, [cancel]);

  const search = useCallback(
    (rawQuery: string): boolean => {
      cancel();

      const trimmed = rawQuery.trim();
      if (trimmed.length < minChars) {
        setSuggestions([]);
        setHasSearched(false);
        setRateLimited(false);
        setLoading(false);
        return false;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setLoading(true);
      setRateLimited(false);

      debounceTimerRef.current = window.setTimeout(async () => {
        try {
          const result = await fetchPlaceSuggestions(
            trimmed,
            controller.signal,
          );
          if (controller.signal.aborted) return;

          if (result.status === "rate_limited") {
            setSuggestions([]);
            setRateLimited(true);
            setHasSearched(true);
            onResultsRef.current?.([]);
            return;
          }

          setSuggestions(result.suggestions);
          setRateLimited(false);
          setHasSearched(true);
          onResultsRef.current?.(result.suggestions);
        } catch (err) {
          if ((err as { name?: string })?.name === "AbortError") return;
          setSuggestions([]);
          setRateLimited(false);
          setHasSearched(true);
          onResultsRef.current?.([]);
        } finally {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        }
      }, debounceMs);

      return true;
    },
    [cancel, debounceMs, minChars],
  );

  return {
    suggestions,
    loading,
    hasSearched,
    rateLimited,
    search,
    cancel,
    reset,
  };
}
