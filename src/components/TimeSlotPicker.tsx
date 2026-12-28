import { LuCalendarOff, LuClock } from "react-icons/lu";
import EmptyStateBox from "./EmptyStateBox";
import { Skeleton } from "./Skeleton";
import { formatDisplayDate } from "../utils/date";
import { formatDuration, formatTime } from "../utils/time";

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
    if (hour < 12) {
      morning.push(slot);
    } else if (hour < 17) {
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
  selectedDate: string;
  availableSlots: string[];
  selectedTime: string | null;
  onSelectTime: (time: string) => void;
  loading: boolean;
  isClosed: boolean;
  isOutOfWindow?: boolean;
  hasOpenDateInMonth: boolean;
  canBrowseOtherMonths?: boolean;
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
  hasOpenDateInMonth,
  canBrowseOtherMonths = true,
  totalDuration,
}: TimeSlotPickerProps) {
  const showSlotCount =
    !loading &&
    hasOpenDateInMonth &&
    !isClosed &&
    !isOutOfWindow &&
    availableSlots.length > 0;
  const periodGroups = groupSlotsByPeriod(availableSlots);

  return (
    <section
      aria-label="Available times"
      className="card p-6 space-y-5 border-border-default"
    >
      {/* Header */}
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="ui-subheading">Available Times</h2>
          <p className="text-xs text-muted mt-0.5">
            {formatDisplayDate(selectedDate)}
          </p>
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
          className="grid grid-cols-2 sm:grid-cols-3 gap-2"
          role="status"
          aria-label="Loading available times"
        >
          <span className="sr-only">Loading available times...</span>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-11 rounded-lg" />
          ))}
        </div>
      ) : !hasOpenDateInMonth ? (
        <EmptyStateBox
          icon={<LuCalendarOff size={18} />}
          title={
            canBrowseOtherMonths
              ? "No open dates this month"
              : "No open dates available"
          }
          description={
            canBrowseOtherMonths
              ? "Try checking another month on the calendar."
              : "There are no open dates within the current booking window."
          }
        />
      ) : isOutOfWindow ? (
        <EmptyStateBox
          icon={<LuCalendarOff size={18} />}
          title="Outside booking window"
          description="Pick an available date within the open booking window."
        />
      ) : isClosed ? (
        <EmptyStateBox
          icon={<LuCalendarOff size={18} />}
          title="Closed on this day"
          description="Pick another available date on the calendar."
        />
      ) : availableSlots.length === 0 ? (
        <EmptyStateBox
          icon={<LuClock size={18} />}
          title="No slots left"
          description={`No times available for a ${formatDuration(totalDuration)} session on this day.`}
        />
      ) : (
        <div className="space-y-4">
          {periodGroups.map((group) => (
            <div key={group.id} className="space-y-2">
              <h3 className="text-xs font-medium text-secondary">
                {group.label}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {group.slots.map((slot) => {
                  const isSelected = selectedTime === slot;

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => onSelectTime(slot)}
                      aria-pressed={isSelected}
                      className={`min-h-11 px-3 rounded-lg text-sm font-medium tabular-nums border cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 transition-[background-color,border-color,color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 ${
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
