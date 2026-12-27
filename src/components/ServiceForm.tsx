import { useRef, useState } from "react";
import type { Service, ServicePayload } from "../types/serviceType";
import { FormInput } from "./FormField";
import { ModalBody, ModalFooter } from "./Modal";

type ServiceField = "name" | "price" | "duration";
type FieldErrors = Partial<Record<ServiceField, string>>;

type ServiceFormProps = {
  initialValues?: Service | null;
  onSubmit: (payload: ServicePayload) => Promise<void>;
  onCancel: () => void;
};

export default function ServiceForm({
  initialValues,
  onSubmit,
  onCancel,
}: ServiceFormProps) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [price, setPrice] = useState(
    initialValues ? String(initialValues.price) : "",
  );
  const [duration, setDuration] = useState(
    initialValues ? String(initialValues.duration_minutes) : "30",
  );
  const [isActive, setIsActive] = useState(initialValues?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [shakeKey, setShakeKey] = useState(0);

  const nameRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const durationRef = useRef<HTMLInputElement>(null);

  const clearFieldError = (field: ServiceField) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = name.trim();
    const parsedPrice = Number(price);
    const parsedDuration = Number(duration);
    const nextErrors: FieldErrors = {};

    if (!trimmedName) {
      nextErrors.name = "Service name is required.";
    }

    if (price === "" || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      nextErrors.price = "Enter a valid price (0 or higher).";
    }

    if (
      duration === "" ||
      !Number.isInteger(parsedDuration) ||
      parsedDuration <= 0
    ) {
      nextErrors.duration = "Must be a whole number greater than 0.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setShakeKey((prev) => prev + 1);

      if (nextErrors.name) {
        nameRef.current?.focus();
      } else if (nextErrors.price) {
        priceRef.current?.focus();
      } else if (nextErrors.duration) {
        durationRef.current?.focus();
      }
      return;
    }

    setSaving(true);
    setFieldErrors({});

    try {
      await onSubmit({
        name: trimmedName,
        price: parsedPrice,
        duration_minutes: parsedDuration,
        is_active: isActive,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col min-h-0 flex-1"
    >
      <ModalBody className="space-y-4">
        <FormInput
          ref={nameRef}
          id="service-name"
          label="Service Name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="e.g. CORTE (Haircut)"
          error={fieldErrors.name}
          shakeKey={shakeKey}
        />

        <div className="grid grid-cols-2 gap-3">
          <FormInput
            ref={priceRef}
            id="service-price"
            label="Price (₱)"
            type="number"
            min="0"
            step="any"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              clearFieldError("price");
            }}
            placeholder="129"
            error={fieldErrors.price}
            shakeKey={shakeKey}
          />

          <FormInput
            ref={durationRef}
            id="service-duration"
            label="Duration (min)"
            type="number"
            min="5"
            step="5"
            value={duration}
            onChange={(e) => {
              setDuration(e.target.value);
              clearFieldError("duration");
            }}
            placeholder="45"
            error={fieldErrors.duration}
            shakeKey={shakeKey}
          />
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-dark w-4 h-4 cursor-pointer"
          />
          Available for booking
        </label>
      </ModalBody>

      <ModalFooter align="end">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn-outline text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary text-sm"
          >
            {saving
              ? "Saving..."
              : initialValues
                ? "Save"
                : "Add Service"}
          </button>
        </div>
      </ModalFooter>
    </form>
  );
}
