import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiFacebook,
  FiInstagram,
  FiPhone,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import useTranslation from "../../hooks/useTranslation";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import {
  normalizeExternalUrl,
  normalizeTelHref,
  normalizeWhatsAppHref,
} from "../../utils/publicPharmacyHelpers";
import "./Footer.css";

function TikTokIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V9.07a8.16 8.16 0 0 0 4.77 1.52V7.14a4.85 4.85 0 0 1-1-.45z" />
    </svg>
  );
}

const QUICK_LINKS = [
  { id: 1, labelKey: "footer.brands", path: "/partners" },
  { id: 2, labelKey: "categories.medicine", path: "/categories/medicine" },
  { id: 3, labelKey: "categories.vitamins", path: "/categories/vitamins" },
  { id: 4, labelKey: "categories.skincare", path: "/categories/skincare" },
];

const SUPPORT_LINKS = [
  { id: 1, labelKey: "footer.faq", path: "/faq" },
  { id: 2, labelKey: "footer.shipping", path: "/shipping" },
  { id: 3, labelKey: "footer.returns", path: "/returns" },
  { id: 4, labelKey: "footer.blog", path: "/blog" },
];

export default function Footer() {
  const { t, language } = useTranslation();
  const { settings, pharmacyName, logoUrl } = usePublicPharmacy();
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);
  const isRTL = language === "ar";

  const showLogoImage = Boolean(logoUrl && failedLogoUrl !== logoUrl);
  const brandAriaLabel = pharmacyName || t("navbar.home");

  const whatsappNumber = settings?.whatsapp || "";
  const whatsappHref = normalizeWhatsAppHref(whatsappNumber);

  const landlineNumber = settings?.landline || "";
  const landlineHref = normalizeTelHref(landlineNumber);

  const socialLinks = [
    {
      id: "facebook",
      icon: FiFacebook,
      url: normalizeExternalUrl(settings?.facebook),
      label: "Facebook",
    },
    {
      id: "instagram",
      icon: FiInstagram,
      url: normalizeExternalUrl(settings?.instagram),
      label: "Instagram",
    },
    {
      id: "tiktok",
      icon: TikTokIcon,
      url: normalizeExternalUrl(settings?.tiktok),
      label: "TikTok",
    },
  ].filter((item) => Boolean(item.url));

  const hasContactItems = Boolean(whatsappHref || landlineHref);
  const currentYear = new Date().getFullYear();
  const copyrightText = pharmacyName
    ? `© ${currentYear} ${pharmacyName}. ${t("footer.allRightsReserved")}`
    : `© ${currentYear} ${t("footer.allRightsReserved")}`;

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      className="footer-section"
      dir={isRTL ? "rtl" : "ltr"}
      aria-label={brandAriaLabel}
    >
      {/* Decorative background glow orbs */}
      <div className="footer-bg-glow glow-1"></div>
      <div className="footer-bg-glow glow-2"></div>

      <div className="footer-container">
        {/* Main Content Grid */}
        <div className="footer-grid">
          {/* Column 1: Brand details, online status & Social links */}
          <div className="footer-column brand-column">
            <div className="footer-status-badge">
              <span className="pulse-dot"></span>
              <span className="status-text">{t("footer.statusOnline")}</span>
            </div>

            {(showLogoImage || pharmacyName) && (
              <Link
                to="/"
                className="footer-logo"
                aria-label={brandAriaLabel}
                title={pharmacyName || undefined}
              >
                {showLogoImage && (
                  <img
                    src={logoUrl}
                    alt={brandAriaLabel}
                    className="footer-logo-img"
                    onError={() => setFailedLogoUrl(logoUrl)}
                  />
                )}
                {pharmacyName && (
                  <span className="logo-brand">{pharmacyName}</span>
                )}
              </Link>
            )}

            <p className="footer-desc">{t("footer.description")}</p>

            {socialLinks.length > 0 && (
              <div className="footer-socials">
                {socialLinks.map((social) => {
                  const IconComponent = social.icon;
                  return (
                    <a
                      key={social.id}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-btn"
                      aria-label={social.label}
                      title={social.label}
                    >
                      <IconComponent size={18} />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Column 2: Quick Links Directory */}
          <div className="footer-column links-column">
            <h3 className="footer-column-title">{t("footer.quickLinks")}</h3>
            <ul className="footer-links-list">
              {QUICK_LINKS.map((link) => (
                <li key={link.id}>
                  <Link to={link.path} className="footer-link">
                    <span className="link-text">{t(link.labelKey)}</span>
                    <FiArrowUpRight className="link-arrow" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Support & Information */}
          <div className="footer-column links-column">
            <h3 className="footer-column-title">{t("footer.support")}</h3>
            <ul className="footer-links-list">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.id}>
                  <Link to={link.path} className="footer-link">
                    <span className="link-text">{t(link.labelKey)}</span>
                    <FiArrowUpRight className="link-arrow" size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Dynamic Contact Card */}
          {hasContactItems && (
            <div className="footer-column contact-column">
              <h3 className="footer-column-title">{t("footer.contact")}</h3>
              <div className="contact-card-widget">
                {whatsappHref && (
                  <div className="contact-widget-item">
                    <div className="contact-widget-icon whatsapp-icon">
                      <FaWhatsapp size={17} />
                    </div>
                    <div className="contact-widget-info">
                      <span className="contact-widget-label">
                        {t("footer.whatsappLabel")}
                      </span>
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contact-widget-link"
                        dir="ltr"
                      >
                        {whatsappNumber}
                      </a>
                    </div>
                  </div>
                )}

                {landlineHref && (
                  <div className="contact-widget-item">
                    <div className="contact-widget-icon">
                      <FiPhone size={16} />
                    </div>
                    <div className="contact-widget-info">
                      <span className="contact-widget-label">
                        {t("footer.landlineLabel")}
                      </span>
                      <a
                        href={landlineHref}
                        className="contact-widget-link"
                        dir="ltr"
                      >
                        {landlineNumber}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Dividing line */}
        <div className="footer-divider-container">
          <div className="divider-gradient-bar"></div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="footer-bottom-bar">
          <p className="copyright-text">{copyrightText}</p>

          <div className="footer-policy-links">
            <Link to="/privacy" className="policy-link">
              {t("footer.privacy")}
            </Link>
            <span className="policy-dot">•</span>
            <Link to="/terms" className="policy-link">
              {t("footer.terms")}
            </Link>
          </div>

          <button
            type="button"
            onClick={handleScrollToTop}
            className="back-to-top-btn"
            aria-label={t("footer.backToTop")}
          >
            <span>{t("footer.backToTop")}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
