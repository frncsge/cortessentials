import { useState } from "react";
import type { DateOverride, WeeklyHour } from "../types/scheduleType";
import { formatTime } from "../utils/time";
import { Skeleton } from "./Skeleton";

type OverrideMode = "default" | "custom" | "closed";

export type DateOverridePayload = {
  is_closed: boolean;
  start_time: string | null;
  end_time: string | null;
};

type DateOverrideCardProps = {
  weeklyHour?: WeeklyHour;
  override?: DateOverride;
  loading: boolean;
  onSave: (payload: DateOverridePayload) => Promise<void>;
  onReset: () => Promise<void>;
};

const MODE_OPTIONS: { value: OverrideMode; label: string }[] = [
  { value: "default", label: "Weekly default" },
  { value: "custom", label: "Custom hours" },
  { value: "closed", label: "Closed all day" },
];

export default function DateOverrideCard({
  weeklyHour,
  override,
  loading,
  onSave,
  onReset,
}: DateOverrideCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [mode, setMode] = useState<OverrideMode>("default");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEdit = () => {
    if (override) {
      setMode(override.is_closed ? "closed" : "custom");
    } else {
      setMode("default");
    }

    setStartTime(
      (override?.start_time ?? weeklyHour?.start_time ?? "09:00").slice(0, 5),
    );
    setEndTime(
      (override?.end_time ?? weeklyHour?.end_time ?? "17:00").slice(0, 5),
    );
    setError(null);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (mode === "custom" && endTime <= startTime) {
      setError("End time must be after start time.");
      return;
    }

    setSaving(true);
    setError(null);

    if (mode === "default") {
      await onReset();
    } else if (mode === "closed") {
      await onSave({ is_closed: true, start_time: null, end_time: null });
    } else {
      await onSave({
        is_closed: false,
        start_time: startTime,
        end_time: endTime,
      });
    }

    setSaving(false);
    setIsEditing(false);
  };

  const getStatusLabel = () => {
    if (override) {
      if (override.is_closed) return "Closed (override)";
      if (override.start_time && override.end_time) {
        return `${formatTime(override.start_time)} – ${formatTime(override.end_time)} (custom hours)`;
      }
    }

    if (weeklyHour?.is_open && weeklyHour.start_time && weeklyHour.end_time) {
      return `${formatTime(weeklyHour.start_time)} – ${formatTime(weeklyHour.end_time)} (weekly default)`;
    }

    return "Closed (weekly default)";
  };

  const isClosedByDefault = !weeklyHour?.is_open;
  const visibleOptions = MODE_OPTIONS.filter(
    (option) =>
      option.value !== "closed" || !isClosedByDefault || override?.is_closed,
  );

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-medium mb-1">Scheduled Hours</h3>

          {loading ? (
            <div role="status" aria-label="Loading scheduled hours">
              <span className="sr-only">Loading scheduled hours...</span>
              <Skeleton className="h-4 w-48 max-w-full mt-1" />
            </div>
          ) : (
            <p className="text-sm text-muted">{getStatusLabel()}</p>
          )}
        </div>

        {loading ? (
          <Skeleton className="h-9 w-16 rounded-lg shrink-0" />
        ) : (
          !isEditing && (
            <button
              type="button"
              onClick={handleEdit}
              className="btn-outline text-sm"
            >
              Edit
            </button>
          )
        )}
      </div>

      {isEditing && (
        <div className="space-y-4 pt-3">
          <div className="space-y-2.5">
            {visibleOptions.map((option) => (
              <div key={option.value} className="space-y-2">
                <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="override-mode"
                    value={option.value}
                    checked={mode === option.value}
                    onChange={() => {
                      setMode(option.value);
                      setError(null);
                    }}
                    className="w-4 h-4 accent-dark cursor-pointer"
                  />
                  <span
                    className={
                      mode === option.value ? "font-medium" : "text-muted"
                    }
                  >
                    {option.label}
                  </span>
                </label>

                {option.value === "custom" && mode === "custom" && (
                  <div className="flex items-center gap-2 pl-6">
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => {
                        setStartTime(e.target.value);
                        setError(null);
                      }}
                      className="input-field w-auto text-sm py-1.5"
                    />
                    <span className="text-sm text-muted">to</span>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => {
                        setEndTime(e.target.value);
                        setError(null);
                      }}
                      className="input-field w-auto text-sm py-1.5"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setIsEditing(false);
              }}
              disabled={saving}
              className="btn-outline text-sm hover:bg-danger-subtle! hover:text-danger! hover:border-danger-border!"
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
        </div>
      )}
    </div>
  );
}
