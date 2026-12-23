import { useState } from "react";
import { createPortal } from "react-dom";
import { FiActivity, FiPhone } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import {
  formatInvoiceDate,
  formatInvoiceMoney,
  getInvoiceItemDisplayPrice,
  getInvoiceTypeLabel,
} from "./cashierInvoiceHelpers";
import "./InvoicePrint.css";

const hasValue = (val) =>
  val !== undefined && val !== null && String(val).trim() !== "";

export default function InvoicePrint({ printData, language = "ar" }) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const currency = t("orders.currency");
  const [failedLogoSrc, setFailedLogoSrc] = useState(null);

  if (!printData?.invoice) {
    return null;
  }

  const { invoice, pharmacy = {}, logoReady = false } = printData;
  const pharmacyDisplayName = pharmacy.pharmacyName
    ? String(pharmacy.pharmacyName).trim()
    : "";
  const logoFailed = Boolean(
    pharmacy.logoUrl && failedLogoSrc === pharmacy.logoUrl
  );
  const showLogoImage = Boolean(pharmacy.logoUrl && logoReady && !logoFailed);

  const isDelivery =
    String(invoice.invoice_type || "").toLowerCase() === "delivery";
  const deliveryOrCustomerAddress = isDelivery
    ? invoice.delivery_address || invoice.customer_address
    : invoice.customer_address;
  const items = Array.isArray(invoice.items) ? invoice.items : [];

  const showShippingFee =
    hasValue(invoice.shipping_fee) &&
    (isDelivery || Number(invoice.shipping_fee) > 0);

  const dir = isRTL ? "rtl" : "ltr";

  const portalNode = (
    <div
      id="invoice-print-portal-root"
      className="invoice-print-portal"
      dir={dir}
    >
      <table className="invoice-print-page-frame" dir={dir}>
        <thead aria-hidden="true">
          <tr>
            <td className="invoice-print-page-spacer" />
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="invoice-print-frame-cell">
              <article className="invoice-print-sheet" dir={dir}>
                {/* 1. Top Header: Pharmacy Brand + Sales Invoice Title */}
                <header className="invoice-print-header">
                  <div className="invoice-print-brand">
                    <div className="invoice-print-logo-wrap">
                      {showLogoImage ? (
                        <img
                          src={pharmacy.logoUrl}
                          alt={pharmacyDisplayName || ""}
                          className="invoice-print-logo-img"
                          onError={() =>
                            setFailedLogoSrc(pharmacy.logoUrl || null)
                          }
                        />
                      ) : (
                        <div
                          className="invoice-print-logo-fallback"
                          aria-hidden="true"
                        >
                          <FiActivity size={24} />
                        </div>
                      )}
                    </div>

                    <div className="invoice-print-brand-info">
                      {pharmacyDisplayName && (
                        <h2 className="invoice-print-pharmacy-name">
                          {pharmacyDisplayName}
                        </h2>
                      )}

                      {(pharmacy.landlineNumber || pharmacy.whatsappNumber) && (
                        <div className="invoice-print-contacts">
                          {pharmacy.landlineNumber && (
                            <span className="invoice-print-contact-item">
                              <FiPhone size={12} />
                              <span>{t("cashierInvoicesPage.printPhone")}:</span>
                              <span dir="ltr" className="invoice-print-ltr">
                                {pharmacy.landlineNumber}
                              </span>
                            </span>
                          )}
                          {pharmacy.whatsappNumber && (
                            <span className="invoice-print-contact-item">
                              <span>
                                {t("cashierInvoicesPage.printWhatsApp")}:
                              </span>
                              <span dir="ltr" className="invoice-print-ltr">
                                {pharmacy.whatsappNumber}
                              </span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="invoice-print-title-box">
                    <h1 className="invoice-print-doc-title">
                      {t("cashierInvoicesPage.printDocumentTitle")}
                    </h1>
                    {invoice.invoice_number && (
                      <div className="invoice-print-number-pill" dir="ltr">
                        {invoice.invoice_number}
                      </div>
                    )}
                  </div>
                </header>

                {/* 2. Invoice & Customer Details */}
                <section className="invoice-print-meta-section">
                  <h3 className="invoice-print-section-heading">
                    {t("cashierInvoicesPage.printInvoiceMetaSection")}
                  </h3>

                  <div className="invoice-print-meta-grid">
                    {invoice.invoice_number && (
                      <div className="invoice-print-meta-item">
                        <span className="label">
                          {t("offlineInvoicesPage.invoiceNumber")}
                        </span>
                        <span className="value invoice-print-ltr" dir="ltr">
                          {invoice.invoice_number}
                        </span>
                      </div>
                    )}

                    {invoice.issued_at && (
                      <div className="invoice-print-meta-item">
                        <span className="label">
                          {t("offlineInvoicesPage.issuedAt")}
                        </span>
                        <span className="value">
                          {formatInvoiceDate(invoice.issued_at, isRTL, true)}
                        </span>
                      </div>
                    )}

                    {invoice.invoice_type && (
                      <div className="invoice-print-meta-item">
                        <span className="label">
                          {t("offlineInvoicesPage.invoiceType")}
                        </span>
                        <span className="value">
                          {getInvoiceTypeLabel(invoice.invoice_type, t)}
                        </span>
                      </div>
                    )}

                    <div className="invoice-print-meta-item">
                      <span className="label">
                        {t("offlineInvoicesPage.customerName")}
                      </span>
                      <span className="value">
                        {invoice.customer_name ||
                          t("offlineInvoicesPage.walkInCustomer")}
                      </span>
                    </div>

                    {invoice.customer_phone && (
                      <div className="invoice-print-meta-item">
                        <span className="label">
                          {t("offlineInvoicesPage.customerPhone")}
                        </span>
                        <span className="value invoice-print-ltr" dir="ltr">
                          {invoice.customer_phone}
                        </span>
                      </div>
                    )}

                    {invoice.cashier_name && (
                      <div className="invoice-print-meta-item">
                        <span className="label">
                          {t("offlineInvoicesPage.cashier")}
                        </span>
                        <span className="value">{invoice.cashier_name}</span>
                      </div>
                    )}

                    {deliveryOrCustomerAddress && (
                      <div className="invoice-print-meta-item invoice-print-meta-full">
                        <span className="label">
                          {isDelivery
                            ? t("offlineInvoicesPage.deliveryAddress")
                            : t("offlineInvoicesPage.customerAddress")}
                        </span>
                        <span className="value">{deliveryOrCustomerAddress}</span>
                      </div>
                    )}
                  </div>
                </section>

                {/* 3. Items Table */}
                <section className="invoice-print-table-section">
                  <table className="invoice-print-table" dir={dir}>
                    <thead>
                      <tr>
                        <th className="col-idx">
                          {t("cashierInvoicesPage.printItemIndex")}
                        </th>
                        <th className="col-name">
                          {t("offlineInvoicesPage.productName")}
                        </th>
                        <th className="col-qty">
                          {t("offlineInvoicesPage.quantity")}
                        </th>
                        <th className="col-price">
                          {t("cashierInvoicesPage.priceLabel")}
                        </th>
                        <th className="col-total">
                          {t("offlineInvoicesPage.lineTotal")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="invoice-print-empty-row">
                            {t("offlineInvoicesPage.noItems")}
                          </td>
                        </tr>
                      ) : (
                        items.map((item, idx) => {
                          const productName =
                            item.product_name ||
                            (isRTL
                              ? item.product?.name_ar || item.product?.name_en
                              : item.product?.name_en ||
                                item.product?.name_ar) ||
                            "—";

                          return (
                            <tr key={item.id ?? idx}>
                              <td className="col-idx">{idx + 1}</td>
                              <td className="col-name">{productName}</td>
                              <td className="col-qty">{item.quantity ?? 0}</td>
                              <td className="col-price">
                                {formatInvoiceMoney(
                                  getInvoiceItemDisplayPrice(item),
                                  currency
                                )}
                              </td>
                              <td className="col-total">
                                {formatInvoiceMoney(item.line_total, currency)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </section>

                {/* 4. Financial Summary */}
                <section className="invoice-print-summary">
                  <div className="invoice-print-summary-box">
                    <h3 className="invoice-print-section-heading">
                      {t("cashierInvoicesPage.printFinancialSection")}
                    </h3>

                    <div className="invoice-print-summary-rows">
                      {hasValue(invoice.subtotal) && (
                        <div className="invoice-print-summary-row">
                          <span className="label">
                            {t("offlineInvoicesPage.subtotal")}
                          </span>
                          <span className="value">
                            {formatInvoiceMoney(invoice.subtotal, currency)}
                          </span>
                        </div>
                      )}

                      {hasValue(invoice.discount_amount) && (
                        <div className="invoice-print-summary-row">
                          <span className="label">
                            {t("offlineInvoicesPage.discount")}
                          </span>
                          <span className="value">
                            {formatInvoiceMoney(
                              invoice.discount_amount,
                              currency
                            )}
                          </span>
                        </div>
                      )}

                      {showShippingFee && (
                        <div className="invoice-print-summary-row">
                          <span className="label">
                            {t("offlineInvoicesPage.shippingFee")}
                          </span>
                          <span className="value">
                            {formatInvoiceMoney(invoice.shipping_fee, currency)}
                          </span>
                        </div>
                      )}

                      {hasValue(invoice.tax_amount) && (
                        <div className="invoice-print-summary-row">
                          <span className="label">
                            {t("offlineInvoicesPage.taxAmount")}
                          </span>
                          <span className="value">
                            {formatInvoiceMoney(invoice.tax_amount, currency)}
                          </span>
                        </div>
                      )}

                      {hasValue(invoice.total_amount) && (
                        <div className="invoice-print-summary-row is-grand-total">
                          <span className="label">
                            {t("offlineInvoicesPage.totalAmount")}
                          </span>
                          <span className="value">
                            {formatInvoiceMoney(invoice.total_amount, currency)}
                          </span>
                        </div>
                      )}

                      {hasValue(invoice.paid_amount) && (
                        <div className="invoice-print-summary-row">
                          <span className="label">
                            {t("offlineInvoicesPage.paidAmount")}
                          </span>
                          <span className="value">
                            {formatInvoiceMoney(invoice.paid_amount, currency)}
                          </span>
                        </div>
                      )}

                      {hasValue(invoice.remaining_amount) && (
                        <div className="invoice-print-summary-row">
                          <span className="label">
                            {t("cashierInvoicesPage.remainingAmount")}
                          </span>
                          <span className="value">
                            {formatInvoiceMoney(
                              invoice.remaining_amount,
                              currency
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* 5. Footer: Notes + Thank You + Pharmacy Name */}
                <footer className="invoice-print-footer">
                  {invoice.notes && (
                    <div className="invoice-print-notes">
                      <strong>{t("offlineInvoicesPage.notes")}: </strong>
                      <span>{invoice.notes}</span>
                    </div>
                  )}

                  <p className="invoice-print-thank-you">
                    {t("cashierInvoicesPage.printThankYou")}
                  </p>
                  {pharmacyDisplayName && (
                    <p className="invoice-print-footer-brand">
                      {pharmacyDisplayName}
                    </p>
                  )}
                </footer>
              </article>
            </td>
          </tr>
        </tbody>
        <tfoot aria-hidden="true">
          <tr>
            <td className="invoice-print-page-spacer" />
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return createPortal(portalNode, document.body);
}
