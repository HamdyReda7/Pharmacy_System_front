import { Link } from "react-router-dom";
import {
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiMapPin,
  FiPackage,
  FiTruck,
} from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import InfoContactCard from "../InfoPages/InfoContactCard";
import useTranslation from "../../hooks/useTranslation";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import "../Shop/Shop.css";
import "../InfoPages/InfoPages.css";

const SECTION_ICONS = {
  areas: { icon: FiMapPin, variant: "" },
  fees: { icon: FiCreditCard, variant: "is-teal" },
  duration: { icon: FiClock, variant: "is-amber" },
  tracking: { icon: FiPackage, variant: "is-success" },
};

export default function ShippingPolicy() {
  const { t, language } = useTranslation();
  const { shippingFee, loading: pharmacyLoading } = usePublicPharmacy();
  const isRTL = language === "ar";

  const rawSections = t("shippingPage.sections");
  const sections = Array.isArray(rawSections) ? rawSections : [];

  const rawNotes = t("shippingPage.notes");
  const notes = Array.isArray(rawNotes) ? rawNotes : [];

  const hasValidFee =
    !pharmacyLoading &&
    typeof shippingFee === "number" &&
    Number.isFinite(shippingFee) &&
    shippingFee >= 0;

  const formattedFee = hasValidFee
    ? new Intl.NumberFormat(isRTL ? "ar-EG" : "en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(shippingFee)
    : null;

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiTruck size={15} />
              <span>{t("shippingPage.badge")}</span>
            </span>
            <h1 className="shop-hero-title">{t("shippingPage.title")}</h1>
            <p className="shop-hero-description">{t("shippingPage.subtitle")}</p>

            <nav className="shop-hero-breadcrumb" aria-label="Breadcrumb">
              <Link to="/" className="breadcrumb-link">
                {t("infoPages.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active" aria-current="page">
                {t("shippingPage.breadcrumb")}
              </span>
            </nav>
          </div>
        </div>
      </section>

      <main className="info-main-content">
        <div className="info-container">
          {/* Dynamic Shipping Fee from Public Pharmacy Settings (shown only when available from API) */}
          {hasValidFee && (
            <div className="shipping-live-fee-banner" role="status">
              <div className="shipping-live-fee-left">
                <span className="shipping-live-fee-icon" aria-hidden="true">
                  <FiTruck size={22} />
                </span>
                <span className="shipping-live-fee-label">
                  {t("shippingPage.currentFeeLabel")}
                </span>
              </div>
              <span
                className={`shipping-live-fee-value ${
                  shippingFee === 0 ? "is-free" : ""
                }`}
              >
                {shippingFee === 0
                  ? t("shippingPage.freeShipping")
                  : `${formattedFee} ${t("shippingPage.currency")}`}
              </span>
            </div>
          )}

          {/* Core Shipping Info Grid */}
          <div className="info-cards-grid">
            {sections.map((section) => {
              const meta = SECTION_ICONS[section.id] || {
                icon: FiTruck,
                variant: "",
              };
              const Icon = meta.icon;
              return (
                <article
                  key={section.id}
                  className="info-surface-card info-policy-card"
                >
                  <span className={`info-icon-box ${meta.variant}`} aria-hidden="true">
                    <Icon size={22} />
                  </span>
                  <h2 className="info-card-title">{section.title}</h2>
                  <p className="info-card-text">{section.description}</p>
                </article>
              );
            })}
          </div>

          {/* Important Delivery Notes */}
          <section className="info-surface-card">
            <h2 className="info-section-heading">
              {t("shippingPage.notesTitle")}
            </h2>
            <ul className="info-checklist">
              {notes.map((note, idx) => (
                <li key={idx} className="info-checklist-item">
                  <FiCheckCircle
                    size={18}
                    className="info-checklist-icon is-success"
                    aria-hidden="true"
                  />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </section>

          <InfoContactCard showOrdersLink />
        </div>
      </main>

      <Footer />
    </div>
  );
}
