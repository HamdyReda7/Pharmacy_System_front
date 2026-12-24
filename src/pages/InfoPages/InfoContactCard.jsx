import { Link } from "react-router-dom";
import { FiPhone, FiShoppingBag } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import useTranslation from "../../hooks/useTranslation";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import {
  normalizeTelHref,
  normalizeWhatsAppHref,
} from "../../utils/publicPharmacyHelpers";

export default function InfoContactCard({ showShopLink = false, showOrdersLink = false }) {
  const { t } = useTranslation();
  const { settings } = usePublicPharmacy();

  const whatsappHref = normalizeWhatsAppHref(settings?.whatsapp || "");
  const landlineHref = normalizeTelHref(settings?.landline || "");

  return (
    <section className="info-contact-card" aria-label={t("infoPages.needHelpTitle")}>
      <div className="info-contact-text">
        <h3>{t("infoPages.needHelpTitle")}</h3>
        <p>{t("infoPages.needHelpDesc")}</p>
      </div>

      <div className="info-contact-actions">
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="info-action-btn is-whatsapp"
          >
            <FaWhatsapp size={18} />
            <span>{t("infoPages.whatsappBtn")}</span>
          </a>
        )}

        {landlineHref && (
          <a href={landlineHref} className="info-action-btn is-secondary">
            <FiPhone size={16} />
            <span>{t("infoPages.callBtn")}</span>
          </a>
        )}

        {showOrdersLink && (
          <Link to="/my-orders" className="info-action-btn is-primary">
            <span>{t("infoPages.myOrdersLink")}</span>
          </Link>
        )}

        {showShopLink && (
          <Link to="/shop" className="info-action-btn is-primary">
            <FiShoppingBag size={16} />
            <span>{t("infoPages.browseShop")}</span>
          </Link>
        )}
      </div>
    </section>
  );
}
