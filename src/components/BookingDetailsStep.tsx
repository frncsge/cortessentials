import { useRef, useState } from "react";
import type { BookableServiceSummary } from "../types/serviceType";
import {
  validateBookingDetails,
  type BookingDetailsField,
  type BookingDetailsFieldErrors,
  type ClientDetailsFormValues,
  type ClientDetailsPayload,
} from "../utils/validation";
import BookingStepHeader from "./BookingStepHeader";
import CollapsibleBookingSummary from "./CollapsibleBookingSummary";
import { FormInput, FormTextarea } from "./FormField";
import TurnstileWidget from "./TurnstileWidget";

export type { ClientDetailsFormValues, ClientDetailsPayload };

type BookingDetailsStepProps = {
  values: ClientDetailsFormValues;
  onChange: (values: ClientDetailsFormValues) => void;
  selectedServices: BookableServiceSummary[];
  selectedDate: string;
  selectedTime: string;
  totalPrice: number;
  submitting: boolean;
  submitError: string | null;
  turnstileSiteKey: string;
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
  turnstileSiteKey,
  turnstileResetKey,
  onSubmit,
  onBack,
}: BookingDetailsStepProps) {
  const [fieldErrors, setFieldErrors] = useState<BookingDetailsFieldErrors>({});
  const [shakeKey, setShakeKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const focusField = (field: BookingDetailsField) => {
    const fieldRefs = {
      name: nameRef,
      phone: phoneRef,
      email: emailRef,
    } as const;
    fieldRefs[field].current?.focus();
  };

  const handleFieldChange = (
    field: keyof ClientDetailsFormValues,
    value: string,
  ) => {
    onChange({ ...values, [field]: value });
    if (field !== "notes" && fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateBookingDetails(values);
    if (!validation.ok) {
      setFieldErrors(validation.errors);
      setShakeKey((prev) => prev + 1);
      setError(null);
      focusField(validation.firstInvalidField);
      return;
    }

    if (turnstileSiteKey && !turnstileToken) {
      setError("Please complete the verification check first.");
      return;
    }

    setFieldErrors({});
    setError(null);
    await onSubmit(validation.payload, turnstileToken);
  };

  const displayError = error || submitError;

  return (
    <div className="space-y-5">
      <BookingStepHeader
        title="Your details"
        subtitle="Fill in your contact info to reserve your spot."
        backLabel="Back to date & time"
        onBack={onBack}
        backDisabled={submitting}
      />

      {/* Mobile Collapsible Booking Review */}
      <div className="lg:hidden">
        <CollapsibleBookingSummary
          selectedServices={selectedServices}
          selectedDate={selectedDate}
          selectedTime={selectedTime}
        />
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="card p-5 sm:p-6 space-y-4"
      >
        <FormInput
          ref={nameRef}
          id="client-name"
          label="Full Name"
          type="text"
          autoComplete="name"
          value={values.name}
          onChange={(e) => handleFieldChange("name", e.target.value)}
          placeholder="Juan Dela Cruz"
          error={fieldErrors.name}
          shakeKey={shakeKey}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput
            ref={phoneRef}
            id="client-phone"
            label="Phone Number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={(e) => handleFieldChange("phone", e.target.value)}
            placeholder="0917 123 4567"
            error={fieldErrors.phone}
            shakeKey={shakeKey}
          />

          <FormInput
            ref={emailRef}
            id="client-email"
            label="Email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => handleFieldChange("email", e.target.value)}
            placeholder="name@example.com"
            error={fieldErrors.email}
            shakeKey={shakeKey}
          />
        </div>

        <FormTextarea
          id="client-notes"
          label="Notes"
          optional
          rows={2}
          value={values.notes}
          onChange={(e) => handleFieldChange("notes", e.target.value)}
          placeholder="e.g. Low taper fade, student/senior discount..."
        />

        <TurnstileWidget
          siteKey={turnstileSiteKey}
          resetKey={turnstileResetKey}
          onVerify={(token) => {
            setTurnstileToken(token);
            setError(null);
          }}
          onExpire={() => setTurnstileToken("")}
        />

        {displayError && (
          <p role="alert" className="text-sm text-danger">
            {displayError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || (Boolean(turnstileSiteKey) && !turnstileToken)}
          className="btn-primary w-full text-sm tabular-nums transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          {submitting
            ? "Confirming booking..."
            : `Confirm Booking · ₱${totalPrice}`}
        </button>
      </form>
    </div>
  );
}
