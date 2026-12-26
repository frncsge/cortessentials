import { useRef, useState } from "react";
import type { Service } from "../types/serviceType";
import {
  normalizePhilippinePhone,
  validateEmail,
  validatePhilippinePhone,
} from "../utils/validation";
import BookingStepHeader from "./BookingStepHeader";
import CollapsibleBookingSummary from "./CollapsibleBookingSummary";
import { FormInput, FormTextarea } from "./FormField";
import TurnstileWidget from "./TurnstileWidget";

const TURNSTILE_SITE_KEY =
  import.meta.env.DEV && import.meta.env.VITE_SKIP_TURNSTILE === "true"
    ? ""
    : (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "");

type ValidatedField = "name" | "phone" | "email";
type FieldErrors = Partial<Record<ValidatedField, string>>;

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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [shakeKey, setShakeKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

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

    const trimmedName = values.name.trim();
    const trimmedEmail = values.email.trim();
    const nextErrors: FieldErrors = {};

    if (!trimmedName) {
      nextErrors.name = "Please enter your full name.";
    } else if (trimmedName.length > 120) {
      nextErrors.name = "Name must be 120 characters or less.";
    }

    const phoneError = validatePhilippinePhone(values.phone);
    if (phoneError) {
      nextErrors.phone = phoneError;
    }

    const emailError = validateEmail(trimmedEmail);
    if (emailError) {
      nextErrors.email = emailError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setShakeKey((prev) => prev + 1);
      setError(null);

      if (nextErrors.name) {
        nameRef.current?.focus();
      } else if (nextErrors.phone) {
        phoneRef.current?.focus();
      } else if (nextErrors.email) {
        emailRef.current?.focus();
      }
      return;
    }

    const normalizedPhone = normalizePhilippinePhone(values.phone);
    if (!normalizedPhone) {
      setFieldErrors({
        phone: "Enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).",
      });
      setShakeKey((prev) => prev + 1);
      phoneRef.current?.focus();
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError("Please complete the verification check first.");
      return;
    }

    setFieldErrors({});
    setError(null);
    await onSubmit(
      {
        client_name: trimmedName,
        client_phone: normalizedPhone,
        client_email: trimmedEmail,
        notes: values.notes.trim() || null,
      },
      turnstileToken,
    );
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
        className="card p-5 sm:p-6 space-y-4 border-border-default"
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
          siteKey={TURNSTILE_SITE_KEY}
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
          disabled={submitting || (Boolean(TURNSTILE_SITE_KEY) && !turnstileToken)}
          className="btn-primary w-full min-h-11 text-sm tabular-nums transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          {submitting
            ? "Confirming booking..."
            : `Confirm Booking · ₱${totalPrice}`}
        </button>
      </form>
    </div>
  );
}
