import { FiEye } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatInvoiceDate,
  formatInvoiceMoney,
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
} from "./invoiceHelpers";
import { resolveInvoiceNetSales } from "../Dashboard/dashboardProfitHelpers";

export default function OfflineInvoiceCardMobile({
  invoices,
  onViewDetails,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const currency = t("orders.currency");

  return (
    <div className="invoices-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {invoices.map((invoice) => {
        const statusMeta = getInvoiceStatusMeta(invoice.status, t);
        const typeNormalized = String(invoice.invoice_type || "").toLowerCase();
        const typeClass =
          typeNormalized === "delivery"
            ? "delivery"
            : typeNormalized === "offline"
            ? "offline"
            : "neutral";

        return (
          <div key={invoice.id} className="invoice-mobile-card">
            <div className="invoice-mobile-header">
              <div>
                <div className="invoice-number-cell" dir="ltr">
                  {invoice.invoice_number || "—"}
                </div>
                <div className="invoice-mobile-customer">
                  {invoice.customer_name ||
                    t("offlineInvoicesPage.walkInCustomer")}
                </div>
              </div>

              <div className="invoice-mobile-badges">
                <span className={`invoice-type-badge ${typeClass}`}>
                  {getInvoiceTypeLabel(invoice.invoice_type, t)}
                </span>
                <span className={`invoice-status-badge ${statusMeta.badgeClass}`}>
                  {statusMeta.label}
                </span>
              </div>
            </div>

            <div className="invoice-mobile-grid">
              <div className="invoice-mobile-field">
                <span className="label">
                  {t("offlineInvoicesPage.customerPhone")}
                </span>
                <span className="value ltr-inline" dir="ltr">
                  {invoice.customer_phone || "—"}
                </span>
              </div>
              <div className="invoice-mobile-field">
                <span className="label">{t("offlineInvoicesPage.cashier")}</span>
                <span className="value">{invoice.cashier?.name || "—"}</span>
              </div>
              <div className="invoice-mobile-field">
                <span className="label">
                  {t("offlineInvoicesPage.totalAmount")}
                </span>
                <span className="value total-amount-cell">
                  {formatInvoiceMoney(resolveInvoiceNetSales(invoice), currency)}
                </span>
              </div>
              <div className="invoice-mobile-field">
                <span className="label">
                  {t("offlineInvoicesPage.paidAmount")}
                </span>
                <span className="value paid-amount-cell">
                  {formatInvoiceMoney(invoice.paid_amount, currency)}
                </span>
              </div>
              <div className="invoice-mobile-field">
                <span className="label">{t("offlineInvoicesPage.issuedAt")}</span>
                <span className="value">
                  {formatInvoiceDate(
                    invoice.issued_at || invoice.created_at,
                    isRTL,
                    true
                  )}
                </span>
              </div>
            </div>

            <div className="invoice-mobile-actions">
              <button
                type="button"
                className="invoice-details-btn full-width"
                onClick={() => onViewDetails(invoice)}
              >
                <FiEye size={15} />
                <span>{t("offlineInvoicesPage.viewDetails")}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
