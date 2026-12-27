import { useEffect, useState } from "react";
import { useShake } from "../hooks/useShake";
import type { BlockedTime } from "../types/scheduleType";
import { formatTime, timeToMinutes } from "../utils/time";

type DayTimelineBarProps = {
  openTime: string | null;
  closeTime: string | null;
  isToday?: boolean;
  shakeKey?: number;
  blockedTimes: BlockedTime[];
  activeBlockId: string | null;
  onActiveBlockChange: (id: string | null) => void;
};

type TimelineColumn = {
  startMinutes: number;
  shortLabel: string;
  fullLabel: string;
};

type PositionedBlock = {
  block: BlockedTime;
  leftPct: number;
  widthPct: number;
  centerPct: number;
};

const DEFAULT_AXIS_START = 6 * 60; // 6:00 AM
const DEFAULT_AXIS_END = 20 * 60; // 8:00 PM (7 two-hour columns: 6a..6p)
const COLUMN_STEP = 120; // 2 hours per column
const MIN_BLOCK_WIDTH_PCT = 2.2;
const HORIZONTAL_GRID_ROWS = [25, 50, 75] as const;

function getCurrentMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function formatAxisHour(totalMinutes: number): {
  shortLabel: string;
  fullLabel: string;
} {
  const rawHours = Math.floor(totalMinutes / 60);
  const hour24 = rawHours % 24;
  const period = rawHours === 24 || hour24 < 12 ? "AM" : "PM";
  const displayHour = hour24 % 12 || 12;

  return {
    shortLabel: `${displayHour}${period === "AM" ? "a" : "p"}`,
    fullLabel: `${displayHour} ${period}`,
  };
}

export default function DayTimelineBar({
  openTime,
  closeTime,
  isToday = false,
  shakeKey = 0,
  blockedTimes,
  activeBlockId,
  onActiveBlockChange,
}: DayTimelineBarProps) {
  const [nowMinutes, setNowMinutes] = useState<number>(getCurrentMinutes);

  useEffect(() => {
    if (!isToday) return;

    const intervalId = window.setInterval(() => {
      setNowMinutes(getCurrentMinutes());
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [isToday]);

  const openMin = openTime ? timeToMinutes(openTime) : null;
  const closeMin = closeTime ? timeToMinutes(closeTime) : null;
  const hasValidOpenRange =
    openMin !== null && closeMin !== null && closeMin > openMin;

  const openBarShakeRef = useShake<HTMLDivElement>(
    shakeKey,
    isToday && hasValidOpenRange,
  );
  const closedGridShakeRef = useShake<HTMLDivElement>(
    shakeKey,
    isToday && !hasValidOpenRange,
  );

  const observedPoints: number[] = [];
  if (hasValidOpenRange) {
    observedPoints.push(openMin, closeMin);
  }
  for (const block of blockedTimes) {
    const start = timeToMinutes(block.start_time);
    const end = timeToMinutes(block.end_time);
    if (end > start) {
      observedPoints.push(start, end);
    }
  }
  if (isToday) {
    observedPoints.push(nowMinutes);
  }

  const axisStart =
    observedPoints.length > 0
      ? Math.max(
          0,
          Math.min(
            DEFAULT_AXIS_START,
            Math.floor(Math.min(...observedPoints) / COLUMN_STEP) * COLUMN_STEP,
          ),
        )
      : DEFAULT_AXIS_START;

  const axisEnd =
    observedPoints.length > 0
      ? Math.min(
          24 * 60,
          Math.max(
            DEFAULT_AXIS_END,
            Math.ceil(Math.max(...observedPoints) / COLUMN_STEP) * COLUMN_STEP,
          ),
        )
      : DEFAULT_AXIS_END;

  const axisSpan = Math.max(COLUMN_STEP, axisEnd - axisStart);
  const toPct = (mins: number) =>
    Math.min(100, Math.max(0, ((mins - axisStart) / axisSpan) * 100));

  const columns: TimelineColumn[] = [];
  for (let m = axisStart; m < axisEnd; m += COLUMN_STEP) {
    const { shortLabel, fullLabel } = formatAxisHour(m);
    columns.push({
      startMinutes: m,
      shortLabel,
      fullLabel,
    });
  }

  const interiorDividerPcts: { minutes: number; pct: number }[] = [];
  for (let m = axisStart + COLUMN_STEP; m < axisEnd; m += COLUMN_STEP) {
    interiorDividerPcts.push({
      minutes: m,
      pct: toPct(m),
    });
  }

  const openLeftPct = hasValidOpenRange ? toPct(openMin) : 0;
  const openWidthPct = hasValidOpenRange ? toPct(closeMin) - openLeftPct : 0;

  const positionedBlocks: PositionedBlock[] = blockedTimes
    .map((block) => {
      const start = timeToMinutes(block.start_time);
      const end = timeToMinutes(block.end_time);
      if (end <= start) return null;

      const leftPct = toPct(start);
      const rawWidthPct = toPct(end) - leftPct;
      const widthPct = Math.min(
        100 - leftPct,
        Math.max(rawWidthPct, MIN_BLOCK_WIDTH_PCT),
      );

      return {
        block,
        leftPct,
        widthPct,
        centerPct: leftPct + widthPct / 2,
      };
    })
    .filter((item): item is PositionedBlock => item !== null);

  const activePositioned =
    activeBlockId !== null
      ? (positionedBlocks.find((item) => item.block.id === activeBlockId) ??
        null)
      : null;

  const showNowMarker =
    isToday && nowMinutes >= axisStart && nowMinutes <= axisEnd;
  const nowPct = showNowMarker ? toPct(nowMinutes) : 0;

  return (
    <div className="bg-light">
      {/* Top Time Column Header Strip (Google Calendar style) */}
      <div
        aria-hidden="true"
        className="flex h-7 border-b border-border-default bg-light text-[11px] text-muted tabular-nums select-none"
      >
        {columns.map((col, index) => (
          <div
            key={col.startMinutes}
            className="relative flex-1 min-w-0 flex items-center justify-center"
          >
            {index > 0 && (
              <span className="pointer-events-none absolute left-0 bottom-0 h-1.5 w-px bg-border-default" />
            )}
            <span className="truncate">
              <span className="sm:hidden">{col.shortLabel}</span>
              <span className="hidden sm:inline">{col.fullLabel}</span>
            </span>
          </div>
        ))}
      </div>

      {/* 2D Calendar Grid Canvas */}
      <div
        ref={closedGridShakeRef}
        onAnimationEnd={(e) => {
          if (e.animationName === "input-shake") {
            e.currentTarget.classList.remove("animate-input-shake");
          }
        }}
        role="img"
        aria-label={
          hasValidOpenRange && openTime && closeTime
            ? `Schedule grid: open from ${formatTime(openTime)} to ${formatTime(closeTime)} with ${positionedBlocks.length} blocked ${positionedBlocks.length === 1 ? "window" : "windows"}`
            : "Schedule grid: closed for the day"
        }
        className="relative h-24 bg-light"
      >
        {/* Interior vertical column divider lines only (before & after time columns) */}
        {interiorDividerPcts.map((line) => (
          <span
            key={line.minutes}
            aria-hidden="true"
            style={{ left: `${line.pct}%` }}
            className="pointer-events-none absolute inset-y-0 w-px bg-border-default"
          />
        ))}

        {/* Background horizontal grid lines */}
        {HORIZONTAL_GRID_ROWS.map((rowPct) => (
          <span
            key={rowPct}
            aria-hidden="true"
            style={{ top: `${rowPct}%` }}
            className="pointer-events-none absolute inset-x-0 h-px bg-border-subtle"
          />
        ))}

        {/* Floating tooltip for active blocked pill */}
        {activePositioned && (
          <div
            role="tooltip"
            style={
              activePositioned.centerPct < 22
                ? { left: `${Math.max(1.5, activePositioned.leftPct)}%` }
                : activePositioned.centerPct > 78
                  ? {
                      right: `${Math.max(1.5, 100 - (activePositioned.leftPct + activePositioned.widthPct))}%`,
                    }
                  : { left: `${activePositioned.centerPct}%` }
            }
            className={`pointer-events-none absolute top-2 z-30 max-w-[calc(100%-1rem)] truncate rounded-lg bg-dark px-2.5 py-1 text-xs text-light shadow-md ring-1 ring-light/15 tabular-nums ${
              activePositioned.centerPct >= 22 &&
              activePositioned.centerPct <= 78
                ? "-translate-x-1/2"
                : ""
            }`}
          >
            {formatTime(activePositioned.block.start_time)} –{" "}
            {formatTime(activePositioned.block.end_time)}
            {activePositioned.block.reason
              ? ` · ${activePositioned.block.reason}`
              : ""}
          </div>
        )}

        {/* Solid Dark Open Hours Event Block (top label kept clear of lower-half blocked pills) */}
        {hasValidOpenRange && openTime && closeTime && (
          <div
            ref={openBarShakeRef}
            onAnimationEnd={(e) => {
              if (e.animationName === "input-shake") {
                e.currentTarget.classList.remove("animate-input-shake");
              }
            }}
            aria-hidden="true"
            style={{
              left: `${openLeftPct}%`,
              width: `${openWidthPct}%`,
            }}
            className="pointer-events-none absolute top-3 h-14 rounded-lg bg-dark px-2.5 pt-1.5 text-light shadow-xs overflow-hidden transition-[left,width] duration-150 ease-out motion-reduce:transition-none"
          >
            {openWidthPct >= 10 && (
              <span className="block truncate text-[11px] sm:text-xs font-medium text-light tabular-nums leading-tight">
                {openWidthPct >= 24
                  ? `Open · ${formatTime(openTime)} – ${formatTime(closeTime)}`
                  : `${formatTime(openTime)} – ${formatTime(closeTime)}`}
              </span>
            )}
          </div>
        )}

        {/* Blocked Time Event Pills (layered across lower half of Open block, protruding slightly below) */}
        {positionedBlocks.map(({ block, leftPct, widthPct }) => {
          const isActive = activeBlockId === block.id;
          const blockLabel = `${formatTime(block.start_time)} to ${formatTime(block.end_time)}${block.reason ? ` (${block.reason})` : ""}`;

          return (
            <button
              key={block.id}
              type="button"
              aria-label={`Blocked: ${blockLabel}`}
              aria-pressed={isActive}
              onMouseEnter={() => onActiveBlockChange(block.id)}
              onMouseLeave={() => onActiveBlockChange(null)}
              onFocus={() => onActiveBlockChange(block.id)}
              onBlur={() => onActiveBlockChange(null)}
              onClick={() => onActiveBlockChange(isActive ? null : block.id)}
              style={{
                left: `${leftPct}%`,
                width: `${widthPct}%`,
              }}
              className={`absolute top-10 h-9 rounded-md border border-dark ring-2 ring-light px-2 flex items-center text-left overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 transition-[transform,box-shadow,background-color,left,width] duration-150 ease-out motion-reduce:transition-none ${
                isActive
                  ? "z-20 -translate-y-0.5 bg-light shadow-sm"
                  : "z-10 bg-surface-subtle hover:bg-light"
              }`}
            >
              {widthPct >= 6.5 && (
                <span className="truncate text-[11px] font-medium text-dark leading-none">
                  {block.reason || "Blocked"}
                </span>
              )}
            </button>
          );
        })}

        {/* Today's Google-Calendar Current-Time ("Now") Needle */}
        {showNowMarker && (
          <div
            aria-hidden="true"
            style={{ left: `${nowPct}%` }}
            className="pointer-events-none absolute inset-y-0 z-25 -translate-x-1/2 flex flex-col items-center"
          >
            <span className="-mt-1 -mb-0.5 w-2 h-2 rounded-full bg-danger shrink-0" />
            <span className="w-[1.5px] flex-1 bg-danger" />
          </div>
        )}
      </div>
    </div>
  );
}
