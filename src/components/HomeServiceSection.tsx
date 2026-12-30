import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { FaFacebookMessenger } from "react-icons/fa6";
import {
  easeOut,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { HOME_SERVICE_PRICING } from "../../shared/homeService";
import { HOME_SERVICE_URL, MESSENGER_URL } from "../constants/links";
import { SCRAMBLE_REPLAY_EVENT } from "../utils/sectionNavigation";
import scissorImg from "../assets/scissor.webp";

const TARGET_DIGITS = String(HOME_SERVICE_PRICING.basePricePhp);
const SCRAMBLE_DURATION_MS = 2200;
const SCRAMBLE_STEP_MS = 35;

function randomOtherDigit(prev: string): string {
  const next = Math.floor(Math.random() * 9);
  const prevNum = Number(prev);
  return String(next >= prevNum ? next + 1 : next);
}

function HomeServiceSection() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const priceRef = useRef<HTMLHeadingElement>(null);
  const hasScrambledRef = useRef(false);
  const frameIdRef = useRef(0);

  const isPriceInView = useInView(priceRef, { amount: 0.35 });
  const [displayDigits, setDisplayDigits] = useState(TARGET_DIGITS);
  const [replayNonce, setReplayNonce] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    mass: 0.4,
  });

  // Gentle bottom-to-up glide as the section travels through the viewport.
  const scissorParallaxY = useTransform(smoothProgress, [0, 1], [64, -28]);

  useEffect(() => {
    const handleReplay = () => {
      hasScrambledRef.current = false;
      setReplayNonce((n) => n + 1);
    };

    const handleHashChange = () => {
      if (window.location.hash === "#home-service") {
        handleReplay();
      }
    };

    window.addEventListener(SCRAMBLE_REPLAY_EVENT, handleReplay);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener(SCRAMBLE_REPLAY_EVENT, handleReplay);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  useEffect(() => {
    return () => cancelAnimationFrame(frameIdRef.current);
  }, []);

  useEffect(() => {
    if (!isPriceInView || prefersReducedMotion || hasScrambledRef.current) {
      return;
    }

    hasScrambledRef.current = true;
    cancelAnimationFrame(frameIdRef.current);

    let startTime = 0;
    let lastStepTime = -SCRAMBLE_STEP_MS;
    let current = TARGET_DIGITS.split("");
    const count = current.length;

    const tick = (now: number) => {
      if (startTime === 0) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / SCRAMBLE_DURATION_MS, 1);

      if (progress >= 1) {
        setDisplayDigits(TARGET_DIGITS);
        frameIdRef.current = 0;
        return;
      }

      if (elapsed - lastStepTime >= SCRAMBLE_STEP_MS) {
        lastStepTime = elapsed;
        current = current.map((char, index) => {
          const lockThreshold =
            count === 1 ? 1 : 0.55 + (index / (count - 1)) * 0.45;
          if (progress >= lockThreshold) {
            return TARGET_DIGITS[index];
          }
          return randomOtherDigit(char);
        });
        setDisplayDigits(current.join(""));
      }

      frameIdRef.current = requestAnimationFrame(tick);
    };

    frameIdRef.current = requestAnimationFrame(tick);
  }, [isPriceInView, prefersReducedMotion, replayNonce]);

  const fadeUp = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.25 },
          transition: { duration: 0.5, delay, ease: easeOut },
        };

  const scissorEntrance = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 72 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.75, ease: easeOut },
      };

  return (
    <section
      ref={sectionRef}
      id="home-service"
      className="scroll-mt-18 relative w-full bg-dark overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-page grid grid-cols-1 md:grid-cols-2 items-end md:items-stretch gap-12 md:gap-10 lg:gap-12">
        <div className="pt-section pb-0 md:py-section flex flex-col justify-start items-center text-center md:items-start md:text-left">
          <h2
            ref={priceRef}
            className="text-stat font-display leading-none tracking-tight text-light"
          >
            <span className="sr-only">
              ₱{HOME_SERVICE_PRICING.basePricePhp}
            </span>
            <span aria-hidden="true" className="inline-flex items-baseline">
              <span>₱</span>
              {TARGET_DIGITS.split("").map((targetChar, index) => (
                <span key={index} className="inline-grid">
                  <span className="invisible col-start-1 row-start-1">
                    {targetChar}
                  </span>
                  <span className="col-start-1 row-start-1 text-center">
                    {displayDigits[index]}
                  </span>
                </span>
              ))}
            </span>
          </h2>

          <motion.p
            {...fadeUp(0.08)}
            className="mt-6 text-light/80 text-lg sm:text-xl leading-relaxed max-w-md text-pretty"
          >
            Home service base price, covering your cut and travel up to{" "}
            {HOME_SERVICE_PRICING.includedKm} km. Estimate your exact rate
            anywhere in Bohol.
          </motion.p>

          <motion.div
            {...fadeUp(0.16)}
            className="mt-8 grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center sm:justify-center md:justify-start gap-3"
          >
            <Link
              to={HOME_SERVICE_URL}
              className="inline-flex items-center justify-center gap-2 h-11 min-h-11 rounded-lg px-6 bg-light text-dark text-sm font-medium whitespace-nowrap hover:bg-surface-subtle active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light focus-visible:ring-offset-2 focus-visible:ring-offset-dark transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              Calculate price
            </Link>

            <a
              href={MESSENGER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-11 min-h-11 rounded-lg px-6 bg-messenger text-light text-sm font-medium whitespace-nowrap hover:bg-messenger-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-messenger focus-visible:ring-offset-2 focus-visible:ring-offset-dark transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <FaFacebookMessenger size={16} aria-hidden="true" />
              <span>DM for arrangements</span>
            </a>
          </motion.div>
        </div>

        <div className="relative flex items-end justify-center md:justify-start pt-6 md:pt-16 select-none pointer-events-none">
          <motion.div
            style={prefersReducedMotion ? undefined : { y: scissorParallaxY }}
            className="shrink-0 will-change-transform"
          >
            <motion.div {...scissorEntrance}>
              <img
                src={scissorImg}
                alt="Chrome barber scissors"
                width={954}
                height={1182}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="block h-104 sm:h-120 md:h-136 lg:h-160 xl:h-180 w-auto max-w-none -mb-8 md:-mb-12 lg:-mb-16"
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default HomeServiceSection;
