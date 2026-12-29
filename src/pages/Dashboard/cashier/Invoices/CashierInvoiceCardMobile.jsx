import { FiDollarSign, FiEye, FiPrinter } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  canCollectDeliveryInvoice,
  formatInvoiceDate,
  formatInvoiceMoney,
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
  getPaymentStatusMeta,
} from "./cashierInvoiceHelpers";
import { resolveInvoiceNetSales } from "../../admin/Dashboard/dashboardProfitHelpers";

export default function CashierInvoiceCardMobile({
  invoices,
  onViewDetails,
  onCollectPayment,
  onPrintInvoice,
  printingInvoiceId,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const currency = t("orders.currency");

  return (
    <div className="invoices-mobile-list" dir={isRTL ? "rtl" : "ltr"}>
      {invoices.map((invoice) => {
        const statusMeta = getInvoiceStatusMeta(invoice.status, t);
        const paymentMeta = getPaymentStatusMeta(invoice.payment_status, t);
        const typeNormalized = String(invoice.invoice_type || "").toLowerCase();
        const typeClass =
          typeNormalized === "delivery"
            ? "delivery"
            : typeNormalized === "offline"
            ? "offline"
            : "neutral";
        const collectible = canCollectDeliveryInvoice(invoice);
        const remainingNum = Number(invoice.remaining_amount ?? 0) || 0;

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
                <span
                  className={`payment-status-badge ${paymentMeta.badgeClass}`}
                >
                  {paymentMeta.label}
                </span>
                <span
                  className={`invoice-status-badge ${statusMeta.badgeClass}`}
                >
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
                <span className="label">
                  {t("cashierInvoicesPage.remainingAmount")}
                </span>
                <span
                  className={`value remaining-amount-cell ${
                    remainingNum <= 0 ? "is-zero" : ""
                  }`}
                >
                  {formatInvoiceMoney(invoice.remaining_amount ?? 0, currency)}
                </span>
              </div>
              <div className="invoice-mobile-field">
                <span className="label">
                  {t("offlineInvoicesPage.issuedAt")}
                </span>
                <span className="value">
                  {formatInvoiceDate(
                    invoice.issued_at || invoice.created_at,
                    isRTL,
                    true
                  )}
                </span>
              </div>
            </div>

            <div
              className={`invoice-mobile-actions ${
                collectible || onPrintInvoice ? "cashier-mobile-actions-split" : ""
              }`}
            >
              <button
                type="button"
                className="invoice-details-btn full-width"
                onClick={() => onViewDetails(invoice)}
              >
                <FiEye size={15} />
                <span>{t("offlineInvoicesPage.viewDetails")}</span>
              </button>

              {onPrintInvoice && (
                <button
                  type="button"
                  className="cashier-print-action-btn"
                  disabled={Boolean(printingInvoiceId)}
                  onClick={() => onPrintInvoice(invoice)}
                >
                  <FiPrinter size={15} />
                  <span>{t("cashierInvoicesPage.printInvoice")}</span>
                </button>
              )}

              {collectible && (
                <button
                  type="button"
                  className="cashier-collect-btn"
                  onClick={() => onCollectPayment(invoice)}
                >
                  <FiDollarSign size={15} />
                  <span>{t("cashierInvoicesPage.collectPayment")}</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
