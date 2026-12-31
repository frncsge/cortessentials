import { LuArrowRight } from "react-icons/lu";

type MobileBookingBarProps = {
  priceLabel: string;
  subtitle: string;
  ctaLabel?: string;
  disabled: boolean;
  onContinue: () => void;
};

export default function MobileBookingBar({
  priceLabel,
  subtitle,
  ctaLabel = "Continue",
  disabled,
  onContinue,
}: MobileBookingBarProps) {
  return (
    <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-light/95 backdrop-blur-md border-t border-border-default shadow-bar-up px-page pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight text-dark tabular-nums leading-tight">
            {priceLabel}
          </p>
          <p className="text-xs text-muted truncate tabular-nums mt-0.5">
            {subtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onContinue}
          className="btn-primary px-5 text-sm shrink-0 transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          <span>{ctaLabel}</span>
          <LuArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
