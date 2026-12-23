import { FiPhone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import useTranslation from "../../hooks/useTranslation";
import { usePublicPharmacy } from "../../context/PublicPharmacyContext";
import {
  normalizeTelHref,
  normalizeWhatsAppHref,
} from "../../utils/publicPharmacyHelpers";
import "./FloatingContactButtons.css";

export default function FloatingContactButtons() {
  const { t, language } = useTranslation();
  const { settings } = usePublicPharmacy();
  const isRTL = language === "ar";

  const landlineNumber = settings?.landline || "";
  const telHref = normalizeTelHref(landlineNumber);

  const whatsappNumber = settings?.whatsapp || "";
  const whatsappHref = normalizeWhatsAppHref(whatsappNumber);

  if (!telHref && !whatsappHref) {
    return null;
  }

  const callLabel = t("floatingContact.callPharmacy");
  const whatsappLabel = t("floatingContact.whatsappChat");

  return (
    <div
      className="floating-contact-actions"
      dir={isRTL ? "rtl" : "ltr"}
      aria-label={t("footer.contact")}
    >
      {telHref && (
        <a
          href={telHref}
          className="floating-contact-btn floating-contact-btn--call"
          aria-label={callLabel}
          title={callLabel}
        >
          <FiPhone className="floating-contact-icon" aria-hidden="true" />
          <span className="floating-contact-tooltip" role="tooltip">
            {callLabel}
          </span>
        </a>
      )}

      {whatsappHref && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="floating-contact-btn floating-contact-btn--whatsapp"
          aria-label={whatsappLabel}
          title={whatsappLabel}
        >
          <FaWhatsapp className="floating-contact-icon" aria-hidden="true" />
          <span className="floating-contact-tooltip" role="tooltip">
            {whatsappLabel}
          </span>
        </a>
      )}
    </div>
  );
}
