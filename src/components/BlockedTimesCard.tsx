import { useState } from "react";
import { LuTrash2 } from "react-icons/lu";
import type { BlockedTime } from "../types/scheduleType";
import { formatTime } from "../utils/time";
import { Skeleton } from "./Skeleton";

export type BlockedTimePayload = {
  start_time: string;
  end_time: string;
  reason: string | null;
};

type BlockedTimesCardProps = {
  blockedTimes: BlockedTime[];
  openTime: string | null;
  closeTime: string | null;
  activeBlockId?: string | null;
  onActiveBlockChange?: (id: string | null) => void;
  loading: boolean;
  onAdd: (payload: BlockedTimePayload) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

export default function BlockedTimesCard({
  blockedTimes,
  openTime,
  closeTime,
  activeBlockId = null,
  onActiveBlockChange,
  loading,
  onAdd,
  onDelete,
}: BlockedTimesCardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [startTime, setStartTime] = useState("12:00");
  const [endTime, setEndTime] = useState("13:00");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOpenForm = () => {
    setStartTime("12:00");
    setEndTime("13:00");
    setReason("");
    setError(null);
    setIsAdding(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();

    if (endTime <= startTime) {
      setError("End time must be after start time.");
      return;
    }

    if (
      openTime &&
      closeTime &&
      (startTime < openTime || endTime > closeTime)
    ) {
      setError(
        `Blocked time must be within the scheduled hours (${formatTime(openTime)} – ${formatTime(closeTime)}).`,
      );
      return;
    }

    setSaving(true);
    setError(null);
    await onAdd({
      start_time: startTime,
      end_time: endTime,
      reason: reason.trim() || null,
    });
    setSaving(false);
    setIsAdding(false);
  };

  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Remove this blocked time? Clients will be able to book during this window again.",
      )
    ) {
      return;
    }

    setDeletingId(id);
    await onDelete(id);
    if (activeBlockId === id) {
      onActiveBlockChange?.(null);
    }
    setDeletingId(null);
  };

  return (
    <div className="card p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-medium mb-1">Blocked Times</h3>
          <p className="text-sm text-muted">
            Block off breaks or errands during open hours.
          </p>
        </div>

        {!isAdding && !loading && openTime && closeTime && (
          <button
            type="button"
            onClick={handleOpenForm}
            className="btn-outline text-sm shrink-0"
          >
            + Add block
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleAdd} noValidate className="space-y-3">
          <div className="flex items-center gap-2 pt-3">
            <input
              type="time"
              min={openTime ?? undefined}
              max={closeTime ?? undefined}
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
              min={openTime ?? undefined}
              max={closeTime ?? undefined}
              value={endTime}
              onChange={(e) => {
                setEndTime(e.target.value);
                setError(null);
              }}
              className="input-field w-auto text-sm py-1.5"
            />
          </div>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional, e.g. Lunch break)"
            className="input-field text-sm py-2 resize-none"
          />

          {error && <p className="text-sm text-danger">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setIsAdding(false);
              }}
              disabled={saving}
              className="btn-outline text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary text-sm"
            >
              {saving ? "Adding..." : "Save"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div
          className="divide-y divide-border-subtle"
          role="status"
          aria-label="Loading blocked times"
        >
          <span className="sr-only">Loading blocked times...</span>
          {[1, 2].map((n) => (
            <div
              key={n}
              className="py-2.5 flex items-center justify-between gap-3"
              aria-hidden="true"
            >
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3.5 w-24" />
              </div>
              <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
            </div>
          ))}
        </div>
      ) : blockedTimes.length === 0 ? (
        !isAdding && (
          <p className="pt-2 italic text-sm text-muted">
            No blocked times for this day.
          </p>
        )
      ) : (
        <div className="divide-y divide-border-subtle">
          {blockedTimes.map((block) => {
            const isActive = activeBlockId === block.id;

            return (
              <div
                key={block.id}
                onMouseEnter={() => onActiveBlockChange?.(block.id)}
                onMouseLeave={() => onActiveBlockChange?.(null)}
                onClick={() =>
                  onActiveBlockChange?.(isActive ? null : block.id)
                }
                className={`py-2.5 px-2.5 -mx-2.5 rounded-lg flex items-center justify-between gap-3 cursor-pointer transition-[background-color,box-shadow] duration-150 ease-out motion-reduce:transition-none ${
                  isActive
                    ? "bg-surface-subtle ring-1 ring-inset ring-border-strong"
                    : "hover:bg-hover-subtle"
                }`}
              >
                <div>
                  <p className="text-sm font-medium tabular-nums">
                    {formatTime(block.start_time)} –{" "}
                    {formatTime(block.end_time)}
                  </p>
                  {block.reason && (
                    <p className="text-sm text-muted">{block.reason}</p>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Delete blocked time"
                  disabled={deletingId === block.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(block.id);
                  }}
                  className="p-2 rounded-lg text-muted hover:bg-danger-subtle hover:text-danger disabled:opacity-50 cursor-pointer transition shrink-0"
                >
                  <LuTrash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
