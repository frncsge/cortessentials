import { useState } from "react";
import { BOOKING_WINDOW_OPTIONS } from "../constants/bookingWindow";
import { addDays, formatShortDisplayDate } from "../utils/date";
import { Skeleton } from "./Skeleton";
import TogglePill from "./TogglePill";

type BookingWindowCardProps = {
  maxAdvanceDays: number | null;
  todayStr: string;
  loading: boolean;
  onSave: (nextDays: number | null) => Promise<void>;
};

export default function BookingWindowCard({
  maxAdvanceDays,
  todayStr,
  loading,
  onSave,
}: BookingWindowCardProps) {
  // undefined means no unsaved selection (reflects saved maxAdvanceDays directly)
  const [pendingDays, setPendingDays] = useState<number | null | undefined>(
    undefined,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedDays =
    pendingDays === undefined ? maxAdvanceDays : pendingDays;
  const isDirty = pendingDays !== undefined && pendingDays !== maxAdvanceDays;

  const handleSelect = (value: number | null) => {
    setError(null);
    setPendingDays(value === maxAdvanceDays ? undefined : value);
  };

  const handleCancel = () => {
    setError(null);
    setPendingDays(undefined);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    try {
      await onSave(selectedDays);
      setPendingDays(undefined);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save booking window. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const previewDate =
    selectedDays !== null ? addDays(todayStr, selectedDays) : null;

  return (
    <div className="card p-6 space-y-4 flex flex-col">
      <div>
        <h2 className="ui-subheading">Booking Window</h2>
        <p className="text-sm text-muted mt-0.5">
          Choose how far in advance clients can book an appointment.
        </p>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      {loading ? (
        <div
          className="space-y-3"
          role="status"
          aria-label="Loading booking window"
        >
          <span className="sr-only">Loading booking window...</span>
          <div className="flex flex-wrap gap-2" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Skeleton key={n} className="h-8 w-20 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-4 w-60 max-w-full" />
        </div>
      ) : (
        <div className="space-y-3">
          <div
            role="group"
            aria-label="Booking advance window"
            className="flex flex-wrap gap-2"
          >
            {BOOKING_WINDOW_OPTIONS.map((option) => (
              <TogglePill
                key={option.label}
                label={option.label}
                selected={selectedDays === option.value}
                disabled={saving}
                onClick={() => handleSelect(option.value)}
              />
            ))}
          </div>

          <p className="text-sm text-muted">
            {previewDate ? (
              <>
                Clients can book through{" "}
                <span className="font-medium text-dark tabular-nums">
                  {formatShortDisplayDate(previewDate)}
                </span>
                .
              </>
            ) : (
              "Clients can book any open date with no advance limit."
            )}
          </p>
        </div>
      )}

      {isDirty && (
        <div className="flex items-center gap-2 self-end pt-1">
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving}
            className="btn-outline text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-primary text-sm"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      )}
    </div>
  );
}
