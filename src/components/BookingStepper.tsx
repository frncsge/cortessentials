import { LuCheck, LuChevronRight } from "react-icons/lu";

export type ActiveBookingStep = 1 | 2 | 3;

const STEPS: ReadonlyArray<{ num: ActiveBookingStep; label: string }> = [
  { num: 1, label: "Services" },
  { num: 2, label: "Date & Time" },
  { num: 3, label: "Details" },
];

type BookingStepperProps = {
  currentStep: ActiveBookingStep;
  onStepSelect: (step: ActiveBookingStep) => void;
};

export default function BookingStepper({
  currentStep,
  onStepSelect,
}: BookingStepperProps) {
  return (
    <nav aria-label="Booking progress">
      {/* Mobile compact indicator */}
      <p className="md:hidden text-xs font-medium text-muted tabular-nums">
        Step <span className="text-dark font-semibold">{currentStep}</span> of{" "}
        {STEPS.length}
      </p>

      {/* Desktop editorial monochrome trail */}
      <ol className="hidden md:flex items-center gap-1.5">
        {STEPS.map((s, idx) => {
          const done = currentStep > s.num;
          const current = currentStep === s.num;
          const stepNumber = String(s.num).padStart(2, "0");

          return (
            <li key={s.num} className="flex items-center gap-1.5">
              {done ? (
                <button
                  type="button"
                  onClick={() => onStepSelect(s.num)}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-secondary hover:text-dark hover:bg-hover-subtle active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 cursor-pointer transition-[color,background-color,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100"
                >
                  <LuCheck
                    size={13}
                    strokeWidth={2.25}
                    className="text-dark shrink-0"
                    aria-hidden="true"
                  />
                  <span>{s.label}</span>
                </button>
              ) : (
                <span
                  aria-current={current ? "step" : undefined}
                  className={`inline-flex items-baseline gap-1.5 px-2 py-1 text-sm select-none ${
                    current
                      ? "font-semibold text-dark"
                      : "text-muted font-normal"
                  }`}
                >
                  <span
                    className={`text-xs tabular-nums ${
                      current ? "text-dark/55 font-medium" : "text-muted/80"
                    }`}
                  >
                    {stepNumber}
                  </span>
                  <span>{s.label}</span>
                </span>
              )}

              {idx < STEPS.length - 1 && (
                <LuChevronRight
                  size={14}
                  className="text-separator shrink-0"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function BookingHeaderProgressBar({
  currentStep,
}: {
  currentStep: ActiveBookingStep;
}) {
  const percent = (currentStep / STEPS.length) * 100;

  return (
    <div
      aria-hidden="true"
      className="md:hidden absolute inset-x-0 bottom-0 h-0.5 bg-border-subtle overflow-hidden"
    >
      <div
        className="h-full bg-dark transition-[width] duration-200 ease-out motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
