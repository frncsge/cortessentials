import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { LuCalendar, LuSearch, LuSlidersHorizontal, LuX } from "react-icons/lu";
import { useDismiss } from "../hooks/useDismiss";
import type { BookingStatus } from "../types/bookingType";
import {
  formatCompactDate,
  formatDisplayDate,
  getMonthStart,
} from "../utils/date";
import Calendar from "./Calendar";
import FilterChip from "./FilterChip";
import PopoverPanel, { PopoverFooter } from "./PopoverPanel";
import TogglePill from "./TogglePill";

export type FilterServiceOption = {
  id: string;
  name: string;
};

type BookingFilterBarProps = {
  leading?: ReactNode;
  count?: ReactNode;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedDate: string | null;
  todayStr: string;
  calendarMonth: Date;
  onCalendarMonthChange: (month: Date) => void;
  onSelectDate: (date: string) => void;
  onClearDate: () => void;
  onCalendarOpenChange: (isOpen: boolean) => void;
  calendarHighlightedDates: Set<string>;
  selectedStatuses: BookingStatus[];
  onToggleStatus: (status: BookingStatus) => void;
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  serviceOptions: FilterServiceOption[];
  onResetFilters: () => void;
  onClearAll: () => void;
};

type OpenPopover = "calendar" | "filter" | null;

const STATUS_OPTIONS: { value: BookingStatus; label: string }[] = [
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function BookingFilterBar({
  leading,
  count,
  searchQuery,
  onSearchChange,
  selectedDate,
  todayStr,
  calendarMonth,
  onCalendarMonthChange,
  onSelectDate,
  onClearDate,
  onCalendarOpenChange,
  calendarHighlightedDates,
  selectedStatuses,
  onToggleStatus,
  selectedServiceIds,
  onToggleService,
  serviceOptions,
  onResetFilters,
  onClearAll,
}: BookingFilterBarProps) {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const barRowRef = useRef<HTMLDivElement>(null);
  const calendarButtonRef = useRef<HTMLButtonElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const calendarPopoverRef = useRef<HTMLDivElement>(null);
  const filterPopoverRef = useRef<HTMLDivElement>(null);

  const activeFilterCount = selectedStatuses.length + selectedServiceIds.length;
  const hasActiveChips = selectedDate !== null || activeFilterCount > 0;
  const serviceNameById = new Map(serviceOptions.map((s) => [s.id, s.name]));

  const handleDismiss = useCallback(() => {
    setOpenPopover(null);
  }, []);

  useEffect(() => {
    onCalendarOpenChange(openPopover === "calendar");
  }, [openPopover, onCalendarOpenChange]);

  useDismiss({
    isOpen: openPopover !== null,
    containerRef,
    additionalRefs: [calendarPopoverRef, filterPopoverRef],
    onDismiss: handleDismiss,
    returnFocusRef:
      openPopover === "calendar" ? calendarButtonRef : filterButtonRef,
  });

  const handleToggleCalendar = () => {
    const next = openPopover === "calendar" ? null : "calendar";
    setOpenPopover(next);

    if (next === "calendar" && selectedDate) {
      onCalendarMonthChange(getMonthStart(selectedDate));
    }
  };

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {(leading || count) && (
          <div className="flex items-baseline justify-between gap-3 min-w-0">
            <div className="min-w-0">{leading}</div>
            {count && <div className="shrink-0 lg:hidden">{count}</div>}
          </div>
        )}

        <div className="flex items-center gap-3 w-full lg:w-auto">
          {count && <div className="hidden lg:block shrink-0">{count}</div>}

          <div
            ref={barRowRef}
            className="flex items-stretch gap-2 w-full lg:w-auto"
          >
          {/* Search input */}
          <div className="relative flex-1 lg:flex-none lg:w-64 min-w-0">
            <LuSearch
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search"
              aria-label="Search bookings"
              className={`w-full h-full rounded-lg pl-9 py-2 text-base sm:text-sm bg-surface-subtle border border-transparent text-dark placeholder:text-muted/75 focus:outline-none focus:border-border-hover transition ${
                searchQuery ? "pr-8" : "pr-3"
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted hover:text-dark hover:bg-hover-subtle cursor-pointer transition"
              >
                <LuX size={14} />
              </button>
            )}
          </div>

          {/* Calendar date filter button */}
          <button
            ref={calendarButtonRef}
            type="button"
            onClick={handleToggleCalendar}
            aria-label={
              selectedDate
                ? `Filter by date (${formatDisplayDate(selectedDate)})`
                : "Filter by date"
            }
            title={
              selectedDate
                ? `Filtered date: ${formatDisplayDate(selectedDate)}`
                : "Filter by date"
            }
            aria-expanded={openPopover === "calendar"}
            aria-haspopup="dialog"
            className={`btn-outline px-3! py-2! text-sm shrink-0 ${
              selectedDate ? "border-dark!" : ""
            }`}
          >
            <LuCalendar size={15} aria-hidden="true" />
            {selectedDate && (
              <span className="hidden sm:inline tabular-nums">
                {selectedDate === todayStr
                  ? "Today"
                  : formatCompactDate(selectedDate)}
              </span>
            )}
          </button>

          {/* Filter button */}
          <button
            ref={filterButtonRef}
            type="button"
            onClick={() =>
              setOpenPopover((prev) => (prev === "filter" ? null : "filter"))
            }
            aria-expanded={openPopover === "filter"}
            aria-haspopup="dialog"
            className={`btn-outline px-3.5! py-2! text-sm shrink-0 ${
              activeFilterCount > 0 ? "border-dark!" : ""
            }`}
          >
            <LuSlidersHorizontal size={15} aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-dark text-light text-xs font-medium tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

        {/* Anchored calendar popover */}
        <PopoverPanel
          isOpen={openPopover === "calendar"}
          anchorRef={barRowRef}
          panelRef={calendarPopoverRef}
          ariaLabel="Filter by date"
          width={260}
          className="space-y-3"
        >
          <Calendar
            embedded
            currentMonth={calendarMonth}
            selectedDate={selectedDate}
            onMonthChange={onCalendarMonthChange}
            onSelectDate={(date) => {
              onSelectDate(date);
              setOpenPopover(null);
            }}
            highlightedDates={calendarHighlightedDates}
          />

          <PopoverFooter
            actionLabel={selectedDate ? "Reset to today" : "Jump to today"}
            onAction={() => {
              onClearDate();
              setOpenPopover(null);
            }}
            onDone={() => setOpenPopover(null)}
          />
        </PopoverPanel>

        {/* Anchored filter popover */}
        <PopoverPanel
          isOpen={openPopover === "filter"}
          anchorRef={barRowRef}
          panelRef={filterPopoverRef}
          ariaLabel="Filter bookings"
          className="space-y-4"
        >
          {/* Status filter */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted">Status</p>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_OPTIONS.map((option) => (
                <TogglePill
                  key={option.value}
                  label={option.label}
                  selected={selectedStatuses.includes(option.value)}
                  onClick={() => onToggleStatus(option.value)}
                />
              ))}
            </div>
          </div>

          {/* Service filter */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted">Service</p>
            {serviceOptions.length === 0 ? (
              <p className="text-xs text-muted italic">
                No services available.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                {serviceOptions.map((service) => (
                  <TogglePill
                    key={service.id}
                    label={service.name}
                    selected={selectedServiceIds.includes(service.id)}
                    onClick={() => onToggleService(service.id)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Popover footer */}
          <PopoverFooter
            actionLabel="Reset"
            onAction={onResetFilters}
            actionDisabled={activeFilterCount === 0}
            onDone={() => setOpenPopover(null)}
          />
        </PopoverPanel>
          </div>
        </div>
      </div>

      {/* Removable active filter chips */}
      {hasActiveChips && (
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedDate && (
            <FilterChip
              icon={
                <LuCalendar
                  size={12}
                  aria-hidden="true"
                  className="text-muted"
                />
              }
              label={
                selectedDate === todayStr
                  ? `Today · ${formatCompactDate(selectedDate)}`
                  : formatDisplayDate(selectedDate)
              }
              removeAriaLabel={`Remove date filter ${formatDisplayDate(selectedDate)}`}
              tabularNums
              onRemove={onClearDate}
            />
          )}

          {selectedStatuses.map((status) => {
            const label =
              STATUS_OPTIONS.find((option) => option.value === status)?.label ??
              status;

            return (
              <FilterChip
                key={`status-${status}`}
                label={label}
                onRemove={() => onToggleStatus(status)}
              />
            );
          })}

          {selectedServiceIds.map((serviceId) => (
            <FilterChip
              key={`service-${serviceId}`}
              label={serviceNameById.get(serviceId) ?? "Service"}
              onRemove={() => onToggleService(serviceId)}
            />
          ))}

          <button
            type="button"
            onClick={onClearAll}
            className="px-1.5 py-1 text-xs font-medium text-muted hover:text-dark cursor-pointer transition"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
