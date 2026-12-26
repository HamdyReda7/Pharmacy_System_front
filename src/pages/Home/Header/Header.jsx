import { useEffect, useRef, useState } from "react";
import useTranslation from "../../../hooks/useTranslation";
import {
  FiUpload,
  FiSun,
  FiActivity,
  FiDroplet,
  FiHeart,
  FiTruck,
  FiCheckCircle,
  FiShield
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import headerImg from "../../../assets/images/header.jpg";
import { usePublicPharmacy } from "../../../context/PublicPharmacyContext";
import { normalizeWhatsAppHref } from "../../../utils/publicPharmacyHelpers";
import PrescriptionModal from "../../../components/PrescriptionModal/PrescriptionModal";
import "../../Shop/Shop.css";
import "./Header.css";
import { Link } from "react-router-dom";

export default function Header() {
  const { t, language } = useTranslation();
  const { settings } = usePublicPharmacy();
  const isRTL = language === "ar";
  const whatsappHref = normalizeWhatsAppHref(settings?.whatsapp || "");
  const [isPrescriptionOpen, setIsPrescriptionOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleOpenPrescription = () => {
    setIsPrescriptionOpen(true);
  };

  const handlePrescriptionSuccess = (message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  return (
    <section className="hero-section" dir={isRTL ? "rtl" : "ltr"} aria-label="Welcome Hero Banner">
      <div className="hero-bento-grid">

        {/* Card 1: Brand Introduction (Spans 2 columns) */}
        <article className="bento-card bento-brand">
          <div className="bento-badge" role="status">
            <FiShield size={15} className="bento-badge-icon" aria-hidden="true" />
            <span>{t("hero.badge")}</span>
          </div>

          <h1 className="hero-heading">
            {t("hero.titleNormal")}{" "}
            <span className="hero-title-accent">{t("hero.titleAccent")}</span>
          </h1>

          <p className="hero-description">
            {t("hero.description")}
          </p>

          <Link to="/shop" className="hero-btn-primary" >
            {t("hero.btnShop")}
          </Link>
        </article>

        {/* Card 2: Interactive Uploader (Spans 1 column, 2 rows vertically) */}
        <article
          className="bento-card bento-upload"
          role="button"
          tabIndex={0}
          onClick={handleOpenPrescription}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleOpenPrescription();
            }
          }}
          aria-label={t("hero.prescriptionTitle")}
        >
          <div className="upload-icon-wrapper">
            <FiUpload className="upload-icon" size={28} />
          </div>

          <h2 className="bento-card-title">{t("hero.prescriptionTitle")}</h2>
          <p className="bento-card-desc">{t("hero.prescriptionDesc")}</p>

          <div className="bento-upload-dropzone">
            <span className="upload-pill">{t("hero.btnPrescription")}</span>
          </div>
        </article>

        {/* Card 3: 3D Illustration Showcase (Spans 1 column) */}
        <article className="bento-card bento-image-card">
          <img
            src={headerImg}
            alt="3D Pharmacy Character and Medical Cabinet Illustration"
            className="bento-hero-image"
            loading="eager"
          />
          <div className="image-overlay-pill">
            <FiActivity size={14} className="pulse-icon" />
            <span>Premium Care</span>
          </div>
        </article>

        {/* Card 4: Quick Category Links (Spans 1 column) */}
        <article className="bento-card bento-categories">
          <h2 className="bento-card-title">{t("hero.categoriesTitle")}</h2>

          <div className="category-quick-links">
            <div className="cat-pill">
              <FiSun size={16} />
              <span>{t("hero.categoryVitamins")}</span>
            </div>
            <div className="cat-pill">
              <FiActivity size={16} />
              <span>{t("hero.categoryMeds")}</span>
            </div>
            <div className="cat-pill">
              <FiDroplet size={16} />
              <span>{t("hero.categorySkincare")}</span>
            </div>
            <div className="cat-pill">
              <FiHeart size={16} />
              <span>{t("hero.categoryBaby")}</span>
            </div>
          </div>
        </article>

        {/* Card 5: Express Delivery Stat (Spans 1 column) */}
        <article className="bento-card bento-delivery">
          <div className="delivery-icon-wrapper">
            <FiTruck size={24} />
          </div>

          <h2 className="bento-card-title">{t("hero.deliveryTitle")}</h2>
          <p className="bento-card-desc">{t("hero.deliveryDesc")}</p>
        </article>

        {/* Card 6: 24/7 Availability & WhatsApp Contact (Spans 2 columns) */}
        <article className="bento-card bento-support">
          <div className="bento-support-content">
            <h2 className="bento-card-title">{t("hero.supportTitle")}</h2>
            <p className="bento-card-desc">{t("hero.supportDesc")}</p>
          </div>

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="bento-consult-btn bento-whatsapp-btn"
              aria-label={t("hero.supportWhatsappBtn")}
            >
              <FaWhatsapp size={19} aria-hidden="true" />
              <span>{t("hero.supportWhatsappBtn")}</span>
            </a>
          )}
        </article>

      </div>

      <PrescriptionModal
        isOpen={isPrescriptionOpen}
        onClose={() => setIsPrescriptionOpen(false)}
        onSuccess={handlePrescriptionSuccess}
      />

      {toastMessage && (
        <div className="toast-notification success animate-toast-slide" role="status">
          <div className="toast-content">
            <FiCheckCircle className="toast-icon" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </section>
  );
}
