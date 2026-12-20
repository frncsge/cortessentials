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
