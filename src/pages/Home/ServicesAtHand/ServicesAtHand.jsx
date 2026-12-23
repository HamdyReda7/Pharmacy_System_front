import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiShoppingBag,
  FiUploadCloud,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import useTranslation from "../../../hooks/useTranslation";
import { usePublicPharmacy } from "../../../context/PublicPharmacyContext";
import { normalizeWhatsAppHref } from "../../../utils/publicPharmacyHelpers";
import PrescriptionModal from "../../../components/PrescriptionModal/PrescriptionModal";
import "../../Shop/Shop.css";
import "./ServicesAtHand.css";

export default function ServicesAtHand() {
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

  const handlePrescriptionSuccess = (message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  const ArrowIcon = isRTL ? FiArrowLeft : FiArrowRight;

  return (
    <section
      className="sah-section"
      dir={isRTL ? "rtl" : "ltr"}
      aria-labelledby="services-at-hand-title"
    >
      <div className="sah-container">
        <div className="sah-panel">
          <div className="sah-header">
            <span className="sah-badge">{t("servicesAtHand.badge")}</span>
            <h2 id="services-at-hand-title" className="sah-title">
              {t("servicesAtHand.title")}
            </h2>
            <p className="sah-subtitle">{t("servicesAtHand.subtitle")}</p>
          </div>

          <div className={`sah-grid ${whatsappHref ? "" : "sah-grid--two"}`}>
            {/* Service 1: Browse Products */}
            <article className="sah-card">
              <div className="sah-card-top">
                <div className="sah-icon-circle sah-icon-purple">
                  <FiShoppingBag size={24} />
                </div>
                <span className="sah-step-num" dir="ltr">01</span>
              </div>
              <h3 className="sah-card-title">
                {t("servicesAtHand.items.browse.title")}
              </h3>
              <p className="sah-card-desc">
                {t("servicesAtHand.items.browse.desc")}
              </p>
              <Link to="/shop" className="sah-action-btn sah-action-primary">
                <span>{t("servicesAtHand.items.browse.action")}</span>
                <ArrowIcon size={17} aria-hidden="true" />
              </Link>
            </article>

            {/* Service 2: Submit Prescription */}
            <article className="sah-card">
              <div className="sah-card-top">
                <div className="sah-icon-circle sah-icon-dark">
                  <FiUploadCloud size={24} />
                </div>
                <span className="sah-step-num" dir="ltr">02</span>
              </div>
              <h3 className="sah-card-title">
                {t("servicesAtHand.items.prescription.title")}
              </h3>
              <p className="sah-card-desc">
                {t("servicesAtHand.items.prescription.desc")}
              </p>
              <button
                type="button"
                className="sah-action-btn sah-action-outline"
                onClick={() => setIsPrescriptionOpen(true)}
              >
                <FiUploadCloud size={17} aria-hidden="true" />
                <span>{t("servicesAtHand.items.prescription.action")}</span>
              </button>
            </article>

            {/* Service 3: WhatsApp Contact (shown when pharmacy WhatsApp number is configured) */}
            {whatsappHref && (
              <article className="sah-card">
                <div className="sah-card-top">
                  <div className="sah-icon-circle sah-icon-whatsapp">
                    <FaWhatsapp size={26} />
                  </div>
                  <span className="sah-step-num" dir="ltr">03</span>
                </div>
                <h3 className="sah-card-title">
                  {t("servicesAtHand.items.whatsapp.title")}
                </h3>
                <p className="sah-card-desc">
                  {t("servicesAtHand.items.whatsapp.desc")}
                </p>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sah-action-btn sah-action-whatsapp"
                >
                  <FaWhatsapp size={18} aria-hidden="true" />
                  <span>{t("servicesAtHand.items.whatsapp.action")}</span>
                </a>
              </article>
            )}
          </div>
        </div>
      </div>

      <PrescriptionModal
        isOpen={isPrescriptionOpen}
        onClose={() => setIsPrescriptionOpen(false)}
        onSuccess={handlePrescriptionSuccess}
      />

      {toastMessage && (
        <div
          className="toast-notification success animate-toast-slide"
          role="status"
        >
          <div className="toast-content">
            <FiCheckCircle className="toast-icon" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </section>
  );
}
