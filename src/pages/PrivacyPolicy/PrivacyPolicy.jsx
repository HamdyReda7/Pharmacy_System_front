import { Link } from "react-router-dom";
import {
  FiCheckCircle,
  FiDatabase,
  FiFileText,
  FiInfo,
  FiLock,
  FiMail,
  FiShare2,
  FiShield,
  FiUser,
} from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import InfoContactCard from "../InfoPages/InfoContactCard";
import useTranslation from "../../hooks/useTranslation";
import "../Shop/Shop.css";
import "../InfoPages/InfoPages.css";

const SECTION_ICONS = {
  "collected-data": { icon: FiDatabase, variant: "" },
  usage: { icon: FiFileText, variant: "is-teal" },
  "account-orders": { icon: FiUser, variant: "is-amber" },
  protection: { icon: FiLock, variant: "is-success" },
  sharing: { icon: FiShare2, variant: "" },
  "cookies-storage": { icon: FiShield, variant: "is-teal" },
  "rights-contact": { icon: FiMail, variant: "is-success" },
};

export default function PrivacyPolicy() {
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const rawSections = t("privacyPage.sections");
  const sections = Array.isArray(rawSections) ? rawSections : [];

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiShield size={15} />
              <span>{t("privacyPage.badge")}</span>
            </span>
            <h1 className="shop-hero-title">{t("privacyPage.title")}</h1>
            <p className="shop-hero-description">{t("privacyPage.subtitle")}</p>

            <nav className="shop-hero-breadcrumb" aria-label="Breadcrumb">
              <Link to="/" className="breadcrumb-link">
                {t("infoPages.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active" aria-current="page">
                {t("privacyPage.breadcrumb")}
              </span>
            </nav>
          </div>
        </div>
      </section>

      <main className="info-main-content">
        <div className="info-container info-narrow-container">
          <div className="blog-disclaimer-box" style={{ marginBlockStart: 0, marginBlockEnd: 24 }} role="note">
            <FiInfo size={18} aria-hidden="true" />
            <span>{t("privacyPage.lastUpdatedNote")}</span>
          </div>

          <div className="info-stack">
            {sections.map((section) => {
              const meta = SECTION_ICONS[section.id] || {
                icon: FiShield,
                variant: "",
              };
              const Icon = meta.icon;
              const points = Array.isArray(section.points) ? section.points : [];

              return (
                <section
                  key={section.id}
                  className="info-surface-card info-policy-card"
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span className={`info-icon-box ${meta.variant}`} aria-hidden="true">
                      <Icon size={21} />
                    </span>
                    <h2 className="info-card-title" style={{ margin: 0 }}>
                      {section.title}
                    </h2>
                  </div>

                  {section.description && (
                    <p className="info-card-text">{section.description}</p>
                  )}

                  {points.length > 0 && (
                    <ul className="info-checklist" style={{ marginBlockStart: 4 }}>
                      {points.map((point, idx) => (
                        <li key={idx} className="info-checklist-item">
                          <FiCheckCircle
                            size={17}
                            className="info-checklist-icon is-success"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>

          <InfoContactCard showShopLink />
        </div>
      </main>

      <Footer />
    </div>
  );
}
