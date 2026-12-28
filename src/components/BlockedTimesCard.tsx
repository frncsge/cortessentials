import { useState, type FormEvent } from "react";
import { LuTrash2 } from "react-icons/lu";
import { getBlockColorSwatch } from "../constants/blockColors";
import type { BlockedTime } from "../types/scheduleType";
import { formatShortDisplayDate } from "../utils/date";
import { formatTime, minutesToTime, timeToMinutes } from "../utils/time";
import { FormInput, FormTextarea } from "./FormField";
import Modal, { ModalBody, ModalFooter } from "./Modal";
import { Skeleton } from "./Skeleton";

const PREFERRED_START_MIN = 12 * 60; // 12:00 PM
const PREFERRED_END_MIN = 13 * 60; // 1:00 PM
const DEFAULT_START_TIME = minutesToTime(PREFERRED_START_MIN);
const DEFAULT_END_TIME = minutesToTime(PREFERRED_END_MIN);
const DEFAULT_BLOCK_DURATION = 60;

function findOverlappingBlock(
  startMin: number,
  endMin: number,
  blockedTimes: BlockedTime[],
): BlockedTime | null {
  return (
    blockedTimes.find((block) => {
      const existingStart = timeToMinutes(block.start_time);
      const existingEnd = timeToMinutes(block.end_time);
      return startMin < existingEnd && endMin > existingStart;
    }) ?? null
  );
}

function getDefaultBlockRange(
  openTime: string | null,
  closeTime: string | null,
  blockedTimes: BlockedTime[],
): { start: string; end: string } {
  if (!openTime || !closeTime) {
    return { start: DEFAULT_START_TIME, end: DEFAULT_END_TIME };
  }

  const openMin = timeToMinutes(openTime);
  const closeMin = timeToMinutes(closeTime);
  if (closeMin <= openMin) {
    return { start: DEFAULT_START_TIME, end: DEFAULT_END_TIME };
  }

  if (
    PREFERRED_START_MIN >= openMin &&
    PREFERRED_END_MIN <= closeMin &&
    !findOverlappingBlock(PREFERRED_START_MIN, PREFERRED_END_MIN, blockedTimes)
  ) {
    return { start: DEFAULT_START_TIME, end: DEFAULT_END_TIME };
  }

  const clampedBlocks = blockedTimes
    .map((block) => ({
      start: Math.max(openMin, timeToMinutes(block.start_time)),
      end: Math.min(closeMin, timeToMinutes(block.end_time)),
    }))
    .filter((block) => block.end > block.start)
    .sort((a, b) => a.start - b.start);

  let cursor = openMin;
  for (const block of clampedBlocks) {
    if (block.start > cursor) {
      return {
        start: minutesToTime(cursor),
        end: minutesToTime(
          Math.min(block.start, cursor + DEFAULT_BLOCK_DURATION),
        ),
      };
    }
    cursor = Math.max(cursor, block.end);
  }

  if (cursor < closeMin) {
    return {
      start: minutesToTime(cursor),
      end: minutesToTime(Math.min(closeMin, cursor + DEFAULT_BLOCK_DURATION)),
    };
  }

  return {
    start: minutesToTime(openMin),
    end: minutesToTime(Math.min(closeMin, openMin + DEFAULT_BLOCK_DURATION)),
  };
}

export type BlockedTimePayload = {
  start_time: string;
  end_time: string;
  reason: string | null;
};

type BlockedTimesCardProps = {
  selectedDate: string;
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
  selectedDate,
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
  const [startTime, setStartTime] = useState(DEFAULT_START_TIME);
  const [endTime, setEndTime] = useState(DEFAULT_END_TIME);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalShakeKey, setModalShakeKey] = useState(0);

  const handleOpenForm = () => {
    const { start, end } = getDefaultBlockRange(
      openTime,
      closeTime,
      blockedTimes,
    );
    setStartTime(start);
    setEndTime(end);
    setReason("");
    setError(null);
    setIsAdding(true);
  };

  const handleCloseModal = () => {
    if (saving) return;
    setError(null);
    setIsAdding(false);
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();

    if (!startTime || !endTime) {
      setError("Please enter both start and end times.");
      setModalShakeKey((prev) => prev + 1);
      return;
    }

    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);

    if (endMin <= startMin) {
      setError("End time must be after start time.");
      setModalShakeKey((prev) => prev + 1);
      return;
    }

    if (openTime && closeTime) {
      const openMin = timeToMinutes(openTime);
      const closeMin = timeToMinutes(closeTime);
      if (startMin < openMin || endMin > closeMin) {
        setError(
          `Break must be within the scheduled hours (${formatTime(openTime)} – ${formatTime(closeTime)}).`,
        );
        setModalShakeKey((prev) => prev + 1);
        return;
      }
    }

    const conflict = findOverlappingBlock(startMin, endMin, blockedTimes);
    if (conflict) {
      const conflictStart = timeToMinutes(conflict.start_time);
      const conflictEnd = timeToMinutes(conflict.end_time);
      const rangeLabel = `${formatTime(conflict.start_time)} – ${formatTime(conflict.end_time)}`;
      setError(
        conflictStart === startMin && conflictEnd === endMin
          ? `This time range is already set as a break (${rangeLabel}).`
          : `Overlaps with an existing break (${rangeLabel}).`,
      );
      setModalShakeKey((prev) => prev + 1);
      onActiveBlockChange?.(conflict.id);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onAdd({
        start_time: startTime,
        end_time: endTime,
        reason: reason.trim() || null,
      });
      setIsAdding(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save break. Please try again.",
      );
      setModalShakeKey((prev) => prev + 1);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Remove this break? Clients will be able to book during this window again.",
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
          <h3 className="font-medium mb-1">Breaks &amp; Time Off</h3>
          <p className="text-sm text-muted">
            Pause bookings for lunch, errands, or personal time.
          </p>
        </div>

        {!loading && openTime && closeTime && (
          <button
            type="button"
            onClick={handleOpenForm}
            className="btn-outline text-sm shrink-0"
          >
            + Add break
          </button>
        )}
      </div>

      {loading ? (
        <div
          className="divide-y divide-border-subtle"
          role="status"
          aria-label="Loading breaks and time off"
        >
          <span className="sr-only">Loading breaks and time off...</span>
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
        <p className="pt-2 italic text-sm text-muted">
          No breaks or time off for this day.
        </p>
      ) : (
        <div className="divide-y divide-border-subtle">
          {blockedTimes.map((block, index) => {
            const isActive = activeBlockId === block.id;
            const swatch = getBlockColorSwatch(index);

            return (
              <div
                key={block.id}
                onMouseEnter={() => onActiveBlockChange?.(block.id)}
                onMouseLeave={() => onActiveBlockChange?.(null)}
                onClick={() =>
                  onActiveBlockChange?.(isActive ? null : block.id)
                }
                className={`py-2.5 px-2.5 -mx-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors duration-150 ease-out motion-reduce:transition-none ${
                  isActive ? "bg-surface-subtle" : "hover:bg-hover-subtle"
                }`}
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium tabular-nums">
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full shrink-0 ${swatch.dot}`}
                    />
                    <span>
                      {formatTime(block.start_time)} –{" "}
                      {formatTime(block.end_time)}
                    </span>
                  </p>
                  {block.reason && (
                    <p className="text-sm text-muted pl-4">{block.reason}</p>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Delete break"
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

      {/* Add Break Modal */}
      <Modal
        isOpen={isAdding}
        onClose={handleCloseModal}
        title="Add break"
        subtitle={
          <p className="text-sm text-muted">
            {formatShortDisplayDate(selectedDate)}
          </p>
        }
        size="sm"
      >
        <form
          onSubmit={handleAdd}
          noValidate
          className="flex flex-col min-h-0 flex-1"
        >
          <ModalBody className="space-y-4">
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <FormInput
                  id="break-start-time"
                  label="Start time"
                  type="time"
                  min={openTime ?? undefined}
                  max={closeTime ?? undefined}
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    setError(null);
                  }}
                  hasError={Boolean(error)}
                  shakeKey={modalShakeKey}
                  className="tabular-nums"
                />
                <FormInput
                  id="break-end-time"
                  label="End time"
                  type="time"
                  min={openTime ?? undefined}
                  max={closeTime ?? undefined}
                  value={endTime}
                  onChange={(e) => {
                    setEndTime(e.target.value);
                    setError(null);
                  }}
                  hasError={Boolean(error)}
                  shakeKey={modalShakeKey}
                  className="tabular-nums"
                />
              </div>

              {error && <p className="text-xs text-danger">{error}</p>}
            </div>

            <FormTextarea
              id="break-reason"
              label="Reason"
              optional
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Lunch break, quick errand"
            />

            {openTime && closeTime && (
              <p className="text-xs text-muted tabular-nums">
                Scheduled hours: {formatTime(openTime)} –{" "}
                {formatTime(closeTime)}
              </p>
            )}
          </ModalBody>

          <ModalFooter align="end">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCloseModal}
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
                {saving ? "Adding..." : "Save break"}
              </button>
            </div>
          </ModalFooter>
        </form>
      </Modal>
    </div>
  );
}
