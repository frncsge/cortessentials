import {
  useCallback,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  LuLoaderCircle,
  LuMapPin,
  LuSearch,
  LuX,
} from "react-icons/lu";
import type { HomeServicePlaceSuggestion } from "../../shared/homeService";
import {
  HOME_SERVICE_COPY,
  HOME_SERVICE_SEARCH_CONFIG,
} from "../constants/homeService";
import { useDismiss } from "../hooks/useDismiss";
import { usePlaceAutocomplete } from "../hooks/usePlaceAutocomplete";

type HomeServiceSearchProps = {
  value: string;
  onValueChange: (next: string) => void;
  onSelectPlace: (place: HomeServicePlaceSuggestion) => void;
  onClear: () => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

export default function HomeServiceSearch({
  value,
  onValueChange,
  onSelectPlace,
  onClear,
  disabled = false,
  placeholder = HOME_SERVICE_COPY.searchPlaceholder,
  className = "",
}: HomeServiceSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const listboxId = useId();

  const handleAutocompleteResults = useCallback(
    (nextSuggestions: HomeServicePlaceSuggestion[]) => {
      setActiveIndex(nextSuggestions.length > 0 ? 0 : -1);
    },
    [],
  );

  const { suggestions, loading, hasSearched, rateLimited, search, reset } =
    usePlaceAutocomplete({
      minChars: HOME_SERVICE_SEARCH_CONFIG.minChars,
      debounceMs: HOME_SERVICE_SEARCH_CONFIG.debounceMs,
      onResults: handleAutocompleteResults,
    });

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
    reset();
    setIsOpen(false);
    setActiveIndex(-1);
    onSelectPlace(place);
    inputRef.current?.blur();
  };

  const handleInputChange = (next: string) => {
    onValueChange(next);
    const startedSearch = search(next);
    setIsOpen(startedSearch);
    if (!startedSearch) {
      setActiveIndex(-1);
    }
  };

  const handleClear = () => {
    reset();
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
    value.trim().length >= HOME_SERVICE_SEARCH_CONFIG.minChars &&
    (loading || hasSearched);

  return (
    <div ref={containerRef} className={`relative ${className}`.trim()}>
      <div className="flex items-center gap-2 rounded-2xl map-surface px-4 h-12 focus-within:border-dark focus-within:ring-2 focus-within:ring-dark/10 transition">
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
            size={16}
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
            className="h-8 w-8 -mr-2 inline-flex items-center justify-center rounded-lg text-muted hover:text-dark hover:bg-hover-subtle cursor-pointer transition-colors"
          >
            <LuX size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-2 rounded-2xl map-surface overflow-hidden"
        >
          {loading && suggestions.length === 0 ? (
            <div className="p-4 text-xs text-muted flex items-center gap-2">
              <LuLoaderCircle
                size={14}
                className="animate-spin shrink-0"
                aria-hidden="true"
              />
              <span>{HOME_SERVICE_COPY.searchingLocations}</span>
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
                      className={`w-full text-left px-4 py-2 flex items-start gap-2 cursor-pointer transition-colors ${
                        isActive ? "bg-surface-subtle" : "hover:bg-hover-subtle"
                      }`}
                    >
                      <LuMapPin
                        size={16}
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
          ) : rateLimited ? (
            <div className="p-4 text-xs text-warning bg-warning-subtle">
              {HOME_SERVICE_COPY.searchRateLimited}
            </div>
          ) : (
            <div className="p-4 text-xs text-muted">
              {HOME_SERVICE_COPY.searchEmpty}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
