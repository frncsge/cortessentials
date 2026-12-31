import {
  Fragment,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  LuCompass,
  LuLoaderCircle,
  LuLocateFixed,
  LuMapPinPlus,
  LuMinus,
  LuPlus,
} from "react-icons/lu";
import {
  HOME_SERVICE_COPY,
  HOME_SERVICE_TOOL_LABELS,
} from "../constants/homeService";
import {
  HOME_SERVICE_ATTRIBUTION_LINKS,
  MAP_ANIMATION_S,
} from "../utils/homeServiceMap";

type HomeServiceMapControlsProps = {
  hasSelectedLocation: boolean;
  isAdjustingPin: boolean;
  locatingUser: boolean;
  showPinHint: boolean;
  onEnterAdjustPin: () => void;
  onUseMyLocation: () => void;
  onRecenterBohol: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
};

type MobileRightMapControlsProps = {
  locatingUser: boolean;
  onUseMyLocation: () => void;
  onRecenterBohol: () => void;
};

type DockToolButtonProps = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  suppressTooltip?: boolean;
  onInteractChange?: (active: boolean) => void;
  children: ReactNode;
};

const ICON_BUTTON_BASE_CLASS =
  "inline-flex items-center justify-center text-dark cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark transition-[background-color,border-color,color,transform] duration-150 ease-out motion-reduce:transition-none";

function GpsStatusIcon({
  locating,
  size,
}: {
  locating: boolean;
  size: number;
}) {
  return locating ? (
    <LuLoaderCircle size={size} className="animate-spin" aria-hidden="true" />
  ) : (
    <LuLocateFixed size={size} aria-hidden="true" />
  );
}

function DockToolButton({
  label,
  onClick,
  disabled = false,
  suppressTooltip = false,
  onInteractChange,
  children,
}: DockToolButtonProps) {
  return (
    <div
      className="relative group"
      onMouseEnter={() => onInteractChange?.(true)}
      onMouseLeave={() => onInteractChange?.(false)}
      onFocus={() => onInteractChange?.(true)}
      onBlur={() => onInteractChange?.(false)}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`${ICON_BUTTON_BASE_CLASS} h-10 w-10 rounded-xl hover:bg-dark hover:text-light disabled:hover:bg-transparent disabled:hover:text-dark active:scale-[0.96] motion-reduce:active:scale-100`}
      >
        {children}
      </button>

      {!suppressTooltip && (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-4 px-2 py-1 rounded-lg bg-dark text-light text-xs font-medium whitespace-nowrap opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none shadow-sm"
        >
          {label}
        </span>
      )}
    </div>
  );
}

export type MobileMapButtonProps = Omit<
  ComponentPropsWithRef<"button">,
  "children"
> & {
  label: string;
  size?: "md" | "lg";
  children: ReactNode;
};

export function MobileMapButton({
  label,
  size = "md",
  type = "button",
  title,
  "aria-label": ariaLabel,
  className = "",
  children,
  ...buttonProps
}: MobileMapButtonProps) {
  const sizeClass = size === "lg" ? "h-12 w-12" : "h-10 w-10";

  return (
    <button
      type={type}
      title={title ?? label}
      aria-label={ariaLabel ?? label}
      className={`${ICON_BUTTON_BASE_CLASS} ${sizeClass} rounded-full map-surface hover:bg-dark hover:text-light hover:border-dark active:bg-dark-hover active:text-light active:scale-[0.96] disabled:hover:bg-light disabled:hover:text-dark disabled:hover:border-border-default motion-reduce:active:scale-100 ${className}`.trim()}
      {...buttonProps}
    >
      {children}
    </button>
  );
}

/**
 * Mobile right-side map controls ordered top-to-bottom:
 * Use my location (GPS) -> Recenter on Bohol.
 */
export function MobileRightMapControls({
  locatingUser,
  onUseMyLocation,
  onRecenterBohol,
}: MobileRightMapControlsProps) {
  return (
    <div className="pointer-events-auto flex flex-col items-center gap-2">
      <MobileMapButton
        label={HOME_SERVICE_TOOL_LABELS.useMyLocation}
        onClick={onUseMyLocation}
        disabled={locatingUser}
      >
        <GpsStatusIcon locating={locatingUser} size={16} />
      </MobileMapButton>

      <MobileMapButton
        label={HOME_SERVICE_TOOL_LABELS.recenter}
        onClick={onRecenterBohol}
      >
        <LuCompass size={16} aria-hidden="true" />
      </MobileMapButton>
    </div>
  );
}

export default function HomeServiceMapControls({
  hasSelectedLocation,
  isAdjustingPin,
  locatingUser,
  showPinHint,
  onEnterAdjustPin,
  onUseMyLocation,
  onRecenterBohol,
  onZoomIn,
  onZoomOut,
}: HomeServiceMapControlsProps) {
  const reducedMotion = useReducedMotion();
  const [activeSiblingTool, setActiveSiblingTool] = useState<string | null>(
    null,
  );

  const handleSiblingInteract = (toolId: string) => (active: boolean) => {
    setActiveSiblingTool((prev) => {
      if (active) return toolId;
      return prev === toolId ? null : prev;
    });
  };

  return (
    <>
      {/* Desktop / Tablet Bottom Floating Tool Dock */}
      {!isAdjustingPin && (
        <div
          role="toolbar"
          aria-label="Map tools"
          className="hidden sm:flex items-center gap-2 absolute bottom-4 md:bottom-6 xl:bottom-8 left-1/2 -translate-x-1/2 z-20 rounded-2xl map-surface p-2"
        >
          <div className="relative">
            <DockToolButton
              label={
                hasSelectedLocation
                  ? HOME_SERVICE_TOOL_LABELS.adjustPin
                  : HOME_SERVICE_TOOL_LABELS.dropPin
              }
              onClick={onEnterAdjustPin}
              suppressTooltip={showPinHint}
            >
              <LuMapPinPlus size={18} aria-hidden="true" />
            </DockToolButton>

            <AnimatePresence>
              {showPinHint && (
                <motion.button
                  key="pin-location-hint"
                  type="button"
                  onClick={onEnterAdjustPin}
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{
                    opacity: activeSiblingTool ? 0 : 1,
                    y: 0,
                  }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: 2 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: MAP_ANIMATION_S.pinHint, ease: "easeOut" }
                  }
                  className={`group/hint absolute bottom-full left-1/2 -translate-x-1/2 mb-4 px-3 py-1.5 rounded-lg bg-dark text-light text-xs font-medium whitespace-nowrap shadow-map-float hover:bg-dark-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 cursor-pointer transition-colors duration-150 ${
                    activeSiblingTool ? "pointer-events-none" : ""
                  }`}
                >
                  <span>{HOME_SERVICE_COPY.pinHint}</span>
                  <span
                    aria-hidden="true"
                    className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 h-2 w-2 rotate-45 bg-dark group-hover/hint:bg-dark-hover transition-colors duration-150"
                  />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <DockToolButton
            label={HOME_SERVICE_TOOL_LABELS.useMyLocation}
            onClick={onUseMyLocation}
            disabled={locatingUser}
            onInteractChange={handleSiblingInteract("gps")}
          >
            <GpsStatusIcon locating={locatingUser} size={18} />
          </DockToolButton>

          <DockToolButton
            label={HOME_SERVICE_TOOL_LABELS.recenter}
            onClick={onRecenterBohol}
            onInteractChange={handleSiblingInteract("recenter")}
          >
            <LuCompass size={18} aria-hidden="true" />
          </DockToolButton>

          <span
            aria-hidden="true"
            className="h-6 w-px bg-border-default shrink-0"
          />

          <DockToolButton
            label={HOME_SERVICE_TOOL_LABELS.zoomOut}
            onClick={onZoomOut}
            onInteractChange={handleSiblingInteract("zoom-out")}
          >
            <LuMinus size={18} aria-hidden="true" />
          </DockToolButton>

          <DockToolButton
            label={HOME_SERVICE_TOOL_LABELS.zoomIn}
            onClick={onZoomIn}
            onInteractChange={handleSiblingInteract("zoom-in")}
          >
            <LuPlus size={18} aria-hidden="true" />
          </DockToolButton>
        </div>
      )}

      {/* Mobile Right Controls during Crosshair Mode (anchored above Confirm bar) */}
      {isAdjustingPin && (
        <div className="sm:hidden absolute right-4 bottom-24 z-10">
          <MobileRightMapControls
            locatingUser={locatingUser}
            onUseMyLocation={onUseMyLocation}
            onRecenterBohol={onRecenterBohol}
          />
        </div>
      )}

      {/* Required OpenStreetMap, OpenFreeMap & Geoapify Attribution */}
      <div
        className={`absolute right-4 md:right-6 xl:right-8 z-10 rounded-md bg-light/85 backdrop-blur-xs border border-border-subtle px-2 py-1 text-[10px] leading-tight text-muted ${
          isAdjustingPin
            ? "top-4 md:top-6 lg:top-auto lg:bottom-6 xl:bottom-8"
            : "top-18 md:top-20 lg:top-auto lg:bottom-6 xl:bottom-8"
        }`}
      >
        {HOME_SERVICE_ATTRIBUTION_LINKS.map((item, index) => (
          <Fragment key={item.href}>
            {index > 0 && " · "}
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-dark transition-colors"
            >
              {item.label}
            </a>
          </Fragment>
        ))}
      </div>
    </>
  );
}
