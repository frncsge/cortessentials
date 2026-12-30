import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  LuLoaderCircle,
  LuLocateFixed,
  LuMapPin,
  LuSearch,
  LuX,
} from "react-icons/lu";
import type {
  HomeServiceAutocompleteResponse,
  HomeServicePlaceSuggestion,
} from "../../shared/homeService";
import { useDismiss } from "../hooks/useDismiss";

const AUTOCOMPLETE_DEBOUNCE_MS = 350;
const MIN_SEARCH_CHARS = 2;

type HomeServiceSearchProps = {
  value: string;
  onValueChange: (next: string) => void;
  onSelectPlace: (place: HomeServicePlaceSuggestion) => void;
  onClear: () => void;
  onUseMyLocation: () => void;
  locatingUser: boolean;
  geolocationError: string | null;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

export default function HomeServiceSearch({
  value,
  onValueChange,
  onSelectPlace,
  onClear,
  onUseMyLocation,
  locatingUser,
  geolocationError,
  disabled = false,
  placeholder = "Search barangay, street, or landmark in Bohol",
  className = "",
}: HomeServiceSearchProps) {
  const [suggestions, setSuggestions] = useState<HomeServicePlaceSuggestion[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const listboxId = useId();

  const cancelPendingSearch = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  }, []);

  useEffect(() => cancelPendingSearch, [cancelPendingSearch]);

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, []);

  useDismiss({
    isOpen,
    containerRef,
    onDismiss: closeDropdown,
    returnFocusRef: inputRef,
  });

  const handleSelect = (place: HomeServicePlaceSuggestion) => {
    cancelPendingSearch();
    setLoading(false);
    setSuggestions([]);
    setHasSearched(false);
    setIsOpen(false);
    setActiveIndex(-1);
    onSelectPlace(place);
    inputRef.current?.blur();
  };

  const handleInputChange = (next: string) => {
    onValueChange(next);
    cancelPendingSearch();

    const trimmed = next.trim();
    if (trimmed.length < MIN_SEARCH_CHARS) {
      setSuggestions([]);
      setHasSearched(false);
      setLoading(false);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setLoading(true);
    setIsOpen(true);

    debounceTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/home-service/autocomplete?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as HomeServiceAutocompleteResponse;
        const nextSuggestions = Array.isArray(data.suggestions)
          ? data.suggestions
          : [];
        setSuggestions(nextSuggestions);
        setHasSearched(true);
        setActiveIndex(nextSuggestions.length > 0 ? 0 : -1);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setSuggestions([]);
        setHasSearched(true);
        setActiveIndex(-1);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, AUTOCOMPLETE_DEBOUNCE_MS);
  };

  const handleClear = () => {
    cancelPendingSearch();
    setLoading(false);
    setSuggestions([]);
    setHasSearched(false);
    setIsOpen(false);
    setActiveIndex(-1);
    onClear();
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1,
      );
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const target = suggestions[activeIndex];
      if (target) handleSelect(target);
    }
  };

  const showDropdown =
    isOpen &&
    value.trim().length >= MIN_SEARCH_CHARS &&
    (loading || hasSearched);

  return (
    <div ref={containerRef} className={`relative ${className}`.trim()}>
      <div className="flex items-center gap-1.5 rounded-xl bg-light border border-border-strong px-3 h-11 focus-within:border-dark focus-within:ring-2 focus-within:ring-dark/10 transition">
        <LuSearch
          size={16}
          className="text-muted shrink-0"
          aria-hidden="true"
        />

        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search location in Bohol"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 && suggestions[activeIndex]
              ? `${listboxId}-option-${activeIndex}`
              : undefined
          }
          autoComplete="off"
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          className="w-full min-w-0 bg-transparent text-base sm:text-sm text-dark placeholder:text-muted/75 focus:outline-none disabled:opacity-50"
        />

        {loading && (
          <LuLoaderCircle
            size={15}
            className="text-muted animate-spin shrink-0"
            aria-hidden="true"
          />
        )}

        {value.length > 0 && !loading && (
          <button
            type="button"
            onClick={handleClear}
            disabled={disabled}
            aria-label="Clear search"
            className="p-1 rounded-md text-muted hover:text-dark hover:bg-hover-subtle cursor-pointer transition-colors"
          >
            <LuX size={15} aria-hidden="true" />
          </button>
        )}

        <span className="h-5 w-px bg-border-default shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => {
            cancelPendingSearch();
            setLoading(false);
            closeDropdown();
            onUseMyLocation();
          }}
          disabled={disabled || locatingUser}
          title="Use my current location"
          aria-label="Use my current location"
          className="p-1.5 -mr-1 rounded-lg text-secondary hover:text-dark hover:bg-hover-subtle active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark cursor-pointer disabled:opacity-50 transition"
        >
          {locatingUser ? (
            <LuLoaderCircle
              size={16}
              className="animate-spin"
              aria-hidden="true"
            />
          ) : (
            <LuLocateFixed size={16} aria-hidden="true" />
          )}
        </button>
      </div>

      {geolocationError && (
        <p role="alert" className="mt-1.5 text-xs text-danger px-1">
          {geolocationError}
        </p>
      )}

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-xl bg-light border border-border-default overflow-hidden shadow-sm"
        >
          {loading && suggestions.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-muted flex items-center gap-2">
              <LuLoaderCircle
                size={14}
                className="animate-spin shrink-0"
                aria-hidden="true"
              />
              <span>Searching Bohol locations…</span>
            </div>
          ) : suggestions.length > 0 ? (
            <ul className="divide-y divide-border-subtle max-h-64 overflow-y-auto">
              {suggestions.map((place, index) => {
                const isActive = index === activeIndex;
                return (
                  <li
                    key={place.id}
                    id={`${listboxId}-option-${index}`}
                    role="option"
                    aria-selected={isActive}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        // Prevent input blur before selection completes
                        e.preventDefault();
                      }}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleSelect(place)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                        isActive ? "bg-surface-subtle" : "hover:bg-hover-subtle"
                      }`}
                    >
                      <LuMapPin
                        size={15}
                        className="text-muted shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-dark truncate">
                          {place.primaryText}
                        </span>
                        {place.secondaryText && (
                          <span className="block text-xs text-muted truncate mt-0.5">
                            {place.secondaryText}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-3.5 py-3 text-xs text-muted">
              No Bohol locations matched. Try a nearby town or tap directly on
              the map.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
