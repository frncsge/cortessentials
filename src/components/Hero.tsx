import { Link } from "react-router";
import heroImage from "../assets/hero-image.jpg";
import { BOOKING_URL } from "../constants/links";
import { easeOut, motion, useReducedMotion } from "motion/react";

function Hero() {
  const prefersReducedMotion = useReducedMotion();

  const fadeUp = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: easeOut },
        };

  return (
    <section className="min-h-[calc(100svh-4rem)] md:h-[calc(100svh-4rem)] md:min-h-[540px] md:max-h-[900px] border-b border-border-subtle grid grid-cols-1 md:grid-cols-2 grid-rows-[auto_1fr] md:grid-rows-1">
      <div className="flex items-center">
        <div className="w-full md:ml-auto md:max-w-[40rem] px-page py-12 md:py-section">
          <div className="max-w-lg space-y-5">
            <motion.h1
              {...fadeUp(0)}
              className="text-display leading-[1.08] tracking-tight font-display text-dark"
            >
              Clean cuts. <br />
              Easy booking.
            </motion.h1>

            <motion.p
              {...fadeUp(0.08)}
              className="text-secondary text-base sm:text-lg leading-relaxed max-w-md"
            >
              Check my offered services, see the prices, and reserve your spot
              online.
            </motion.p>

            <motion.div {...fadeUp(0.16)} className="pt-2">
              <Link
                to={BOOKING_URL}
                className="btn-primary min-h-11 px-6 text-sm"
              >
                Book now
              </Link>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="w-full min-h-[280px] md:min-h-0 overflow-hidden bg-surface-subtle">
        <img
          className="w-full h-full object-cover grayscale hover:grayscale-0 transition-[filter] duration-300 ease-out"
          src={heroImage}
          alt="Barber giving a clean haircut"
        />
      </div>
    </section>
  );
}

export default Hero;
