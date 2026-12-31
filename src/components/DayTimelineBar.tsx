import { useEffect, useState } from "react";
import { getBlockColorSwatch } from "../constants/blockColors";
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

type TimelineTick = {
  minutes: number;
  pct: number;
  shortLabel: string;
  fullLabel: string;
};

type PositionedBlock = {
  block: BlockedTime;
  colorIndex: number;
  leftPct: number;
  widthPct: number;
  centerPct: number;
};

const CLOSED_AXIS_START = 9 * 60; // 9:00 AM
const CLOSED_AXIS_END = 18 * 60; // 6:00 PM
const AXIS_PADDING_MINUTES = 60; // 1-hour allowance before start & after end
const HOURLY_STEP_MAX_SPAN = 10 * 60; // <= 10h uses 1h grid lines, > 10h uses 2h
const HOUR_MINUTES = 60;
const TWO_HOUR_MINUTES = 120;
const DAY_MINUTES = 24 * 60;
const MIN_BLOCK_WIDTH_PCT = 2.2;
const HORIZONTAL_GRID_ROWS = [25, 50, 75] as const;
const COMPRESSED_GUTTER_CLASS = "relative shrink-0 w-11 sm:w-15";

function NowNeedle({ leftPct }: { leftPct: number }) {
  return (
    <div
      aria-hidden="true"
      style={{ left: `${leftPct}%` }}
      className="pointer-events-none absolute inset-y-0 z-25 -translate-x-1/2 flex flex-col items-center"
    >
      <span className="-mt-1 -mb-0.5 w-2 h-2 rounded-full bg-danger shrink-0" />
      <span className="w-[1.5px] flex-1 bg-danger" />
    </div>
  );
}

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

  let axisStart = CLOSED_AXIS_START;
  let axisEnd = CLOSED_AXIS_END;

  if (observedPoints.length > 0) {
    const minPoint = Math.min(...observedPoints);
    const maxPoint = Math.max(...observedPoints);

    axisStart = Math.max(
      0,
      Math.floor((minPoint - AXIS_PADDING_MINUTES) / HOUR_MINUTES) *
        HOUR_MINUTES,
    );
    axisEnd = Math.min(
      DAY_MINUTES,
      Math.ceil((maxPoint + AXIS_PADDING_MINUTES) / HOUR_MINUTES) *
        HOUR_MINUTES,
    );

    if (axisEnd <= axisStart) {
      axisEnd = Math.min(DAY_MINUTES, axisStart + HOUR_MINUTES);
    }
  }

  const rawSpan = axisEnd - axisStart;
  const stepMinutes =
    rawSpan <= HOURLY_STEP_MAX_SPAN ? HOUR_MINUTES : TWO_HOUR_MINUTES;

  if (stepMinutes === TWO_HOUR_MINUTES && rawSpan % TWO_HOUR_MINUTES !== 0) {
    if (axisEnd + HOUR_MINUTES <= DAY_MINUTES) {
      axisEnd += HOUR_MINUTES;
    } else if (axisStart - HOUR_MINUTES >= 0) {
      axisStart -= HOUR_MINUTES;
    }
  }

  const axisSpan = Math.max(stepMinutes, axisEnd - axisStart);
  const toPct = (mins: number) =>
    Math.min(100, Math.max(0, ((mins - axisStart) / axisSpan) * 100));

  const ticks: TimelineTick[] = [];
  for (let m = axisStart; m <= axisEnd; m += stepMinutes) {
    const { shortLabel, fullLabel } = formatAxisHour(m);
    ticks.push({
      minutes: m,
      pct: toPct(m),
      shortLabel,
      fullLabel,
    });
  }

  const interiorTicks = ticks.slice(1, -1);

  const hasEarlyCompressed = isToday && nowMinutes < axisStart;
  const hasLateCompressed = isToday && nowMinutes > axisEnd;

  const earlyStart = hasEarlyCompressed
    ? Math.max(0, Math.floor(nowMinutes / HOUR_MINUTES) * HOUR_MINUTES)
    : axisStart;
  const earlyNowPct = hasEarlyCompressed
    ? ((nowMinutes - earlyStart) / (axisStart - earlyStart)) * 100
    : 0;
  const earlyLabel = hasEarlyCompressed ? formatAxisHour(earlyStart) : null;

  const lateEnd = hasLateCompressed
    ? Math.min(DAY_MINUTES, Math.ceil(nowMinutes / HOUR_MINUTES) * HOUR_MINUTES)
    : axisEnd;
  const lateNowPct = hasLateCompressed
    ? ((nowMinutes - axisEnd) / (lateEnd - axisEnd)) * 100
    : 0;
  const lateLabel = hasLateCompressed ? formatAxisHour(lateEnd) : null;

  const compactMobileLabels =
    stepMinutes === HOUR_MINUTES || ticks.length > 8;
  const useCompactDesktopLabels =
    ticks.length + (hasEarlyCompressed || hasLateCompressed ? 1 : 0) > 10;

  const openLeftPct = hasValidOpenRange ? toPct(openMin) : 0;
  const openWidthPct = hasValidOpenRange ? toPct(closeMin) - openLeftPct : 0;

  const positionedBlocks: PositionedBlock[] = blockedTimes
    .map((block, index) => {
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
        colorIndex: index,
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

  const showMainNowMarker =
    isToday && !hasEarlyCompressed && !hasLateCompressed;
  const nowPct = showMainNowMarker ? toPct(nowMinutes) : 0;

  return (
    <div className="bg-light">
      {/* Top Time Axis Header Strip (tick-aligned to vertical grid lines) */}
      <div
        aria-hidden="true"
        className="flex h-7 border-b border-border-default bg-light text-[11px] text-muted tabular-nums select-none"
      >
        {hasEarlyCompressed && earlyLabel && (
          <div className={COMPRESSED_GUTTER_CLASS}>
            <span
              style={{ left: "0%" }}
              className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap"
            >
              <span className="sm:hidden">{earlyLabel.shortLabel}</span>
              <span className="hidden sm:inline">
                {useCompactDesktopLabels
                  ? earlyLabel.shortLabel
                  : earlyLabel.fullLabel}
              </span>
            </span>
          </div>
        )}

        <div className="relative flex-1 min-w-0">
          {ticks.map((tick, index) => {
            const isFirst = index === 0;
            const isLast = index === ticks.length - 1;
            const isOuterLeft = isFirst && !hasEarlyCompressed;
            const isOuterRight = isLast && !hasLateCompressed;
            const showBottomTick = !isOuterLeft && !isOuterRight;
            const hideLabelOnMobile =
              compactMobileLabels &&
              !isFirst &&
              !isLast &&
              (index % 2 !== 0 || index >= ticks.length - 2);

            return (
              <div key={tick.minutes}>
                {showBottomTick && (
                  <span
                    style={{ left: `${tick.pct}%` }}
                    className="pointer-events-none absolute bottom-0 h-1.5 w-px bg-border-default"
                  />
                )}
                <span
                  style={
                    isOuterLeft
                      ? { left: "0%" }
                      : isOuterRight
                        ? { right: "0%" }
                        : { left: `${tick.pct}%` }
                  }
                  className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap ${
                    showBottomTick ? "-translate-x-1/2" : ""
                  } ${hideLabelOnMobile ? "hidden sm:inline" : ""}`}
                >
                  <span className="sm:hidden">{tick.shortLabel}</span>
                  <span className="hidden sm:inline">
                    {useCompactDesktopLabels ? tick.shortLabel : tick.fullLabel}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        {hasLateCompressed && lateLabel && (
          <div className={COMPRESSED_GUTTER_CLASS}>
            <span
              style={{ right: "0%" }}
              className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap"
            >
              <span className="sm:hidden">{lateLabel.shortLabel}</span>
              <span className="hidden sm:inline">
                {useCompactDesktopLabels
                  ? lateLabel.shortLabel
                  : lateLabel.fullLabel}
              </span>
            </span>
          </div>
        )}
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
            ? `Schedule grid: open from ${formatTime(openTime)} to ${formatTime(closeTime)} with ${positionedBlocks.length} ${positionedBlocks.length === 1 ? "break" : "breaks"}`
            : "Schedule grid: closed for the day"
        }
        className="relative flex h-24 bg-light"
      >
        {/* Background horizontal grid lines spanning full width */}
        {HORIZONTAL_GRID_ROWS.map((rowPct) => (
          <span
            key={rowPct}
            aria-hidden="true"
            style={{ top: `${rowPct}%` }}
            className="pointer-events-none absolute inset-x-0 h-px bg-border-subtle"
          />
        ))}

        {/* Compressed Early Gutter */}
        {hasEarlyCompressed && (
          <div className={COMPRESSED_GUTTER_CLASS}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-px bg-border-default"
            />
            <NowNeedle leftPct={earlyNowPct} />
          </div>
        )}

        {/* Main Linear Calendar Grid Track */}
        <div className="relative flex-1 min-w-0">
          {/* Interior vertical grid lines aligned to axis ticks */}
          {interiorTicks.map((tick) => (
            <span
              key={tick.minutes}
              aria-hidden="true"
              style={{ left: `${tick.pct}%` }}
              className="pointer-events-none absolute inset-y-0 w-px bg-border-default"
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
              className={`pointer-events-none absolute top-2 z-30 max-w-[calc(100%-1rem)] truncate rounded-lg bg-light px-2.5 py-1 text-xs font-medium text-dark border border-border-default shadow-md tabular-nums ${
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
          {positionedBlocks.map(({ block, colorIndex, leftPct, widthPct }) => {
            const isActive = activeBlockId === block.id;
            const swatch = getBlockColorSwatch(colorIndex);
            const blockLabel = `${formatTime(block.start_time)} to ${formatTime(block.end_time)}${block.reason ? ` (${block.reason})` : ""}`;

            return (
              <button
                key={block.id}
                type="button"
                aria-label={`Break: ${blockLabel}`}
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
                className={`absolute top-10 h-9 rounded-md ring-2 ring-light px-2 flex items-center text-left overflow-hidden cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 transition-[transform,box-shadow,filter,left,width] duration-150 ease-out motion-reduce:transition-none ${swatch.pill} ${
                  isActive
                    ? "z-20 -translate-y-0.5 shadow-sm brightness-110"
                    : "z-10 hover:brightness-110"
                }`}
              >
                {widthPct >= 6.5 && (
                  <span
                    className={`truncate text-[11px] font-medium leading-none ${swatch.text}`}
                  >
                    {block.reason || "Break"}
                  </span>
                )}
              </button>
            );
          })}

          {/* Today's Google-Calendar Current-Time ("Now") Needle */}
          {showMainNowMarker && <NowNeedle leftPct={nowPct} />}
        </div>

        {/* Compressed Late Gutter */}
        {hasLateCompressed && (
          <div className={COMPRESSED_GUTTER_CLASS}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-px bg-border-default"
            />
            <NowNeedle leftPct={lateNowPct} />
          </div>
        )}
      </div>
    </div>
  );
}
