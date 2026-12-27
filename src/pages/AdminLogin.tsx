import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { BiHide, BiShow } from "react-icons/bi";
import { supabase } from "../lib/supabase";
import { validateEmail } from "../utils/validation";
import { FormInput } from "../components/FormField";

type LoginField = "email" | "password";
type FieldErrors = Partial<Record<LoginField, string>>;

export default function AdminLogin() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [hidePassword, setHidePassword] = useState(true);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [authFailed, setAuthFailed] = useState(false);
  const [error, setError] = useState<string>("");
  const [shakeKey, setShakeKey] = useState(0);
  const navigate = useNavigate();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const clearFieldError = (field: LoginField) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (authFailed) {
      setAuthFailed(false);
      setError("");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors: FieldErrors = {};
    const emailError = validateEmail(email);
    if (emailError) {
      nextErrors.email = emailError;
    }

    if (!password) {
      nextErrors.password = "Please enter your password.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setAuthFailed(false);
      setError("");
      setShakeKey((prev) => prev + 1);

      if (nextErrors.email) {
        emailRef.current?.focus();
      } else if (nextErrors.password) {
        passwordRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setAuthFailed(false);
    setError("");
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (signInError) {
      setAuthFailed(true);
      setError(signInError.message); // e.g. "Invalid login credentials"
      setShakeKey((prev) => prev + 1);
      return;
    }

    navigate("/admin");
  };

  return (
    <div className="min-h-svh bg-canvas bg-[radial-gradient(var(--color-border-strong)_1px,transparent_1px)] [background-size:20px_20px] flex justify-center items-center">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card p-7 flex flex-col gap-5 w-full max-w-sm mx-4"
      >
        <div className="flex flex-col gap-1.5 mb-4">
          <span className="text-xs font-medium text-muted">
            Barber portal
          </span>
          <h1 className="text-subheading font-display leading-tight">
            CORTEssentials
          </h1>
        </div>

        <FormInput
          ref={emailRef}
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearFieldError("email");
          }}
          error={fieldErrors.email}
          hasError={authFailed}
          shakeKey={shakeKey}
        />

        <div className="flex flex-col">
          <FormInput
            ref={passwordRef}
            id="password"
            label="Password"
            type={hidePassword ? "password" : "text"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
            }}
            error={fieldErrors.password}
            hasError={authFailed}
            shakeKey={shakeKey}
            endAdornment={
              <button
                type="button"
                aria-label={hidePassword ? "Show password" : "Hide password"}
                className="absolute inset-y-0 right-0 px-3 flex items-center cursor-pointer"
                onClick={() => setHidePassword(!hidePassword)}
              >
                {hidePassword ? <BiHide size={20} /> : <BiShow size={20} />}
              </button>
            }
          />
          <p className="self-end py-2 text-muted cursor-pointer hover:underline text-sm">
            Forgot password?
          </p>
        </div>

        <button className="btn-primary" disabled={loading}>
          {loading ? "Loading..." : "Login"}
        </button>
        {error && (
          <p className="text-danger text-sm text-center italic">{error}</p>
        )}
      </form>
    </div>
  );
}
