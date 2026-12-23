import { FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { formatInvoiceDate } from "../OfflineInvoices/invoiceHelpers";

export default function DirectCustomerCardMobile({
  customers,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="mobile-view-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      {customers.map((customer) => (
        <div key={customer.id} className="user-mobile-card">
          <div className="mobile-card-header">
            <div>
              <div className="direct-customer-name">
                {customer.name || "—"}
              </div>
              <div className="ltr-inline" dir="ltr">
                {customer.phone || "—"}
              </div>
            </div>
            <span className="invoices-count-badge">
              {customer.invoices_count ?? 0}
            </span>
          </div>

          <div className="mobile-card-body">
            <div className="mobile-card-row">
              <span className="mobile-card-label">
                {t("customersPage.address")}
              </span>
              <span className="mobile-card-value">
                {customer.address || "—"}
              </span>
            </div>
            <div className="mobile-card-row">
              <span className="mobile-card-label">
                {t("customersPage.createdAt")}
              </span>
              <span className="mobile-card-value">
                {formatInvoiceDate(customer.created_at, isRTL, true)}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="direct-details-mobile-btn"
            onClick={() => onViewDetails(customer)}
          >
            <FiEye size={15} />
            <span>{t("customersPage.viewDetails")}</span>
          </button>
        </div>
      ))}
    </div>
  );
}
