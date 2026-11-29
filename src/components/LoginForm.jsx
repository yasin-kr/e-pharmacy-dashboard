import { useTranslation } from "../i18n/useTranslation";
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
  const { t, errorText } = useTranslation();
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
      aria-label={t("Log in")}
      aria-busy={isSubmitting}
    >
      <div className="login-field">
        <label className="login-label" htmlFor="email">
          {t("Email address")}
        </label>
        <div className="input-with-icon">
          <Icon name="mail" />
          <input
            id="email"
            type="email"
            placeholder={t("Enter your email")}
            disabled={isSubmitting}
            autoComplete="username"
            {...register("email")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
        </div>
        {errors.email && (
          <p className="field-error" id="email-error">
            {t(errors.email.message)}
          </p>
        )}
      </div>
      <div className="login-field">
        <label className="login-label" htmlFor="password">
          {t("Password")}
        </label>
        <div className="password-field input-with-icon">
          <Icon name="lock" />
          <input
            id="password"
            type={visible ? "text" : "password"}
            placeholder={t("Enter your password")}
            disabled={isSubmitting}
            autoComplete="current-password"
            {...register("password")}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={t(visible ? "Hide password" : "Show password")}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            <Icon name={visible ? "eye-off" : "eye"} />
          </button>
        </div>
        {errors.password && (
          <p className="field-error" id="password-error">
            {t(errors.password.message)}
          </p>
        )}
      </div>
      {(loginError || error) && (
        <p className="form-error" role="alert">
          {errorText(loginError || error)}
        </p>
      )}
      <button
        className="button button-primary login-submit"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting && <span className="spinner" aria-hidden="true" />}
        {t(isSubmitting ? "Logging in…" : "Log In Now")}
        <Icon name="chevron" />
      </button>
      {isDemo && (
        <div className="demo-access">
          <p>{t("Demo workspace · saved in this browser")}</p>
          <button type="button" disabled={isSubmitting} onClick={fillDemo}>
            {t("Use demo credentials")}
          </button>
        </div>
      )}
    </form>
  );
}
