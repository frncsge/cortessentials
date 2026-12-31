const LOCAL_PART_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const TLD_REGEX = /^[A-Za-z]{2,24}$/;
const PH_LOCAL_REGEX = /^09\d{9}$/;
const PH_INTL_REGEX = /^\+639\d{9}$/;

/**
 * Validates and normalizes a Philippines mobile number to `+639XXXXXXXXX`.
 * Accepts `09XXXXXXXXX` or `+639XXXXXXXXX` (spaces and dashes are ignored).
 * Returns `null` if invalid.
 */
export function normalizePhilippinePhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s-]+/g, "");

  if (PH_LOCAL_REGEX.test(cleaned)) {
    return `+63${cleaned.slice(1)}`;
  }

  if (PH_INTL_REGEX.test(cleaned)) {
    return cleaned;
  }

  return null;
}

export function validatePhilippinePhone(raw: string): string | null {
  if (!raw.trim()) {
    return "Please enter your phone number.";
  }

  if (!normalizePhilippinePhone(raw)) {
    return "Enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).";
  }

  return null;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254 || /\s/.test(trimmed)) {
    return false;
  }

  const parts = trimmed.split("@");
  if (parts.length !== 2) {
    return false;
  }

  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !LOCAL_PART_REGEX.test(local)
  ) {
    return false;
  }

  if (
    !domain ||
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..")
  ) {
    return false;
  }

  const labels = domain.split(".");
  if (labels.length < 2) {
    return false;
  }

  const tld = labels[labels.length - 1];
  if (!TLD_REGEX.test(tld)) {
    return false;
  }

  return labels.every((label) => DOMAIN_LABEL_REGEX.test(label));
}

export function validateEmail(raw: string): string | null {
  if (!raw.trim()) {
    return "Please enter your email address.";
  }

  if (!isValidEmail(raw)) {
    return "Please enter a valid email address.";
  }

  return null;
}

const MAX_CLIENT_NAME_LENGTH = 120;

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

export type BookingDetailsField = "name" | "phone" | "email";
export type BookingDetailsFieldErrors = Partial<
  Record<BookingDetailsField, string>
>;

export type BookingDetailsValidationResult =
  | {
      ok: true;
      payload: ClientDetailsPayload;
    }
  | {
      ok: false;
      errors: BookingDetailsFieldErrors;
      firstInvalidField: BookingDetailsField;
    };

export function validateClientName(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Please enter your full name.";
  }
  if (trimmed.length > MAX_CLIENT_NAME_LENGTH) {
    return `Name must be ${MAX_CLIENT_NAME_LENGTH} characters or less.`;
  }
  return null;
}

export function validateBookingDetails(
  values: ClientDetailsFormValues,
): BookingDetailsValidationResult {
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim();
  const errors: BookingDetailsFieldErrors = {};

  const nameError = validateClientName(values.name);
  if (nameError) {
    errors.name = nameError;
  }

  const phoneError = validatePhilippinePhone(values.phone);
  if (phoneError) {
    errors.phone = phoneError;
  }

  const emailError = validateEmail(trimmedEmail);
  if (emailError) {
    errors.email = emailError;
  }

  if (errors.name) {
    return { ok: false, errors, firstInvalidField: "name" };
  }
  if (errors.phone) {
    return { ok: false, errors, firstInvalidField: "phone" };
  }
  if (errors.email) {
    return { ok: false, errors, firstInvalidField: "email" };
  }

  const normalizedPhone = normalizePhilippinePhone(values.phone);
  if (!normalizedPhone) {
    return {
      ok: false,
      errors: {
        phone:
          "Enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).",
      },
      firstInvalidField: "phone",
    };
  }

  return {
    ok: true,
    payload: {
      client_name: trimmedName,
      client_phone: normalizedPhone,
      client_email: trimmedEmail,
      notes: values.notes.trim() || null,
    },
  };
}
