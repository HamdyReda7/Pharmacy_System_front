import { FiEye, FiImage } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatPrescriptionDate,
  getPrescriptionStatusMeta,
} from "./prescriptionHelpers";

export default function PrescriptionCardMobile({
  prescriptions,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="prescriptions-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {prescriptions.map((prescription) => {
        const statusMeta = getPrescriptionStatusMeta(prescription.status, t);

        return (
          <div key={prescription.id} className="prescription-mobile-card">
            <div className="prescription-mobile-header">
              <div className="prescription-mobile-title-row">
                {prescription.prescription_image ? (
                  <img
                    src={prescription.prescription_image}
                    alt={prescription.prescription_number || "Prescription"}
                    className="prescription-thumb-img"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="prescription-thumb-placeholder">
                    <FiImage size={16} />
                  </div>
                )}
                <div>
                  <div className="prescription-number-cell" dir="ltr">
                    {prescription.prescription_number || "—"}
                  </div>
                  <div className="prescription-mobile-customer">
                    {prescription.customer_name || "—"}
                  </div>
                </div>
              </div>
              <span
                className={`prescription-status-badge ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            </div>

            <div className="prescription-mobile-grid">
              <div className="prescription-mobile-field">
                <span className="label">
                  {t("prescriptionsPage.customerPhone")}
                </span>
                <span className="value ltr-inline" dir="ltr">
                  {prescription.customer_phone || "—"}
                </span>
              </div>
              <div className="prescription-mobile-field">
                <span className="label">{t("prescriptionsPage.createdAt")}</span>
                <span className="value">
                  {formatPrescriptionDate(prescription.created_at, isRTL, true)}
                </span>
              </div>
              <div className="prescription-mobile-field prescription-mobile-field-full">
                <span className="label">
                  {t("prescriptionsPage.customerAddress")}
                </span>
                <span className="value">
                  {prescription.customer_address || "—"}
                </span>
              </div>
            </div>

            <div className="prescription-mobile-actions">
              <button
                type="button"
                className="prescription-details-btn full-width"
                onClick={() => onViewDetails(prescription)}
              >
                <FiEye size={15} />
                <span>{t("prescriptionsPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
