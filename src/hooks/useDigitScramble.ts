import { useEffect, useRef, useState } from "react";

function randomOtherDigit(prev: string): string {
  const next = Math.floor(Math.random() * 9);
  const prevNum = Number(prev);
  return String(next >= prevNum ? next + 1 : next);
}

type UseDigitScrambleOptions = {
  active: boolean;
  reducedMotion: boolean;
  replayNonce?: number;
  durationMs?: number;
  stepMs?: number;
};

export function useDigitScramble(
  target: string,
  {
    active,
    reducedMotion,
    replayNonce = 0,
    durationMs = 2200,
    stepMs = 35,
  }: UseDigitScrambleOptions,
): string {
  const [displayDigits, setDisplayDigits] = useState(target);
  const hasScrambledRef = useRef(false);
  const lastReplayNonceRef = useRef(replayNonce);
  const frameIdRef = useRef(0);

  useEffect(() => {
    return () => cancelAnimationFrame(frameIdRef.current);
  }, []);

  useEffect(() => {
    if (replayNonce !== lastReplayNonceRef.current) {
      lastReplayNonceRef.current = replayNonce;
      hasScrambledRef.current = false;
    }

    if (!active || reducedMotion || hasScrambledRef.current) {
      return;
    }

    hasScrambledRef.current = true;
    cancelAnimationFrame(frameIdRef.current);

    let startTime = 0;
    let lastStepTime = -stepMs;
    let current = target.split("");
    const count = current.length;

    const tick = (now: number) => {
      if (startTime === 0) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);

      if (progress >= 1) {
        setDisplayDigits(target);
        frameIdRef.current = 0;
        return;
      }

      if (elapsed - lastStepTime >= stepMs) {
        lastStepTime = elapsed;
        current = current.map((char, index) => {
          const lockThreshold =
            count === 1 ? 1 : 0.55 + (index / (count - 1)) * 0.45;
          if (progress >= lockThreshold) {
            return target[index];
          }
          return randomOtherDigit(char);
        });
        setDisplayDigits(current.join(""));
      }

      frameIdRef.current = requestAnimationFrame(tick);
    };

    frameIdRef.current = requestAnimationFrame(tick);
  }, [active, reducedMotion, replayNonce, target, durationMs, stepMs]);

  return displayDigits;
}
