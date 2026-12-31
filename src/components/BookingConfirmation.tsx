import { useLayoutEffect } from "react";
import { Link } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import type { BookableServiceSummary } from "../types/serviceType";
import { MESSENGER_URL } from "../constants/links";
import BookingSummary from "./BookingSummary";

type BookingConfirmationProps = {
  clientName: string;
  selectedServices: BookableServiceSummary[];
  selectedDate: string;
  selectedTime: string;
  onBookAnother: () => void;
};

export default function BookingConfirmation({
  clientName,
  selectedServices,
  selectedDate,
  selectedTime,
  onBookAnother,
}: BookingConfirmationProps) {
  const prefersReducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const fadeUp = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, delay, ease: "easeOut" as const },
        };

  return (
    <div className="max-w-lg mx-auto space-y-6 py-2">
      <div className="text-center space-y-2">
        <div className="relative w-14 h-14 mx-auto flex items-center justify-center">
          {!prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-success-border/70"
              initial={{ scale: 0.85, opacity: 0.65 }}
              animate={{ scale: 1.65, opacity: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: "easeOut" }}
            />
          )}

          <motion.div
            className="relative w-14 h-14 rounded-full bg-success-subtle text-success flex items-center justify-center ring-1 ring-success-border"
            initial={
              prefersReducedMotion ? false : { scale: 0, opacity: 0 }
            }
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 340,
              damping: 20,
              mass: 0.8,
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-7 h-7"
              aria-hidden="true"
            >
              <motion.path
                d="M5 12.5 9.5 17 19 7"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={
                  prefersReducedMotion
                    ? false
                    : { pathLength: 0, opacity: 0 }
                }
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  pathLength: { duration: 0.35, delay: 0.18, ease: "easeOut" },
                  opacity: { duration: 0.1, delay: 0.18 },
                }}
              />
            </svg>
          </motion.div>
        </div>

        <motion.div {...fadeUp(0.2)} className="space-y-1">
          <h1 className="admin-heading">You're booked!</h1>
          <p className="text-sm text-muted">
            See you soon, {clientName}. Screenshot your booking summary below
            for reference.
          </p>
        </motion.div>
      </div>

      <motion.div {...fadeUp(0.3)}>
        <BookingSummary
          selectedServices={selectedServices}
          selectedDate={selectedDate}
          selectedTime={selectedTime}
        />
      </motion.div>

      <motion.div
        {...fadeUp(0.38)}
        className="card p-4 text-sm text-muted space-y-1"
      >
        <p className="font-medium text-dark">Need to reschedule or cancel?</p>
        <p>
          Send a message on{" "}
          <a
            href={MESSENGER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-dark underline font-medium"
          >
            Messenger
          </a>{" "}
          to update your slot.
        </p>
      </motion.div>

      <motion.div
        {...fadeUp(0.44)}
        className="flex flex-col sm:flex-row gap-3"
      >
        <Link to="/" className="btn-primary sm:flex-1 text-sm">
          Back to Home
        </Link>
        <button
          type="button"
          onClick={onBookAnother}
          className="btn-outline sm:flex-1 text-sm"
        >
          Book Another
        </button>
      </motion.div>
    </div>
  );
}
