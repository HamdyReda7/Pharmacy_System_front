import { useState } from "react";
import useTranslation from "../../hooks/useTranslation";
import { Link } from "react-router-dom";
import { 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiLock, 
  FiEye, 
  FiEyeOff, 
  FiArrowLeft, 
  FiUserPlus, 
  FiActivity 
} from "react-icons/fi";
import "./CreateAccount.css";

export default function CreateAccount() {
  const { t, language } = useTranslation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const isRTL = language === "ar";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName || !email || !phone || !password || !confirmPassword || !acceptTerms) return;
    if (password !== confirmPassword) return;
    
    // Future API integrations anchor
    console.log("Registering customer:", { fullName, email, phone, password, acceptTerms });
  };

  return (
    <div className="register-page-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Left Side: Visual Section */}
      <div className="register-visual-side">
        <div className="visual-content">
          <div className="visual-status-card">
            <div className="visual-icon-wrapper">
              <FiActivity size={24} />
            </div>
            <div className="visual-status-info">
              <span className="visual-status-title">{t("createAccount.visualBadgeTitle")}</span>
              <span className="visual-status-desc">{t("createAccount.visualBadgeDesc")}</span>
            </div>
          </div>
          
          <h2 className="visual-heading">
            {t("createAccount.visualTitleLine1")} <br />
            <span className="accent-text">{t("createAccount.visualTitleLine2")}</span>
          </h2>
          
          <p className="visual-desc">
            {t("createAccount.visualDesc")}
          </p>
        </div>
      </div>

      {/* Right Side: Form Section */}
      <div className="register-form-side">
        <div className="register-form-wrapper">
          
          {/* Back to Home Link */}
          <Link to="/" className="register-back-btn" aria-label={t("createAccount.backHome")}>
            <FiArrowLeft className="back-arrow-icon" size={16} />
            <span>{t("createAccount.backHome")}</span>
          </Link>

          {/* Register Card Panel */}
          <div className="register-card">
            
            {/* Premium Badge */}
            <div className="register-badge" role="status">
              <span>{t("createAccount.badge")}</span>
            </div>

            {/* Header Title */}
            <h1 className="register-title">{t("createAccount.title")}</h1>
            <p className="register-subtitle">{t("createAccount.subtitle")}</p>

            {/* Form submit handler */}
            <form className="register-form" onSubmit={handleSubmit}>
              
              {/* Full Name Field Group */}
              <div className="input-group">
                <label htmlFor="register-name-input" className="input-label">
                  {t("createAccount.fullName")}
                </label>
                <div className="input-box-wrapper">
                  <FiUser className="input-prefix-icon" size={18} />
                  <input 
                    id="register-name-input"
                    type="text" 
                    className="register-input" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t("createAccount.namePlaceholder")}
                    required
                    aria-required="true"
                  />
                </div>
              </div>

              {/* Email Field Group */}
              <div className="input-group">
                <label htmlFor="register-email-input" className="input-label">
                  {t("createAccount.email")}
                </label>
                <div className="input-box-wrapper">
                  <FiMail className="input-prefix-icon" size={18} />
                  <input 
                    id="register-email-input"
                    type="email" 
                    className="register-input" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("createAccount.emailPlaceholder")}
                    required
                    aria-required="true"
                  />
                </div>
              </div>

              {/* Phone Number Field Group */}
              <div className="input-group">
                <label htmlFor="register-phone-input" className="input-label">
                  {t("createAccount.phone")}
                </label>
                <div className="input-box-wrapper">
                  <FiPhone className="input-prefix-icon" size={18} />
                  <input 
                    id="register-phone-input"
                    type="tel" 
                    className="register-input" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t("createAccount.phonePlaceholder")}
                    required
                    aria-required="true"
                  />
                </div>
              </div>

              {/* Password Field Group */}
              <div className="input-group">
                <label htmlFor="register-password-input" className="input-label">
                  {t("createAccount.password")}
                </label>
                <div className="input-box-wrapper">
                  <FiLock className="input-prefix-icon" size={18} />
                  <input 
                    id="register-password-input"
                    type={showPassword ? "text" : "password"} 
                    className="register-input password-input-field" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("createAccount.passwordPlaceholder")}
                    required
                    aria-required="true"
                  />
                  <button 
                    type="button" 
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? t("createAccount.hidePassword") : t("createAccount.showPassword")}
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password Field Group */}
              <div className="input-group">
                <label htmlFor="register-confirm-input" className="input-label">
                  {t("createAccount.confirmPassword")}
                </label>
                <div className="input-box-wrapper">
                  <FiLock className="input-prefix-icon" size={18} />
                  <input 
                    id="register-confirm-input"
                    type={showConfirmPassword ? "text" : "password"} 
                    className="register-input password-input-field" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t("createAccount.passwordPlaceholder")}
                    required
                    aria-required="true"
                  />
                  <button 
                    type="button" 
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? t("createAccount.hideConfirmPassword") : t("createAccount.showConfirmPassword")}
                  >
                    {showConfirmPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>

              {/* Accept Terms Checkbox */}
              <div className="form-options-row">
                <label className="remember-checkbox-label">
                  <input 
                    type="checkbox" 
                    className="remember-checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    required
                  />
                  <span className="checkbox-text">
                    {t("createAccount.acceptTerms")}{" "}
                    <Link to="/terms" className="terms-link-span">
                      {t("createAccount.terms")}
                    </Link>
                  </span>
                </label>
              </div>

              {/* Primary register submit button */}
              <button type="submit" className="register-submit-btn" aria-label={t("createAccount.submitAria")}>
                <FiUserPlus size={18} className="register-btn-icon" />
                <span>{t("createAccount.createButton")}</span>
              </button>

            </form>

            {/* Divider line */}
            <div className="register-divider"></div>

            {/* Already have an account link */}
            <p className="no-account-text">
              {t("createAccount.haveAccount")}{" "}
              <Link to="/login" className="register-link">
                {t("createAccount.login")}
              </Link>
            </p>

          </div>
        </div>
      </div>

    </div>
  );
}
