import { useState } from "react";
import { LuArrowLeft } from "react-icons/lu";
import type { Service } from "../types/serviceType";
import BookingSummary from "./BookingSummary";
import TurnstileWidget from "./TurnstileWidget";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";

export type ClientDetailsFormValues = {
  name: string;
  phone: string;
  email: string;
  notes: string;
};

export type ClientDetailsPayload = {
  client_name: string;
  client_phone: string;
  client_email: string;
  notes: string | null;
};

type BookingDetailsStepProps = {
  values: ClientDetailsFormValues;
  onChange: (values: ClientDetailsFormValues) => void;
  selectedServices: Service[];
  selectedDate: string;
  selectedTime: string;
  totalPrice: number;
  submitting: boolean;
  submitError: string | null;
  turnstileResetKey: number;
  onSubmit: (
    details: ClientDetailsPayload,
    turnstileToken: string,
  ) => Promise<void>;
  onBack: () => void;
};

export default function BookingDetailsStep({
  values,
  onChange,
  selectedServices,
  selectedDate,
  selectedTime,
  totalPrice,
  submitting,
  submitError,
  turnstileResetKey,
  onSubmit,
  onBack,
}: BookingDetailsStepProps) {
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = values.name.trim();
    const trimmedPhone = values.phone.trim();
    const trimmedEmail = values.email.trim();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }

    if (!trimmedPhone) {
      setError("Please enter your phone number.");
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError("Please complete the verification check first.");
      return;
    }

    setError(null);
    await onSubmit(
      {
        client_name: trimmedName,
        client_phone: trimmedPhone,
        client_email: trimmedEmail,
        notes: values.notes.trim() || null,
      },
      turnstileToken,
    );
  };

  const displayError = error || submitError;

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            aria-label="Back to date and time"
            className="p-2 -ml-2 rounded-lg text-muted hover:text-dark hover:bg-black/5 cursor-pointer disabled:opacity-40 transition"
          >
            <LuArrowLeft size={22} />
          </button>
          <h1 className="font-display text-heading">Your details</h1>
        </div>
        <p className="text-muted text-sm">
          Fill in your contact info to reserve your spot.
        </p>
      </div>

      {/* Mobile Booking Review */}
      <div className="lg:hidden">
        <BookingSummary
          selectedServices={selectedServices}
          selectedDate={selectedDate}
          selectedTime={selectedTime}
        />
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <div className="space-y-1">
          <label htmlFor="client-name" className="block text-sm font-medium">
            Full Name
          </label>
          <input
            id="client-name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(e) => onChange({ ...values, name: e.target.value })}
            placeholder="Juan Dela Cruz"
            className="input-field text-base sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="client-phone" className="block text-sm font-medium">
              Phone Number
            </label>
            <input
              id="client-phone"
              type="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(e) => onChange({ ...values, phone: e.target.value })}
              placeholder="+63"
              className="input-field text-base sm:text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="client-email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="client-email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => onChange({ ...values, email: e.target.value })}
              placeholder="name@example.com"
              className="input-field text-base sm:text-sm"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="client-notes" className="block text-sm font-medium">
            Notes <span className="text-muted font-normal">(optional)</span>
          </label>
          <textarea
            id="client-notes"
            rows={3}
            value={values.notes}
            onChange={(e) => onChange({ ...values, notes: e.target.value })}
            placeholder="e.g. Low taper fade, student/senior discount..."
            className="input-field text-base sm:text-sm resize-none"
          />
        </div>

        <TurnstileWidget
          siteKey={TURNSTILE_SITE_KEY}
          resetKey={turnstileResetKey}
          onVerify={(token) => {
            setTurnstileToken(token);
            setError(null);
          }}
          onExpire={() => setTurnstileToken("")}
        />

        {displayError && (
          <p className="text-sm text-red-600">{displayError}</p>
        )}

        <button
          type="submit"
          disabled={submitting || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}
          className="btn-primary w-full text-sm"
        >
          {submitting
            ? "Confirming booking..."
            : `Confirm Booking · ₱${totalPrice}`}
        </button>
      </form>
    </div>
  );
}
