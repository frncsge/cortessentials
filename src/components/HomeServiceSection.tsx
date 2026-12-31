import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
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
import { HOME_SERVICE_URL } from "../constants/links";
import { useDigitScramble } from "../hooks/useDigitScramble";
import {
  SECTION_NAVIGATE_EVENT,
  type SectionNavigateEventDetail,
} from "../utils/sectionNavigation";
import MessengerLink from "./MessengerLink";
import scissorImg from "../assets/scissor.webp";

const SECTION_ID = "home-service";
const TARGET_DIGITS = String(HOME_SERVICE_PRICING.basePricePhp);
const SCRAMBLE_DURATION_MS = 2200;
const SCRAMBLE_STEP_MS = 35;

function HomeServiceSection() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const priceRef = useRef<HTMLHeadingElement>(null);

  const isPriceInView = useInView(priceRef, { amount: 0.35 });
  const [replayNonce, setReplayNonce] = useState(0);

  const displayDigits = useDigitScramble(TARGET_DIGITS, {
    active: isPriceInView,
    reducedMotion: Boolean(prefersReducedMotion),
    replayNonce,
    durationMs: SCRAMBLE_DURATION_MS,
    stepMs: SCRAMBLE_STEP_MS,
  });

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
    const triggerReplay = () => {
      setReplayNonce((n) => n + 1);
    };

    const handleSectionNavigate = (event: Event) => {
      const detail = (event as CustomEvent<SectionNavigateEventDetail>).detail;
      if (detail?.sectionId === SECTION_ID) {
        triggerReplay();
      }
    };

    const handleHashChange = () => {
      if (window.location.hash === `#${SECTION_ID}`) {
        triggerReplay();
      }
    };

    window.addEventListener(SECTION_NAVIGATE_EVENT, handleSectionNavigate);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener(SECTION_NAVIGATE_EVENT, handleSectionNavigate);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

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

            <MessengerLink
              label="DM for arrangements"
              className="h-11 min-h-11 px-6 text-sm focus-visible:ring-offset-dark"
            />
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
