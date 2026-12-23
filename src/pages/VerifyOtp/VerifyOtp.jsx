import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowLeft,
  FiCheckCircle,
  FiKey,
} from "react-icons/fi";
import useTranslation from "../../hooks/useTranslation";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { getRoleRedirectPath } from "../../utils/roleRedirect";
import { saveResetToken } from "../../utils/authSession";
import AuthBrand from "../../components/AuthBrand/AuthBrand";
import "../Shop/Shop.css";
import "../Login/Login.css";

function normalizeOtpDigits(value = "") {
  return String(value ?? "")
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "")
    .slice(0, 6);
}

export default function VerifyOtp() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const isRTL = language === "ar";

  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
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
    }
  }, [isAuthenticated, user, navigate]);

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

  const handleOtpChange = (val) => {
    const cleaned = normalizeOtpDigits(val);
    setOtp(cleaned);
    if (otpError) {
      setOtpError("");
    }
  };

  const validateForm = () => {
    if (!otp) {
      setOtpError(t("verifyOtp.validation.otpRequired"));
      return false;
    }
    if (!/^\d{6}$/.test(otp)) {
      setOtpError(t("verifyOtp.validation.otpLength"));
      return false;
    }
    setOtpError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading || submittingRef.current) return;

    setOtpError("");
    if (!validateForm()) {
      showToastMessage(t("verifyOtp.validation.fixErrors"), "error");
      return;
    }

    submittingRef.current = true;
    setIsLoading(true);
    try {
      const responseData = await authService.verifyOtp(otp, language);
      const resetToken =
        responseData?.reset_token ?? responseData?.data?.reset_token;

      if (
        responseData?.success === true &&
        typeof resetToken === "string" &&
        resetToken.trim().length > 0
      ) {
        saveResetToken(resetToken);
        const successMsg = responseData.message;
        if (successMsg) {
          showToastMessage(successMsg, "success");
        }
        redirectTimerRef.current = setTimeout(() => {
          navigate("/reset-password", {
            replace: true,
            state: successMsg ? { toastMessage: successMsg } : undefined,
          });
        }, 700);
      } else {
        showToastMessage(
          responseData?.message || t("verifyOtp.invalidTokenResponse"),
          "error"
        );
      }
    } catch (error) {
      console.error("Verify OTP error:", error);

      if (error.response) {
        const { status, data } = error.response;
        if (status === 422 && data?.errors?.otp) {
          const fieldMsg = Array.isArray(data.errors.otp)
            ? data.errors.otp[0]
            : String(data.errors.otp);
          setOtpError(fieldMsg);
          showToastMessage(
            data?.message || fieldMsg || t("verifyOtp.validation.invalidData"),
            "error"
          );
        } else {
          const errMsg = data?.message || t("verifyOtp.unexpectedError");
          setOtpError(errMsg);
          showToastMessage(errMsg, "error");
        }
      } else if (error.request) {
        showToastMessage(t("verifyOtp.networkError"), "error");
      } else {
        showToastMessage(
          error.message || t("verifyOtp.unexpectedError"),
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
          {/* Back to Forgot Password Link */}
          <Link
            to="/forgot-password"
            className="login-back-btn"
            aria-label={t("verifyOtp.backToForgot")}
          >
            <FiArrowLeft className="back-arrow-icon" size={16} />
            <span>{t("verifyOtp.backToForgot")}</span>
          </Link>

          {/* Card Panel */}
          <div className="login-card">
            <AuthBrand />
            {/* Premium Badge */}
            <div className="login-badge" role="status">
              <span>{t("verifyOtp.badge")}</span>
            </div>

            {/* Header Title */}
            <h1 className="login-title">{t("verifyOtp.title")}</h1>
            <p className="login-subtitle">{t("verifyOtp.subtitle")}</p>

            {/* Form submit handler */}
            <form className="login-form" onSubmit={handleSubmit} noValidate>
              {/* OTP Field Group */}
              <div className="input-group">
                <label htmlFor="verify-otp-input" className="input-label">
                  {t("verifyOtp.otpLabel")}
                </label>
                <div className="input-box-wrapper">
                  <FiKey className="input-prefix-icon" size={18} />
                  <input
                    id="verify-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    dir="ltr"
                    className="login-input"
                    value={otp}
                    onChange={(e) => handleOtpChange(e.target.value)}
                    placeholder={t("verifyOtp.otpPlaceholder")}
                    required
                    aria-required="true"
                    disabled={isLoading}
                  />
                </div>
                {otpError && (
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
                    {otpError}
                  </span>
                )}
              </div>

              {/* Primary submit button */}
              <button
                type="submit"
                className="login-submit-btn"
                aria-label={t("verifyOtp.submitAria")}
                disabled={isLoading}
                style={isLoading ? { opacity: 0.7, cursor: "not-allowed" } : {}}
              >
                {isLoading ? (
                  <>
                    <FiActivity
                      size={18}
                      className="login-btn-icon animate-spin"
                    />
                    <span>{t("verifyOtp.verifying")}</span>
                  </>
                ) : (
                  <>
                    <FiCheckCircle size={18} className="login-btn-icon" />
                    <span>{t("verifyOtp.submitButton")}</span>
                  </>
                )}
              </button>
            </form>

            {/* Divider line */}
            <div className="login-divider"></div>

            {/* Back to Sign In link */}
            <p className="no-account-text">
              {t("verifyOtp.rememberedPassword")}{" "}
              <Link to="/login" className="register-link">
                {t("verifyOtp.backToLogin")}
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
