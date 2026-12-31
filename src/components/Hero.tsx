import { useRef } from "react";
import { Link } from "react-router";
import {
  easeOut,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { BOOKING_URL } from "../constants/links";
import blueTrimmerImg from "../assets/blue-trimmer.webp";
import yellowTrimmerImg from "../assets/yellow-trimmer.webp";

function Hero() {
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    mass: 0.4,
  });

  // Spaced V-fan (\ /): bases sit near center with crisp breathing room;
  // scrolling down leans both trimmers inward with subtle zoom and depth parallax.
  const blueParallaxY = useTransform(smoothProgress, [0, 1], [0, 14]);
  const blueRotate = useTransform(smoothProgress, [0, 0.72], [0, 8]);
  const blueX = useTransform(smoothProgress, [0, 0.72], [0, 4]);
  const blueScale = useTransform(smoothProgress, [0, 0.72], [1, 1.05]);

  const yellowParallaxY = useTransform(smoothProgress, [0, 1], [0, 44]);
  const yellowRotate = useTransform(smoothProgress, [0, 0.72], [-10, -18]);
  const yellowX = useTransform(smoothProgress, [0, 0.72], [0, -4]);
  const yellowScale = useTransform(smoothProgress, [0, 0.72], [1, 1.04]);

  const fadeUp = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: easeOut },
        };

  const trimmerEntrance = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 36 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.65, delay, ease: easeOut },
        };

  return (
    <section
      ref={heroRef}
      className="relative bg-light pt-16 md:pt-24 lg:pt-28 overflow-hidden"
    >
      <div className="w-full max-w-3xl mx-auto px-page text-center flex flex-col items-center">
        <motion.h1
          {...fadeUp(0)}
          className="text-display leading-[1.06] tracking-tight font-display text-dark max-w-2xl text-balance"
        >
          Clean cuts.
          <br />
          Easy booking.
        </motion.h1>

        <motion.p
          {...fadeUp(0.08)}
          className="mt-6 text-secondary text-lg leading-relaxed max-w-sm sm:max-w-lg text-pretty"
        >
          Check services, see prices, and reserve your spot online.
        </motion.p>

        <motion.div {...fadeUp(0.16)} className="mt-8">
          <Link
            to={BOOKING_URL}
            className="btn-primary h-12 min-h-12 px-8 text-base sm:h-11 sm:min-h-11 sm:px-6 sm:text-sm whitespace-nowrap"
          >
            Book now
          </Link>
        </motion.div>
      </div>

      {/* Above-the-fold spaced V-fan trimmer showcase meeting the dark section flush */}
      <div className="mt-12 md:mt-16 w-full max-w-4xl mx-auto px-page flex items-end justify-center -space-x-3 sm:space-x-0 sm:gap-2 select-none pointer-events-none">
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  y: blueParallaxY,
                  x: blueX,
                  rotate: blueRotate,
                  scale: blueScale,
                  originX: 0.78,
                  originY: 1,
                }
          }
          className="relative z-20 shrink-0 will-change-transform"
        >
          <motion.div {...trimmerEntrance(0.24)}>
            <img
              src={blueTrimmerImg}
              alt="Barber trimmer with blue clipper guard"
              width={674}
              height={1500}
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="block h-92 sm:h-124 lg:h-148 w-auto -mb-6"
            />
          </motion.div>
        </motion.div>

        <motion.div
          style={
            prefersReducedMotion
              ? { rotate: -10, originX: 0.22, originY: 1 }
              : {
                  y: yellowParallaxY,
                  x: yellowX,
                  rotate: yellowRotate,
                  scale: yellowScale,
                  originX: 0.22,
                  originY: 1,
                }
          }
          className="relative z-10 shrink-0 -mr-10 sm:-mr-12 lg:-mr-14 will-change-transform"
        >
          <motion.div {...trimmerEntrance(0.32)}>
            <img
              src={yellowTrimmerImg}
              alt="Barber trimmer with yellow clipper guard"
              width={1000}
              height={1129}
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="block h-72 sm:h-96 lg:h-116 w-auto -mb-9 sm:-mb-10"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

export default Hero;
