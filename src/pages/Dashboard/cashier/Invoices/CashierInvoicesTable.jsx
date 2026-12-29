import { useRef, useState } from "react";
import { FiDollarSign, FiEye, FiMoreVertical, FiPrinter } from "react-icons/fi";
import FloatingDropdown from "../../../../components/FloatingDropdown/FloatingDropdown";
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

function CashierInvoiceRow({
  invoice,
  isRTL,
  t,
  onViewDetails,
  onCollectPayment,
  onPrintInvoice,
  printingInvoiceId,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const currency = t("orders.currency");
  const statusMeta = getInvoiceStatusMeta(invoice.status, t);
  const paymentMeta = getPaymentStatusMeta(invoice.payment_status, t);
  const typeNormalized = String(invoice.invoice_type || "").toLowerCase();
  const typeClass =
    typeNormalized === "delivery"
      ? "delivery"
      : typeNormalized === "offline"
      ? "offline"
      : "neutral";

  const remainingNum = Number(invoice.remaining_amount ?? 0) || 0;
  const collectible = canCollectDeliveryInvoice(invoice);

  return (
    <tr>
      {/* 1. Invoice Number */}
      <td>
        <span className="invoice-number-cell" dir="ltr">
          {invoice.invoice_number || "—"}
        </span>
      </td>

      {/* 2. Invoice Type */}
      <td>
        <span className={`invoice-type-badge ${typeClass}`}>
          {getInvoiceTypeLabel(invoice.invoice_type, t)}
        </span>
      </td>

      {/* 3. Customer Name */}
      <td>
        <span
          className={
            invoice.customer_name ? "invoice-customer-name" : "muted-text"
          }
        >
          {invoice.customer_name || t("offlineInvoicesPage.walkInCustomer")}
        </span>
      </td>

      {/* 4. Customer Phone */}
      <td className="nowrap-cell">
        <span className="ltr-inline" dir="ltr">
          {invoice.customer_phone || "—"}
        </span>
      </td>

      {/* 5. Total Amount (Products only, excluding shipping) */}
      <td className="amount-cell total-amount-cell">
        {formatInvoiceMoney(resolveInvoiceNetSales(invoice), currency)}
      </td>

      {/* 6. Paid Amount */}
      <td className="amount-cell paid-amount-cell">
        {formatInvoiceMoney(invoice.paid_amount, currency)}
      </td>

      {/* 7. Remaining Amount */}
      <td
        className={`amount-cell remaining-amount-cell ${
          remainingNum <= 0 ? "is-zero" : ""
        }`}
      >
        {formatInvoiceMoney(invoice.remaining_amount ?? 0, currency)}
      </td>

      {/* 8. Payment Status */}
      <td>
        <span className={`payment-status-badge ${paymentMeta.badgeClass}`}>
          {paymentMeta.label}
        </span>
      </td>

      {/* 9. Invoice Status */}
      <td>
        <span className={`invoice-status-badge ${statusMeta.badgeClass}`}>
          {statusMeta.label}
        </span>
      </td>

      {/* 10. Issued At */}
      <td className="nowrap-cell">
        {formatInvoiceDate(invoice.issued_at || invoice.created_at, isRTL, true)}
      </td>

      {/* 11. Actions */}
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
            aria-label={t("offlineInvoicesPage.actions")}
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
                onViewDetails(invoice);
              }}
            >
              <FiEye size={15} />
              <span>{t("offlineInvoicesPage.viewDetails")}</span>
            </button>

            {onPrintInvoice && (
              <button
                type="button"
                className="actions-dropdown-item"
                disabled={Boolean(printingInvoiceId)}
                onClick={() => {
                  setShowDropdown(false);
                  onPrintInvoice(invoice);
                }}
              >
                <FiPrinter size={15} />
                <span>{t("cashierInvoicesPage.printInvoice")}</span>
              </button>
            )}

            {collectible && (
              <button
                type="button"
                className="actions-dropdown-item"
                onClick={() => {
                  setShowDropdown(false);
                  onCollectPayment(invoice);
                }}
              >
                <FiDollarSign size={15} />
                <span>{t("cashierInvoicesPage.collectPayment")}</span>
              </button>
            )}
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function CashierInvoicesTable({
  invoices,
  onViewDetails,
  onCollectPayment,
  onPrintInvoice,
  printingInvoiceId,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";

  return (
    <div className="invoices-table-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <table className="admin-invoices-table" dir={isRTL ? "rtl" : "ltr"}>
        <thead>
          <tr>
            <th>{t("offlineInvoicesPage.invoiceNumber")}</th>
            <th>{t("offlineInvoicesPage.invoiceType")}</th>
            <th>{t("offlineInvoicesPage.customerName")}</th>
            <th>{t("offlineInvoicesPage.customerPhone")}</th>
            <th>{t("offlineInvoicesPage.totalAmount")}</th>
            <th>{t("offlineInvoicesPage.paidAmount")}</th>
            <th>{t("cashierInvoicesPage.remainingAmount")}</th>
            <th>{t("offlineInvoicesPage.paymentStatus")}</th>
            <th>{t("offlineInvoicesPage.invoiceStatus")}</th>
            <th>{t("offlineInvoicesPage.issuedAt")}</th>
            <th>{t("offlineInvoicesPage.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <CashierInvoiceRow
              key={invoice.id}
              invoice={invoice}
              isRTL={isRTL}
              t={t}
              onViewDetails={onViewDetails}
              onCollectPayment={onCollectPayment}
              onPrintInvoice={onPrintInvoice}
              printingInvoiceId={printingInvoiceId}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
