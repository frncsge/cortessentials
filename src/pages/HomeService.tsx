import { useEffect, useRef } from "react";
import { Link } from "react-router";
import {
  easeOut,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Navbar from "../components/Navbar";
import { HOME_SERVICE_ESTIMATE_URL, MESSENGER_URL } from "../constants/links";
import { homeServiceNavLinks } from "../constants/navLinks";
import blueTrimmerImg from "../assets/blue-trimmer.webp";
import yellowTrimmerImg from "../assets/yellow-trimmer.webp";

function HomeService() {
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

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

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
    <div className="min-h-svh bg-light">
      <Navbar sectionLinks={homeServiceNavLinks} />

      <main>
        <section
          ref={heroRef}
          className="relative bg-light pt-12 sm:pt-16 lg:pt-20 overflow-hidden"
        >
          <div className="w-full max-w-3xl mx-auto px-page text-center flex flex-col items-center">
            <motion.h1
              {...fadeUp(0)}
              className="text-display leading-[1.06] tracking-tight font-display text-dark max-w-2xl text-balance"
            >
              Clean cuts, straight to your doorstep.
            </motion.h1>

            <motion.p
              {...fadeUp(0.08)}
              className="mt-5 text-secondary text-base sm:text-lg leading-relaxed max-w-lg text-pretty"
            >
              Skip the trip to the shop. Estimate your price by location and
              send a DM to set your schedule.
            </motion.p>

            <motion.div
              {...fadeUp(0.16)}
              className="mt-8 grid sm:grid-flow-col auto-cols-fr gap-3"
            >
              <Link
                to={HOME_SERVICE_ESTIMATE_URL}
                className="btn-outline h-11 min-h-11 px-6 text-sm whitespace-nowrap"
              >
                Calculate price
              </Link>

              <a
                href={MESSENGER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary h-11 min-h-11 px-6 text-sm whitespace-nowrap"
              >
                DM for arrangements
              </a>
            </motion.div>
          </div>

          {/* Above-the-fold spaced V-fan trimmer showcase meeting the black section flush */}
          <div className="mt-10 sm:mt-12 w-full max-w-4xl mx-auto px-page flex items-end justify-center gap-1 sm:gap-2 select-none pointer-events-none">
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
                  className="block h-76 sm:h-124 lg:h-148 w-auto -mb-5 sm:-mb-6"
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
              className="relative z-10 shrink-0 -mr-8 sm:-mr-12 lg:-mr-14 will-change-transform"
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
                  className="block h-60 sm:h-96 lg:h-116 w-auto -mb-8 sm:-mb-10"
                />
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Placeholder dark section below the hero seam for upcoming Phase 4 content */}
        <section
          aria-label="Home service details"
          className="min-h-svh w-full bg-dark"
        />
      </main>
    </div>
  );
}

export default HomeService;
