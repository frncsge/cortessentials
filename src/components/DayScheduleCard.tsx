import { useState, type FormEvent } from "react";
import { LuBan, LuClock, LuRotateCcw } from "react-icons/lu";
import type {
  BlockedTime,
  DateOverride,
  WeeklyHour,
} from "../types/scheduleType";
import { formatShortDisplayDate } from "../utils/date";
import { formatTime } from "../utils/time";
import ActionMenu, { type ActionMenuItem } from "./ActionMenu";
import DayTimelineBar from "./DayTimelineBar";
import { FormInput } from "./FormField";
import Modal, { ModalBody, ModalFooter } from "./Modal";
import { Skeleton } from "./Skeleton";

export type DateOverridePayload = {
  is_closed: boolean;
  start_time: string | null;
  end_time: string | null;
};

type DayScheduleCardProps = {
  selectedDate: string;
  isToday: boolean;
  weekdayName: string;
  weeklyHour?: WeeklyHour;
  override?: DateOverride;
  blockedTimes: BlockedTime[];
  activeBlockId: string | null;
  onActiveBlockChange: (id: string | null) => void;
  shakeKey?: number;
  loading: boolean;
  onSave: (payload: DateOverridePayload) => Promise<void>;
  onReset: () => Promise<void>;
};

export default function DayScheduleCard({
  selectedDate,
  isToday,
  weekdayName,
  weeklyHour,
  override,
  blockedTimes,
  activeBlockId,
  onActiveBlockChange,
  shakeKey = 0,
  loading,
  onSave,
  onReset,
}: DayScheduleCardProps) {
  const [isEditingHours, setIsEditingHours] = useState(false);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalShakeKey, setModalShakeKey] = useState(0);

  const weeklyIsOpen = Boolean(
    weeklyHour?.is_open && weeklyHour.start_time && weeklyHour.end_time,
  );
  const weeklyHoursLabel =
    weeklyIsOpen && weeklyHour?.start_time && weeklyHour?.end_time
      ? `${formatTime(weeklyHour.start_time)} – ${formatTime(weeklyHour.end_time)}`
      : null;

  const isCustomClosed = Boolean(override?.is_closed);
  const isCustomOpen = Boolean(
    override && !override.is_closed && override.start_time && override.end_time,
  );
  const isEffectiveOpen = override ? isCustomOpen : weeklyIsOpen;

  const effectiveHoursLabel = isCustomOpen && override?.start_time && override?.end_time
    ? `${formatTime(override.start_time)} – ${formatTime(override.end_time)}`
    : !override && weeklyHoursLabel
      ? weeklyHoursLabel
      : null;

  const savedOpenTime =
    isCustomOpen && override?.start_time
      ? override.start_time.slice(0, 5)
      : !override && weeklyIsOpen && weeklyHour?.start_time
        ? weeklyHour.start_time.slice(0, 5)
        : null;

  const savedCloseTime =
    isCustomOpen && override?.end_time
      ? override.end_time.slice(0, 5)
      : !override && weeklyIsOpen && weeklyHour?.end_time
        ? weeklyHour.end_time.slice(0, 5)
        : null;

  const getSourceNote = (): string => {
    if (isCustomOpen) {
      return "Edited hours";
    }

    if (isCustomClosed) {
      return weeklyHoursLabel
        ? `Closed for this date (usual ${weekdayName}s: ${weeklyHoursLabel})`
        : `Closed for this date`;
    }

    if (weeklyHoursLabel) {
      return `Follows ${weekdayName} weekly hours`;
    }

    return `Closed every ${weekdayName} by weekly schedule`;
  };

  const handleStartEditHours = () => {
    setStartTime(
      (override?.start_time ?? weeklyHour?.start_time ?? "09:00").slice(0, 5),
    );
    setEndTime(
      (override?.end_time ?? weeklyHour?.end_time ?? "17:00").slice(0, 5),
    );
    setError(null);
    setIsEditingHours(true);
  };

  const handleCloseModal = () => {
    if (saving) return;
    setError(null);
    setIsEditingHours(false);
  };

  const weeklyStart = weeklyHour?.start_time?.slice(0, 5) ?? null;
  const weeklyEnd = weeklyHour?.end_time?.slice(0, 5) ?? null;
  const matchesWeeklyOpen =
    weeklyIsOpen && startTime === weeklyStart && endTime === weeklyEnd;
  const isHoursUnchanged =
    isEffectiveOpen &&
    startTime === savedOpenTime &&
    endTime === savedCloseTime;

  const handleSaveCustomHours = async (e: FormEvent) => {
    e.preventDefault();

    if (!startTime || !endTime) {
      setError("Please enter both start and end times.");
      setModalShakeKey((prev) => prev + 1);
      return;
    }

    if (endTime <= startTime) {
      setError("End time must be after start time.");
      setModalShakeKey((prev) => prev + 1);
      return;
    }

    if (isHoursUnchanged) {
      setIsEditingHours(false);
      return;
    }

    if (matchesWeeklyOpen) {
      if (!override) {
        setIsEditingHours(false);
        return;
      }

      setSaving(true);
      setError(null);
      try {
        await onReset();
        setIsEditingHours(false);
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        is_closed: false,
        start_time: startTime,
        end_time: endTime,
      });
      setIsEditingHours(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCloseForDay = async () => {
    if (!weeklyIsOpen) {
      if (!override) {
        setIsEditingHours(false);
        return;
      }

      setSaving(true);
      setError(null);
      try {
        await onReset();
        setIsEditingHours(false);
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        is_closed: true,
        start_time: null,
        end_time: null,
      });
      setIsEditingHours(false);
    } finally {
      setSaving(false);
    }
  };

  const handleResetToWeekly = async () => {
    setSaving(true);
    setError(null);
    try {
      await onReset();
      setIsEditingHours(false);
    } finally {
      setSaving(false);
    }
  };

  const menuItems: ActionMenuItem[] = [
    ...(isEffectiveOpen
      ? [
          {
            label: "Edit hours",
            icon: <LuClock size={15} />,
            onClick: handleStartEditHours,
            disabled: saving,
          },
          {
            label: "Close for the day",
            icon: <LuBan size={15} />,
            tone: "danger" as const,
            onClick: handleCloseForDay,
            disabled: saving,
          },
        ]
      : [
          {
            label: "Open for this date",
            icon: <LuClock size={15} />,
            onClick: handleStartEditHours,
            disabled: saving,
          },
        ]),
    ...(override
      ? [
          {
            label: "Reset to weekly schedule",
            icon: <LuRotateCcw size={15} />,
            onClick: handleResetToWeekly,
            disabled: saving,
            separatorBefore: true,
          },
        ]
      : []),
  ];

  return (
    <div className="card p-5 sm:p-6 space-y-5">
      {/* Effective Hours / Closed Header + 3-dot Action Menu */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          {loading ? (
            <div
              role="status"
              aria-label="Loading day schedule"
              className="space-y-1.5"
            >
              <span className="sr-only">Loading day schedule...</span>
              <Skeleton className="h-6 w-44 max-w-full" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          ) : (
            <>
              <h2 className="ui-subheading leading-snug tabular-nums">
                {effectiveHoursLabel ?? "Closed"}
              </h2>
              <p className="text-sm text-muted">{getSourceNote()}</p>
            </>
          )}
        </div>

        {!loading && (
          <ActionMenu
            ariaLabel="Day schedule actions"
            items={menuItems}
            disabled={saving}
          />
        )}
      </div>

      {/* Visual Day Timeline Grid */}
      {loading ? (
        <div aria-hidden="true">
          <Skeleton className="h-[7.75rem] w-full rounded-xl" />
        </div>
      ) : (
        <DayTimelineBar
          openTime={savedOpenTime}
          closeTime={savedCloseTime}
          isToday={isToday}
          shakeKey={shakeKey}
          blockedTimes={blockedTimes}
          activeBlockId={activeBlockId}
          onActiveBlockChange={onActiveBlockChange}
        />
      )}

      {/* Hours Editor Modal */}
      <Modal
        isOpen={isEditingHours}
        onClose={handleCloseModal}
        title={isEffectiveOpen ? "Edit hours" : "Open for this date"}
        subtitle={
          <p className="text-sm text-muted">
            {formatShortDisplayDate(selectedDate)}
          </p>
        }
        size="sm"
      >
        <form
          onSubmit={handleSaveCustomHours}
          noValidate
          className="flex flex-col min-h-0 flex-1"
        >
          <ModalBody className="space-y-4">
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <FormInput
                  id="day-hours-start"
                  label="Start time"
                  type="time"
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
                  id="day-hours-end"
                  label="End time"
                  type="time"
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

            <p className="text-xs text-muted tabular-nums">
              {weeklyHoursLabel
                ? `Usual ${weekdayName} hours: ${weeklyHoursLabel}`
                : `Usually closed on ${weekdayName}s.`}
            </p>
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
                disabled={saving || isHoursUnchanged}
                className="btn-primary text-sm"
              >
                {saving ? "Saving..." : "Save hours"}
              </button>
            </div>
          </ModalFooter>
        </form>
      </Modal>
    </div>
  );
}
