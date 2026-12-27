import { useEffect, useRef, type RefObject } from "react";

export function useShake<T extends HTMLElement>(
  shakeKey?: number,
  enabled = true,
): RefObject<T | null> {
  const targetRef = useRef<T | null>(null);
  const lastShakeKeyRef = useRef(shakeKey);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    if (shakeKey === lastShakeKeyRef.current) return;
    lastShakeKeyRef.current = shakeKey;

    el.classList.remove("animate-input-shake");
    if (!enabled || !shakeKey) return;

    void el.offsetWidth;
    el.classList.add("animate-input-shake");
  }, [enabled, shakeKey]);

  return targetRef;
}
