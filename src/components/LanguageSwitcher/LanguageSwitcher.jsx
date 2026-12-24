import { LuLanguages } from "react-icons/lu";
import useTranslation from "../../hooks/useTranslation";
import "./LanguageSwitcher.css";

/**
 * Shared minimal & modern Language Switcher used across:
 * - Storefront Navbar (desktop & mobile drawer)
 * - Admin Dashboard Navbar
 * - Pharmacist Dashboard Header
 * - Cashier Dashboard Header
 *
 * Preserves existing LanguageContext/useTranslation behavior without altering
 * storage, RTL/LTR handling, or surrounding buttons.
 */
export default function LanguageSwitcher({
  onToggle,
  className = "",
  fullWidth = false,
}) {
  const { language, toggleLanguage } = useTranslation();
  const isArabic = language === "ar";
  const currentCode = isArabic ? "AR" : "EN";
  const switchLabel = isArabic
    ? "Switch language to English"
    : "التبديل إلى اللغة العربية";

  const handleClick = (e) => {
    if (typeof onToggle === "function") {
      onToggle(e);
    } else {
      toggleLanguage();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`lang-switcher-btn ${fullWidth ? "is-full-width" : ""} ${className}`.trim()}
      aria-label={switchLabel}
      title={switchLabel}
      data-lang={language}
    >
      <span className="lang-switcher-icon" aria-hidden="true">
        <LuLanguages size={15} />
      </span>
      <span className="lang-switcher-code" dir="ltr">
        {currentCode}
      </span>
    </button>
  );
}
