import { useEffect, useMemo, useState } from "react";

type UseScrollSpyOptions = {
  enabled: boolean;
  headerOffsetPx: number;
  viewportRatio?: number;
  maxOffsetPx?: number;
};

export function useScrollSpy(
  sectionIds: string[],
  {
    enabled,
    headerOffsetPx,
    viewportRatio = 0.28,
    maxOffsetPx = 220,
  }: UseScrollSpyOptions,
): string | null {
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const idsKey = sectionIds.join("|");
  const stableIds = useMemo(
    () => (idsKey ? idsKey.split("|") : []),
    [idsKey],
  );

  useEffect(() => {
    if (!enabled || stableIds.length === 0) return;

    let frameId = 0;

    const updateActiveSection = () => {
      frameId = 0;
      const probeY =
        headerOffsetPx +
        Math.min(window.innerHeight * viewportRatio, maxOffsetPx);
      let currentId: string | null = null;

      for (const id of stableIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          currentId = id;
          break;
        }
      }

      setActiveSectionId((prev) => (prev === currentId ? prev : currentId));
    };

    const scheduleUpdate = () => {
      if (frameId === 0) {
        frameId = requestAnimationFrame(updateActiveSection);
      }
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [enabled, stableIds, headerOffsetPx, viewportRatio, maxOffsetPx]);

  return enabled ? activeSectionId : null;
}
