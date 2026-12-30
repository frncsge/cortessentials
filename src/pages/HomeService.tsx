import { useEffect } from "react";
import { Link } from "react-router";
import { easeOut, motion, useReducedMotion } from "motion/react";
import Navbar from "../components/Navbar";
import { HOME_SERVICE_ESTIMATE_URL, MESSENGER_URL } from "../constants/links";
import { homeServiceNavLinks } from "../constants/navLinks";

function HomeService() {
  const prefersReducedMotion = useReducedMotion();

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

  return (
    <div className="min-h-svh bg-light">
      <Navbar sectionLinks={homeServiceNavLinks} />

      <main className="min-h-[calc(100svh-4.5rem)] flex items-center justify-center px-page py-16">
        <section className="w-full max-w-3xl mx-auto text-center flex flex-col items-center">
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
            Skip the trip to the shop. Estimate your price by location and send
            a DM to set your schedule.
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
        </section>
      </main>
    </div>
  );
}

export default HomeService;
