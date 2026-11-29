import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useAuth } from "../context/AuthContext";
import { DEMO_CREDENTIALS } from "../data/auth";
import Icon from "./Icon";

const schema = yup.object({
  email: yup
    .string()
    .trim()
    .email("Enter a valid email address.")
    .required("Email is required."),
  password: yup
    .string()
    .required("Password is required.")
    .min(6, "Use at least 6 characters."),
});

export default function LoginForm() {
  const { login, isDemo, error } = useAuth();
  const [visible, setVisible] = useState(false);
  const [loginError, setLoginError] = useState("");
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  async function onSubmit(values) {
    setLoginError("");
    try {
      await login(values.email, values.password);
    } catch (failure) {
      setLoginError(failure?.message || "Unable to log in. Please try again.");
    }
  }

  function fillDemo() {
    setValue("email", DEMO_CREDENTIALS.email, { shouldValidate: true });
    setValue("password", DEMO_CREDENTIALS.password, { shouldValidate: true });
    setLoginError("");
  }

  return (
    <form
      className="login-form"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label="Log in"
      aria-busy={isSubmitting}
    >
      <div className="login-field">
        <label className="sr-only" htmlFor="email">
          Email address
        </label>
        <input
          id="email"
          type="email"
          placeholder="Email address"
          disabled={isSubmitting}
          autoComplete="username"
          {...register("email")}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
        />
        {errors.email && (
          <p className="field-error" id="email-error">
            {errors.email.message}
          </p>
        )}
      </div>
      <div className="login-field">
        <label className="sr-only" htmlFor="password">
          Password
        </label>
        <div className="password-field">
          <input
            id="password"
            type={visible ? "text" : "password"}
            placeholder="Password"
            disabled={isSubmitting}
            autoComplete="current-password"
            {...register("password")}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            <Icon name={visible ? "eye-off" : "eye"} />
          </button>
        </div>
        {errors.password && (
          <p className="field-error" id="password-error">
            {errors.password.message}
          </p>
        )}
      </div>
      {(loginError || error) && (
        <p className="form-error" role="alert">
          {loginError || error}
        </p>
      )}
      <button
        className="button button-primary login-submit"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Logging in…" : "Log In Now"}
      </button>
      {isDemo && (
        <div className="demo-access">
          <p>Demo workspace · saved in this browser</p>
          <button type="button" disabled={isSubmitting} onClick={fillDemo}>
            Use demo credentials
          </button>
        </div>
      )}
    </form>
  );
}
