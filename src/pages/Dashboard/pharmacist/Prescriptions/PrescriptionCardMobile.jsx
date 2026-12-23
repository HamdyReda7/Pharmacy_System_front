import { useState } from "react";
import { FiEdit, FiEye, FiImage } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatPrescriptionDate,
  getPharmacistPrescriptionStatusMeta,
} from "./pharmacistPrescriptionHelpers";

function PrescriptionMobileCardItem({
  prescription,
  isRTL,
  t,
  onViewDetails,
  onReviewStatus,
}) {
  const [failedImgUrl, setFailedImgUrl] = useState(null);
  const imgError = Boolean(
    prescription.prescription_image &&
      failedImgUrl === prescription.prescription_image
  );
  const statusMeta = getPharmacistPrescriptionStatusMeta(prescription.status, t);

  return (
    <div className="prescription-mobile-card">
      <div className="prescription-mobile-header">
        <div className="prescription-mobile-title-row">
          {prescription.prescription_image && !imgError ? (
            <img
              src={prescription.prescription_image}
              alt={prescription.prescription_number || "Prescription"}
              className="prescription-thumb-img"
              onError={() => setFailedImgUrl(prescription.prescription_image)}
            />
          ) : (
            <div className="prescription-thumb-placeholder">
              <FiImage size={16} />
            </div>
          )}
          <div>
            <div className="prescription-number-cell" dir="ltr">
              {prescription.prescription_number || `#${prescription.id}`}
            </div>
            <div className="prescription-mobile-customer">
              {prescription.customer_name || "—"}
            </div>
          </div>
        </div>
        <span className={`prescription-status-badge ${statusMeta.badgeClass}`}>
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

      <div className="prescription-mobile-actions-row">
        <button
          type="button"
          className="prescription-mobile-action-btn"
          onClick={() => onViewDetails(prescription)}
        >
          <FiEye size={14} />
          <span>{t("prescriptionsPage.viewDetails")}</span>
        </button>

        <button
          type="button"
          className="prescription-mobile-action-btn"
          onClick={() => onReviewStatus(prescription)}
        >
          <FiEdit size={14} />
          <span>{t("prescriptionsPage.reviewPrescription")}</span>
        </button>
      </div>
    </div>
  );
}

export default function PrescriptionCardMobile({
  prescriptions,
  onViewDetails,
  onReviewStatus,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="prescriptions-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {prescriptions.map((prescription) => (
        <PrescriptionMobileCardItem
          key={prescription.id}
          prescription={prescription}
          isRTL={isRTL}
          t={t}
          onViewDetails={onViewDetails}
          onReviewStatus={onReviewStatus}
        />
      ))}
    </div>
  );
}
