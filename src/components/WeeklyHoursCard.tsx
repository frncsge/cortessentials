import { useState } from "react";
import type { WeeklyHour } from "../types/scheduleType";
import { formatTime } from "../utils/time";
import { Skeleton } from "./Skeleton";

type WeeklyHoursCardProps = {
  weeklyHours: WeeklyHour[];
  loading: boolean;
  onSave: (updated: WeeklyHour[]) => Promise<void>;
};

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function WeeklyHoursCard({
  weeklyHours,
  loading,
  onSave,
}: WeeklyHoursCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<WeeklyHour[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEdit = () => {
    setDraft(weeklyHours);
    setError(null);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setError(null);
    setIsEditing(false);
  };

  const updateDay = (dayOfWeek: number, changes: Partial<WeeklyHour>) => {
    setError(null);
    setDraft((prev) =>
      prev.map((day) =>
        day.day_of_week === dayOfWeek ? { ...day, ...changes } : day,
      ),
    );
  };

  const handleSave = async () => {
    for (const day of draft) {
      if (day.is_open) {
        if (!day.start_time || !day.end_time) {
          setError(`Please set hours for ${DAY_NAMES[day.day_of_week]}.`);
          return;
        }
        if (day.end_time.slice(0, 5) <= day.start_time.slice(0, 5)) {
          setError(
            `End time must be after start time for ${DAY_NAMES[day.day_of_week]}.`,
          );
          return;
        }
      }
    }

    setSaving(true);
    await onSave(draft);
    setSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="card p-6 space-y-4 flex flex-col">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="ui-subheading">Weekly Hours</h2>
          <p className="text-sm text-muted mt-0.5">
            Your default repeating schedule each week.
          </p>
        </div>

        {!isEditing &&
          (loading ? (
            <Skeleton className="h-9 w-16 rounded-lg shrink-0" />
          ) : (
            weeklyHours.length > 0 && (
              <button
                type="button"
                onClick={handleEdit}
                className="btn-outline text-sm shrink-0"
              >
                Edit
              </button>
            )
          ))}
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      {loading ? (
        <div
          className="divide-y divide-border-subtle"
          role="status"
          aria-label="Loading weekly hours"
        >
          <span className="sr-only">Loading weekly hours...</span>
          {DAY_NAMES.map((day) => (
            <div
              key={day}
              className="py-3 flex items-center justify-between"
              aria-hidden="true"
            >
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-36" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-border-subtle">
          {isEditing
            ? draft.map((day) => (
                <div
                  key={day.day_of_week}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <label className="flex items-center gap-3 cursor-pointer w-full">
                    <input
                      type="checkbox"
                      checked={day.is_open}
                      onChange={(e) =>
                        updateDay(day.day_of_week, {
                          is_open: e.target.checked,
                          start_time: day.start_time ?? "09:00",
                          end_time: day.end_time ?? "17:00",
                        })
                      }
                      className="w-4 h-4 accent-dark cursor-pointer"
                    />
                    <span
                      className={`text-sm ${day.is_open ? "font-medium" : "text-muted"}`}
                    >
                      {DAY_NAMES[day.day_of_week]}
                    </span>
                    {!day.is_open && (
                      <span className="text-sm text-muted ml-auto">Closed</span>
                    )}
                  </label>

                  {day.is_open && (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={(day.start_time ?? "09:00").slice(0, 5)}
                        onChange={(e) =>
                          updateDay(day.day_of_week, {
                            start_time: e.target.value,
                          })
                        }
                        className="input-field w-auto text-sm py-1.5"
                      />
                      <span className="text-muted text-sm">to</span>
                      <input
                        type="time"
                        value={(day.end_time ?? "17:00").slice(0, 5)}
                        onChange={(e) =>
                          updateDay(day.day_of_week, {
                            end_time: e.target.value,
                          })
                        }
                        className="input-field w-auto text-sm py-1.5"
                      />
                    </div>
                  )}
                </div>
              ))
            : weeklyHours.map((day) => (
                <div
                  key={day.day_of_week}
                  className="py-3 flex items-center justify-between text-sm"
                >
                  <span className={day.is_open ? "font-medium" : "text-muted"}>
                    {DAY_NAMES[day.day_of_week]}
                  </span>
                  <span
                    className={`tabular-nums ${day.is_open ? "" : "text-muted"}`}
                  >
                    {day.is_open && day.start_time && day.end_time
                      ? `${formatTime(day.start_time)} – ${formatTime(day.end_time)}`
                      : "Closed"}
                  </span>
                </div>
              ))}
        </div>
      )}
      {isEditing && (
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
