import {
  type ComponentPropsWithRef,
  type ReactNode,
  type Ref,
} from "react";
import { useShake } from "../hooks/useShake";

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

function mergeDescribedBy(
  ...ids: Array<string | undefined>
): string | undefined {
  const joined = ids.filter(Boolean).join(" ");
  return joined || undefined;
}

type BaseFieldProps = {
  id: string;
  label: string;
  optional?: boolean;
  error?: string | null;
  hasError?: boolean;
  shakeKey?: number;
  hint?: ReactNode;
};

export type FormInputProps = BaseFieldProps &
  Omit<ComponentPropsWithRef<"input">, "id"> & {
    endAdornment?: ReactNode;
  };

export type FormTextareaProps = BaseFieldProps &
  Omit<ComponentPropsWithRef<"textarea">, "id">;

export function FormInput({
  id,
  label,
  optional,
  error,
  hasError,
  shakeKey,
  hint,
  endAdornment,
  className = "",
  onAnimationEnd,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ref,
  ...inputProps
}: FormInputProps) {
  const isInvalid = Boolean(error) || Boolean(hasError);
  const wrapperShakeRef = useShake<HTMLDivElement>(
    shakeKey,
    Boolean(endAdornment) && isInvalid,
  );
  const inputShakeRef = useShake<HTMLInputElement>(
    shakeKey,
    !endAdornment && isInvalid,
  );

  const errorId = error ? `${id}-error` : undefined;
  const hintId = !error && hint ? `${id}-hint` : undefined;
  const describedBy = mergeDescribedBy(ariaDescribedBy, errorId ?? hintId);

  const inputElement = (
    <input
      ref={(node) => {
        if (!endAdornment) {
          inputShakeRef.current = node;
        }
        assignRef(ref, node);
      }}
      id={id}
      aria-invalid={ariaInvalid ?? isInvalid}
      aria-describedby={describedBy}
      onAnimationEnd={(e) => {
        if (!endAdornment && e.animationName === "input-shake") {
          e.currentTarget.classList.remove("animate-input-shake");
        }
        onAnimationEnd?.(e);
      }}
      className={`input-field text-base sm:text-sm ${
        endAdornment ? "pr-10!" : ""
      } ${isInvalid ? "input-field-error" : ""} ${className}`.trim()}
      {...inputProps}
    />
  );

  return (
    <div className="space-y-1 min-w-0">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {optional && (
          <>
            {" "}
            <span className="text-muted font-normal">(optional)</span>
          </>
        )}
      </label>

      {endAdornment ? (
        <div
          ref={wrapperShakeRef}
          onAnimationEnd={(e) => {
            if (e.animationName === "input-shake") {
              e.currentTarget.classList.remove("animate-input-shake");
            }
          }}
          className="relative"
        >
          {inputElement}
          {endAdornment}
        </div>
      ) : (
        inputElement
      )}

      {error ? (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormTextarea({
  id,
  label,
  optional,
  error,
  hasError,
  shakeKey,
  hint,
  className = "",
  onAnimationEnd,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ref,
  ...textareaProps
}: FormTextareaProps) {
  const isInvalid = Boolean(error) || Boolean(hasError);
  const textareaShakeRef = useShake<HTMLTextAreaElement>(shakeKey, isInvalid);

  const errorId = error ? `${id}-error` : undefined;
  const hintId = !error && hint ? `${id}-hint` : undefined;
  const describedBy = mergeDescribedBy(ariaDescribedBy, errorId ?? hintId);

  return (
    <div className="space-y-1 min-w-0">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {optional && (
          <>
            {" "}
            <span className="text-muted font-normal">(optional)</span>
          </>
        )}
      </label>

      <textarea
        ref={(node) => {
          textareaShakeRef.current = node;
          assignRef(ref, node);
        }}
        id={id}
        aria-invalid={ariaInvalid ?? isInvalid}
        aria-describedby={describedBy}
        onAnimationEnd={(e) => {
          if (e.animationName === "input-shake") {
            e.currentTarget.classList.remove("animate-input-shake");
          }
          onAnimationEnd?.(e);
        }}
        className={`input-field text-base sm:text-sm resize-none ${
          isInvalid ? "input-field-error" : ""
        } ${className}`.trim()}
        {...textareaProps}
      />

      {error ? (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
