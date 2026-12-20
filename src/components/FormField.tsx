import {
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
  type Ref,
} from "react";

type BaseFieldProps = {
  id: string;
  label: string;
  optional?: boolean;
  error?: string | null;
  shakeKey?: number;
  hint?: ReactNode;
};

export type FormInputProps = BaseFieldProps &
  Omit<ComponentPropsWithRef<"input">, "id">;

export type FormTextareaProps = BaseFieldProps &
  Omit<ComponentPropsWithRef<"textarea">, "id">;

function useShakeRef<T extends HTMLElement>(
  externalRef: Ref<T> | undefined,
  error?: string | null,
  shakeKey?: number,
) {
  const innerRef = useRef<T | null>(null);

  useImperativeHandle(externalRef, () => innerRef.current as T);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;

    el.classList.remove("animate-input-shake");
    if (!error || !shakeKey) return;

    void el.offsetWidth;
    el.classList.add("animate-input-shake");
  }, [error, shakeKey]);

  return innerRef;
}

export function FormInput({
  id,
  label,
  optional,
  error,
  shakeKey,
  hint,
  className = "",
  onAnimationEnd,
  ref,
  ...inputProps
}: FormInputProps) {
  const mergedRef = useShakeRef(ref, error, shakeKey);
  const errorId = error ? `${id}-error` : undefined;
  const hintId = !error && hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {optional && (
          <>
            {" "}
            <span className="text-muted font-normal">(optional)</span>
          </>
        )}
      </label>

      <input
        ref={mergedRef}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId ?? hintId}
        onAnimationEnd={(e) => {
          if (e.animationName === "input-shake") {
            e.currentTarget.classList.remove("animate-input-shake");
          }
          onAnimationEnd?.(e);
        }}
        className={`input-field text-base sm:text-sm ${
          error ? "input-field-error" : ""
        } ${className}`.trim()}
        {...inputProps}
      />

      {error ? (
        <p id={errorId} className="text-xs text-red-600">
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
  shakeKey,
  hint,
  className = "",
  onAnimationEnd,
  ref,
  ...textareaProps
}: FormTextareaProps) {
  const mergedRef = useShakeRef(ref, error, shakeKey);
  const errorId = error ? `${id}-error` : undefined;
  const hintId = !error && hint ? `${id}-hint` : undefined;

  return (
    <div className="space-y-1">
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
        ref={mergedRef}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId ?? hintId}
        onAnimationEnd={(e) => {
          if (e.animationName === "input-shake") {
            e.currentTarget.classList.remove("animate-input-shake");
          }
          onAnimationEnd?.(e);
        }}
        className={`input-field text-base sm:text-sm resize-none ${
          error ? "input-field-error" : ""
        } ${className}`.trim()}
        {...textareaProps}
      />

      {error ? (
        <p id={errorId} className="text-xs text-red-600">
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
