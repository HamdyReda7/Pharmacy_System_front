import { useState } from "react";
import { Link } from "react-router-dom";
import useTranslation from "../../hooks/useTranslation";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import "./AuthBrand.css";

/**
 * Centered pharmacy logo & localized name rendered directly inside the top
 * of each Authentication card (above the badge, title, and form inputs).
 * Reuses cached PublicPharmacyContext data with zero extra API calls.
 */
export default function AuthBrand() {
  const { t, language } = useTranslation();
  const { pharmacyName, logoUrl } = usePublicPharmacy();
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);
  const isRTL = language === "ar";

  const showLogoImage = Boolean(logoUrl && failedLogoUrl !== logoUrl);
  if (!showLogoImage && !pharmacyName) {
    return null;
  }

  const brandAriaLabel = pharmacyName || t("navbar.home");

  return (
    <div className="auth-brand" dir={isRTL ? "rtl" : "ltr"}>
      <Link
        to="/"
        className="auth-brand-link"
        aria-label={brandAriaLabel}
        title={pharmacyName || undefined}
      >
        {showLogoImage && (
          <img
            src={logoUrl}
            alt={brandAriaLabel}
            className="auth-brand-logo"
            onError={() => setFailedLogoUrl(logoUrl)}
          />
        )}
        {pharmacyName && (
          <span className="auth-brand-name">{pharmacyName}</span>
        )}
      </Link>
    </div>
  );
}
