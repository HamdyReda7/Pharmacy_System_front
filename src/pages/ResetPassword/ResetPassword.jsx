import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowLeft,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
} from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { getRoleRedirectPath } from "../../utils/roleRedirect";
import { clearResetToken, loadResetToken } from "../../utils/authSession";
import AuthBrand from "../../components/AuthBrand/AuthBrand";
import "../Shop/Shop.css";
import "../Login/Login.css";

export default function ResetPassword() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const isRTL = language === "ar";

  const resetToken = loadResetToken();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({ password: "", confirmPassword: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [toast, setToast] = useState(() =>
    location.state?.toastMessage
      ? { message: location.state.toastMessage, type: "success" }
      : null
  );

  const toastTimerRef = useRef(null);
  const redirectTimerRef = useRef(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRoleRedirectPath(user.role), { replace: true });
      return;
    }
    if (!resetToken && !isCompleted) {
      navigate("/forgot-password", {
        replace: true,
        state: { toastError: t("resetPassword.missingToken") },
      });
    }
  }, [isAuthenticated, user, resetToken, isCompleted, navigate, t]);

  useEffect(() => {
    if (location.state?.toastMessage) {
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 5000);
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, [location.state?.toastMessage]);

  const showToastMessage = (message, type = "success") => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 5000);
  };

  const handlePasswordChange = (val) => {
    setPassword(val);
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: "" }));
    }
  };

  const handleConfirmPasswordChange = (val) => {
    setConfirmPassword(val);
    if (errors.confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: "" }));
    }
  };

  const validateForm = () => {
    const nextErrors = { password: "", confirmPassword: "" };
    let valid = true;

    if (!password) {
      nextErrors.password = t("resetPassword.validation.passwordRequired");
      valid = false;
    } else if (password.length < 8) {
      nextErrors.password = t("resetPassword.validation.passwordMin");
      valid = false;
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = t("resetPassword.validation.confirmRequired");
      valid = false;
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = t(
        "resetPassword.validation.passwordMismatch"
      );
      valid = false;
    }

    setErrors(nextErrors);
    return valid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading || submittingRef.current || isCompleted) return;

    const currentResetToken = loadResetToken();
    if (!currentResetToken) {
      showToastMessage(t("resetPassword.missingToken"), "error");
      navigate("/forgot-password", {
        replace: true,
        state: { toastError: t("resetPassword.missingToken") },
      });
      return;
    }

    setErrors({ password: "", confirmPassword: "" });
    if (!validateForm()) {
      showToastMessage(t("resetPassword.validation.fixErrors"), "error");
      return;
    }

    submittingRef.current = true;
    setIsLoading(true);
    try {
      const responseData = await authService.resetPassword(
        {
          reset_token: currentResetToken,
          password,
          password_confirmation: confirmPassword,
        },
        language
      );

      if (responseData?.success === true) {
        clearResetToken();
        setIsCompleted(true);
        showToastMessage(
          responseData.message || t("resetPassword.successMessage"),
          "success"
        );
        redirectTimerRef.current = setTimeout(() => {
          navigate("/login", { replace: true });
        }, 1500);
      } else {
        showToastMessage(
          responseData?.message || t("resetPassword.unexpectedError"),
          "error"
        );
      }
    } catch (error) {
      console.error("Reset password error:", error);

      if (error.response) {
        const { status, data } = error.response;
        if (status === 422 && data?.errors) {
          const nextErrors = { password: "", confirmPassword: "" };
          if (data.errors.password) {
            nextErrors.password = Array.isArray(data.errors.password)
              ? data.errors.password[0]
              : String(data.errors.password);
          }
          if (data.errors.password_confirmation) {
            nextErrors.confirmPassword = Array.isArray(
              data.errors.password_confirmation
            )
              ? data.errors.password_confirmation[0]
              : String(data.errors.password_confirmation);
          }
          setErrors(nextErrors);

          const tokenErr = data.errors.reset_token
            ? Array.isArray(data.errors.reset_token)
              ? data.errors.reset_token[0]
              : String(data.errors.reset_token)
            : "";

          showToastMessage(
            data?.message ||
              tokenErr ||
              nextErrors.password ||
              nextErrors.confirmPassword ||
              t("resetPassword.validation.invalidData"),
            "error"
          );
        } else {
          showToastMessage(
            data?.message || t("resetPassword.unexpectedError"),
            "error"
          );
        }
      } else if (error.request) {
        showToastMessage(t("resetPassword.networkError"), "error");
      } else {
        showToastMessage(
          error.message || t("resetPassword.unexpectedError"),
          "error"
        );
      }
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Left Side: Form Section (reuses exact Login layout & card) */}
      <div className="login-form-side">
        <div className="login-form-wrapper">
          {/* Back Link */}
          <Link
            to={resetToken ? "/verify-otp" : "/forgot-password"}
            className="login-back-btn"
            aria-label={
              resetToken
                ? t("resetPassword.backToVerify")
                : t("resetPassword.backToForgot")
            }
          >
            <FiArrowLeft className="back-arrow-icon" size={16} />
            <span>
              {resetToken
                ? t("resetPassword.backToVerify")
                : t("resetPassword.backToForgot")}
            </span>
          </Link>

          {/* Card Panel */}
          <div className="login-card">
            <AuthBrand />
            {/* Premium Badge */}
            <div className="login-badge" role="status">
              <span>{t("resetPassword.badge")}</span>
            </div>

            {/* Header Title */}
            <h1 className="login-title">{t("resetPassword.title")}</h1>
            <p className="login-subtitle">
              {resetToken || isCompleted
                ? t("resetPassword.subtitle")
                : t("resetPassword.missingToken")}
            </p>

            {resetToken || isCompleted ? (
              <form className="login-form" onSubmit={handleSubmit} noValidate>
                {/* New Password Field Group */}
                <div className="input-group">
                  <label htmlFor="reset-password-input" className="input-label">
                    {t("resetPassword.newPassword")}
                  </label>
                  <div className="input-box-wrapper">
                    <FiLock className="input-prefix-icon" size={18} />
                    <input
                      id="reset-password-input"
                      type={showPassword ? "text" : "password"}
                      className="login-input password-input-field"
                      value={password}
                      onChange={(e) => handlePasswordChange(e.target.value)}
                      placeholder={t("resetPassword.passwordPlaceholder")}
                      required
                      aria-required="true"
                      disabled={isLoading || isCompleted}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? t("resetPassword.hidePassword")
                          : t("resetPassword.showPassword")
                      }
                      disabled={isLoading || isCompleted}
                    >
                      {showPassword ? (
                        <FiEyeOff size={18} />
                      ) : (
                        <FiEye size={18} />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <span
                      className="field-error-message"
                      style={{
                        color: "var(--danger)",
                        fontSize: "0.825rem",
                        marginTop: "4px",
                        display: "block",
                        fontWeight: "500",
                      }}
                    >
                      {errors.password}
                    </span>
                  )}
                </div>

                {/* Confirm Password Field Group */}
                <div className="input-group">
                  <label
                    htmlFor="reset-confirm-password-input"
                    className="input-label"
                  >
                    {t("resetPassword.confirmPassword")}
                  </label>
                  <div className="input-box-wrapper">
                    <FiLock className="input-prefix-icon" size={18} />
                    <input
                      id="reset-confirm-password-input"
                      type={showConfirmPassword ? "text" : "password"}
                      className="login-input password-input-field"
                      value={confirmPassword}
                      onChange={(e) =>
                        handleConfirmPasswordChange(e.target.value)
                      }
                      placeholder={t("resetPassword.passwordPlaceholder")}
                      required
                      aria-required="true"
                      disabled={isLoading || isCompleted}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? t("resetPassword.hideConfirmPassword")
                          : t("resetPassword.showConfirmPassword")
                      }
                      disabled={isLoading || isCompleted}
                    >
                      {showConfirmPassword ? (
                        <FiEyeOff size={18} />
                      ) : (
                        <FiEye size={18} />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <span
                      className="field-error-message"
                      style={{
                        color: "var(--danger)",
                        fontSize: "0.825rem",
                        marginTop: "4px",
                        display: "block",
                        fontWeight: "500",
                      }}
                    >
                      {errors.confirmPassword}
                    </span>
                  )}
                </div>

                {/* Primary submit button */}
                <button
                  type="submit"
                  className="login-submit-btn"
                  aria-label={t("resetPassword.submitAria")}
                  disabled={isLoading || isCompleted}
                  style={
                    isLoading || isCompleted
                      ? { opacity: 0.7, cursor: "not-allowed" }
                      : {}
                  }
                >
                  {isLoading ? (
                    <>
                      <FiActivity
                        size={18}
                        className="login-btn-icon animate-spin"
                      />
                      <span>{t("resetPassword.submitting")}</span>
                    </>
                  ) : (
                    <>
                      <FiLock size={18} className="login-btn-icon" />
                      <span>{t("resetPassword.submitButton")}</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <Link
                to="/forgot-password"
                className="login-submit-btn"
                style={{ textDecoration: "none" }}
              >
                <span>{t("resetPassword.backToForgot")}</span>
              </Link>
            )}

            {/* Divider line */}
            <div className="login-divider"></div>

            {/* Back to Sign In link */}
            <p className="no-account-text">
              {t("resetPassword.rememberedPassword")}{" "}
              <Link to="/login" className="register-link">
                {t("resetPassword.backToLogin")}
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Right Side: Visual Section (identical to Login) */}
      <div className="login-visual-side">
        <div className="visual-content">
          <div className="visual-status-card">
            <div className="visual-icon-wrapper">
              <FiActivity size={24} />
            </div>
            <div className="visual-status-info">
              <span className="visual-status-title">
                {t("login.visualBadgeTitle")}
              </span>
              <span className="visual-status-desc">
                {t("login.visualBadgeDesc")}
              </span>
            </div>
          </div>

          <h2 className="visual-heading">
            {t("login.visualTitleLine1")} <br />
            <span className="accent-text">{t("login.visualTitleLine2")}</span>
          </h2>

          <p className="visual-desc">{t("login.visualDesc")}</p>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={
            toast.type === "error"
              ? { borderInlineStartColor: "var(--danger)" }
              : {}
          }
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle
                className="toast-icon"
                style={{ color: "var(--success)" }}
              />
            ) : (
              <FiAlertCircle
                className="toast-icon"
                style={{ color: "var(--danger)" }}
              />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <style>{`
        @keyframes button-spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin {
          animation: button-spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
