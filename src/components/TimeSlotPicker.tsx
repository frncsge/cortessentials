import { Skeleton } from "./Skeleton";
import { formatDisplayDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";

const SKELETON_SLOT_COUNT = 8;
const MORNING_END_HOUR = 12;
const AFTERNOON_END_HOUR = 17;

type TimePeriod = {
  id: "morning" | "afternoon" | "evening";
  label: string;
  slots: string[];
};

function groupSlotsByPeriod(slots: string[]): TimePeriod[] {
  const morning: string[] = [];
  const afternoon: string[] = [];
  const evening: string[] = [];

  for (const slot of slots) {
    const hour = Number(slot.split(":")[0]);
    if (hour < MORNING_END_HOUR) {
      morning.push(slot);
    } else if (hour < AFTERNOON_END_HOUR) {
      afternoon.push(slot);
    } else {
      evening.push(slot);
    }
  }

  return [
    { id: "morning" as const, label: "Morning", slots: morning },
    { id: "afternoon" as const, label: "Afternoon", slots: afternoon },
    { id: "evening" as const, label: "Evening", slots: evening },
  ].filter((group) => group.slots.length > 0);
}

type TimeSlotPickerProps = {
  selectedDate: string | null;
  availableSlots: string[];
  selectedTime: string | null;
  onSelectTime: (time: string) => void;
  loading: boolean;
  isClosed: boolean;
  isOutOfWindow?: boolean;
  noOpeningsAnywhere?: boolean;
  totalDuration: number;
};

export default function TimeSlotPicker({
  selectedDate,
  availableSlots,
  selectedTime,
  onSelectTime,
  loading,
  isClosed,
  isOutOfWindow = false,
  noOpeningsAnywhere = false,
  totalDuration,
}: TimeSlotPickerProps) {
  const showSlotCount =
    !loading &&
    Boolean(selectedDate) &&
    !isClosed &&
    !isOutOfWindow &&
    availableSlots.length > 0;
  const periodGroups = groupSlotsByPeriod(availableSlots);
  const durationLabel = formatDuration(totalDuration);

  const emptyMessage = !selectedDate
    ? noOpeningsAnywhere
      ? `No times available for a ${durationLabel} session in the current booking window.`
      : "Select a day on the calendar to view available times."
    : isOutOfWindow
      ? "This date is outside the current booking window."
      : isClosed
        ? "The shop is closed on this day."
        : availableSlots.length === 0
          ? `No slots left for a ${durationLabel} session on this day.`
          : null;

  return (
    <section
      aria-label="Available times"
      className="card p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-dark">
            Available Times
          </h2>
          {selectedDate && (
            <p className="text-xs text-muted mt-0.5">
              {formatDisplayDate(selectedDate)}
            </p>
          )}
        </div>
        {showSlotCount && (
          <span className="text-xs font-medium text-muted tabular-nums shrink-0">
            {availableSlots.length}{" "}
            {availableSlots.length === 1 ? "slot" : "slots"}
          </span>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          role="status"
          aria-label="Loading available times"
        >
          <span className="sr-only">Loading available times...</span>
          {Array.from({ length: SKELETON_SLOT_COUNT }, (_, idx) => (
            <Skeleton key={idx} className="h-11 sm:h-10 rounded-lg" />
          ))}
        </div>
      ) : emptyMessage ? (
        <p className="text-sm text-muted py-1">{emptyMessage}</p>
      ) : (
        <div className="space-y-4">
          {periodGroups.map((group) => (
            <div key={group.id} className="space-y-2">
              <h3 className="text-xs font-medium text-secondary">
                {group.label}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {group.slots.map((slot) => {
                  const isSelected = selectedTime === slot;

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onSelectTime(slot)}
                      aria-pressed={isSelected}
                      className={`min-h-11 sm:min-h-10 px-2.5 rounded-lg text-sm font-medium tabular-nums border cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 transition-[background-color,border-color,color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
                        isSelected
                          ? "bg-dark text-light border-dark"
                          : "bg-light text-dark border-border-strong hover:bg-hover-subtle hover:border-border-hover"
                      }`}
                    >
                      {formatTime(slot)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
