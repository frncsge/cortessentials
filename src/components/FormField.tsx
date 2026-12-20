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

function useShakeTarget<T extends HTMLElement>(
  isInvalid: boolean,
  shakeKey?: number,
) {
  const targetRef = useRef<T | null>(null);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    el.classList.remove("animate-input-shake");
    if (!isInvalid || !shakeKey) return;

    void el.offsetWidth;
    el.classList.add("animate-input-shake");
  }, [isInvalid, shakeKey]);

  return targetRef;
}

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
  ref,
  ...inputProps
}: FormInputProps) {
  const isInvalid = Boolean(error) || Boolean(hasError);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapperShakeRef = useShakeTarget<HTMLDivElement>(
    Boolean(endAdornment) && isInvalid,
    shakeKey,
  );
  const inputShakeRef = useShakeTarget<HTMLInputElement>(
    !endAdornment && isInvalid,
    shakeKey,
  );

  useImperativeHandle(ref as Ref<HTMLInputElement>, () =>
    (endAdornment ? inputRef.current : inputShakeRef.current) as HTMLInputElement,
  );

  const errorId = error ? `${id}-error` : undefined;
  const hintId = !error && hint ? `${id}-hint` : undefined;

  const inputElement = (
    <input
      ref={endAdornment ? inputRef : inputShakeRef}
      id={id}
      aria-invalid={isInvalid}
      aria-describedby={errorId ?? hintId}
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
  hasError,
  shakeKey,
  hint,
  className = "",
  onAnimationEnd,
  ref,
  ...textareaProps
}: FormTextareaProps) {
  const isInvalid = Boolean(error) || Boolean(hasError);
  const textareaShakeRef = useShakeTarget<HTMLTextAreaElement>(
    isInvalid,
    shakeKey,
  );

  useImperativeHandle(
    ref as Ref<HTMLTextAreaElement>,
    () => textareaShakeRef.current as HTMLTextAreaElement,
  );

  const errorId = error ? `${id}-error` : undefined;
  const hintId = !error && hint ? `${id}-hint` : undefined;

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
        ref={textareaShakeRef}
        id={id}
        aria-invalid={isInvalid}
        aria-describedby={errorId ?? hintId}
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
