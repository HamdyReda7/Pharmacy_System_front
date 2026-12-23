import { useRef, useState } from "react";
import { FiEdit, FiEye, FiImage, FiMoreVertical } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatPrescriptionDate,
  getPharmacistPrescriptionStatusMeta,
} from "./pharmacistPrescriptionHelpers";

function PrescriptionRow({
  prescription,
  isRTL,
  t,
  onViewDetails,
  onReviewStatus,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [failedImgUrl, setFailedImgUrl] = useState(null);
  const triggerRef = useRef(null);

  const imgError = Boolean(
    prescription.prescription_image &&
      failedImgUrl === prescription.prescription_image
  );
  const statusMeta = getPharmacistPrescriptionStatusMeta(prescription.status, t);

  return (
    <tr>
      {/* 1. Prescription Number */}
      <td>
        <span className="prescription-number-cell" dir="ltr">
          {prescription.prescription_number || `#${prescription.id}`}
        </span>
      </td>

      {/* 2. Prescription Image Thumbnail */}
      <td>
        {prescription.prescription_image && !imgError ? (
          <button
            type="button"
            className="prescription-thumb-btn"
            onClick={() => onViewDetails(prescription)}
            title={t("prescriptionsPage.viewDetails")}
            aria-label={t("prescriptionsPage.viewDetails")}
          >
            <img
              src={prescription.prescription_image}
              alt={prescription.prescription_number || "Prescription"}
              className="prescription-thumb-img"
              onError={() => setFailedImgUrl(prescription.prescription_image)}
            />
          </button>
        ) : (
          <div className="prescription-thumb-placeholder">
            <FiImage size={16} />
          </div>
        )}
      </td>

      {/* 3. Customer Name */}
      <td>
        <span className="prescription-customer-name">
          {prescription.customer_name || "—"}
        </span>
      </td>

      {/* 4. Customer Phone */}
      <td className="nowrap-cell">
        <span className="ltr-inline" dir="ltr">
          {prescription.customer_phone || "—"}
        </span>
      </td>

      {/* 5. Customer Address */}
      <td className="prescription-address-cell">
        {prescription.customer_address || "—"}
      </td>

      {/* 6. Status */}
      <td>
        <span className={`prescription-status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 7. Created At */}
      <td className="nowrap-cell">
        {formatPrescriptionDate(prescription.created_at, isRTL, true)}
      </td>

      {/* 8. Actions (FloatingDropdown) */}
      <td>
        <div className="actions-menu-container">
          <button
            ref={triggerRef}
            type="button"
            className="actions-trigger-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown((prev) => !prev);
            }}
            aria-label={t("prescriptionsPage.actions")}
            aria-expanded={showDropdown}
            aria-haspopup="menu"
          >
            <FiMoreVertical size={17} />
          </button>

          <FloatingDropdown
            triggerRef={triggerRef}
            isOpen={showDropdown}
            onClose={() => setShowDropdown(false)}
            dir={isRTL ? "rtl" : "ltr"}
          >
            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onViewDetails(prescription);
              }}
            >
              <FiEye size={15} />
              <span>{t("prescriptionsPage.viewDetails")}</span>
            </button>

            <button
              type="button"
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onReviewStatus(prescription);
              }}
            >
              <FiEdit size={15} />
              <span>{t("prescriptionsPage.reviewPrescription")}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function PrescriptionsTable({
  prescriptions,
  onViewDetails,
  onReviewStatus,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="prescriptions-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table
        className="admin-prescriptions-table"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <thead>
          <tr>
            <th>{t("prescriptionsPage.prescriptionNumber")}</th>
            <th>{t("prescriptionsPage.prescriptionImage")}</th>
            <th>{t("prescriptionsPage.customerName")}</th>
            <th>{t("prescriptionsPage.customerPhone")}</th>
            <th>{t("prescriptionsPage.customerAddress")}</th>
            <th>{t("prescriptionsPage.status")}</th>
            <th>{t("prescriptionsPage.createdAt")}</th>
            <th>{t("prescriptionsPage.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {prescriptions.map((prescription) => (
            <PrescriptionRow
              key={prescription.id}
              prescription={prescription}
              isRTL={isRTL}
              t={t}
              onViewDetails={onViewDetails}
              onReviewStatus={onReviewStatus}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
