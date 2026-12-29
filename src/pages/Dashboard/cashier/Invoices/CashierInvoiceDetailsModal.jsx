import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCreditCard,
  FiDollarSign,
  FiFileText,
  FiLayers,
  FiPackage,
  FiTruck,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import { getDeliveryOrderStatusMeta } from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import {
  canCollectDeliveryInvoice,
  formatInvoiceDate,
  formatInvoiceMoney,
  getDiscountTypeLabel,
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
  getPaymentStatusMeta,
} from "./cashierInvoiceHelpers";
import { resolveInvoiceNetSales } from "../../admin/Dashboard/dashboardProfitHelpers";

export default function CashierInvoiceDetailsModal({
  invoice,
  isOpen,
  onClose,
  onCollectPayment,
  refreshKey = 0,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const languageRef = useRef(language);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const invoiceId = invoice?.id ?? null;

  const loadInvoiceDetails = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    if (!invoiceId || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await cashierInvoiceService.getInvoiceById(
        invoiceId,
        token,
        languageRef.current
      );
      if (seq !== requestSeqRef.current) return;

      if (response && response.success !== false) {
        const data = response.data?.data || response.data || response;
        setDetails(data);
      } else {
        throw new Error(
          resolveLocalizedMessage(
            response?.message,
            languageRef.current === "ar"
              ? "فشل تحميل تفاصيل الفاتورة."
              : "Failed to load invoice details.",
            languageRef.current
          )
        );
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      console.error("Error loading cashier invoice details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          languageRef.current === "ar"
            ? "فشل تحميل تفاصيل الفاتورة."
            : "Failed to load invoice details.",
          languageRef.current
        )
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [invoiceId, token]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const p = Promise.resolve().then(() => {
      loadInvoiceDetails();
    });
    return () => {
      void p;
    };
  }, [isOpen, refreshKey, loadInvoiceDetails]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".invoice-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current = details || invoice || {};
  const currency = t("orders.currency");
  const statusMeta = getInvoiceStatusMeta(current.status, t);
  const paymentMeta = getPaymentStatusMeta(current.payment_status, t);
  const items = Array.isArray(current.items) ? current.items : [];
  const hasShippingFee =
    current.shipping_fee !== undefined && current.shipping_fee !== null;
  const isDelivery =
    String(current.invoice_type || "").toLowerCase() === "delivery";

  const deliveryOrder = current.delivery_order || null;
  const deliveryAddress =
    current.delivery_address ||
    deliveryOrder?.delivery_address ||
    current.customer_address ||
    null;
  const deliveryOrderNumber = deliveryOrder?.order_number || null;
  const deliveryOrderStatus = deliveryOrder?.status || null;
  const deliveryCustomerName =
    deliveryOrder?.customer_name || current.customer_name || null;
  const deliveryCustomerPhone =
    deliveryOrder?.customer_phone || current.customer_phone || null;

  const hasDeliverySection =
    isDelivery &&
    Boolean(
      deliveryOrder ||
        deliveryOrderNumber ||
        deliveryOrderStatus ||
        deliveryAddress
    );

  const collectible = canCollectDeliveryInvoice(current);

  const modalContent = (
    <div
      className="invoice-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="invoice-modal-container"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cashier-invoice-details-title"
      >
        {/* Header */}
        <div className="invoice-modal-header">
          <div className="invoice-modal-title-group">
            <FiCreditCard size={20} className="invoice-modal-title-icon" />
            <h2 id="cashier-invoice-details-title">
              {t("offlineInvoicesPage.detailsTitle")}
            </h2>
            {current.invoice_number && (
              <span className="invoice-number-chip" dir="ltr">
                {current.invoice_number}
              </span>
            )}
          </div>
          <button
            type="button"
            className="invoice-modal-close-btn"
            onClick={onClose}
            aria-label={t("offlineInvoicesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="invoice-modal-body">
          {loading ? (
            <div className="invoice-modal-loading">
              <div className="invoice-spinner" />
              <p>{t("offlineInvoicesPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="invoice-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadInvoiceDetails}
              >
                {t("offlineInvoicesPage.retry")}
              </button>
            </div>
          ) : (
            <div className="invoice-details-sections">
              {/* 1. Invoice Info */}
              <div className="invoice-details-section">
                <h3 className="invoice-section-title">
                  <FiFileText size={16} />
                  <span>{t("offlineInvoicesPage.invoiceInfoSection")}</span>
                </h3>
                <div className="invoice-details-grid">
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.invoiceNumber")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.invoice_number || "—"}
                    </span>
                  </div>

                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.invoiceType")}
                    </span>
                    <span className="value">
                      <span
                        className={`invoice-type-badge ${
                          isDelivery ? "delivery" : "offline"
                        }`}
                      >
                        {getInvoiceTypeLabel(current.invoice_type, t)}
                      </span>
                    </span>
                  </div>

                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.issuedAt")}
                    </span>
                    <span className="value">
                      {formatInvoiceDate(
                        current.issued_at || current.created_at,
                        isRTL,
                        true
                      )}
                    </span>
                  </div>

                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.invoiceStatus")}
                    </span>
                    <span
                      className={`invoice-status-badge ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.paymentStatus")}
                    </span>
                    <span
                      className={`payment-status-badge ${paymentMeta.badgeClass}`}
                    >
                      {paymentMeta.label}
                    </span>
                  </div>

                  {current.cashier?.name && (
                    <div className="invoice-detail-item">
                      <span className="label">
                        {t("offlineInvoicesPage.cashier")}
                      </span>
                      <span className="value">{current.cashier.name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Customer Info */}
              <div className="invoice-details-section">
                <h3 className="invoice-section-title">
                  <FiUser size={16} />
                  <span>{t("cashierInvoicesPage.customerInfoSection")}</span>
                </h3>
                <div className="invoice-details-grid">
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.customerName")}
                    </span>
                    <span className="value">
                      {current.customer_name ||
                        t("offlineInvoicesPage.walkInCustomer")}
                    </span>
                  </div>

                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.customerPhone")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.customer_phone || "—"}
                    </span>
                  </div>

                  {current.customer_address && (
                    <div className="invoice-detail-item invoice-detail-full">
                      <span className="label">
                        {t("offlineInvoicesPage.customerAddress")}
                      </span>
                      <span className="value">{current.customer_address}</span>
                    </div>
                  )}

                  {isDelivery && deliveryAddress && (
                    <div className="invoice-detail-item invoice-detail-full">
                      <span className="label">
                        {t("offlineInvoicesPage.deliveryAddress")}
                      </span>
                      <span className="value">{deliveryAddress}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Delivery Order Info (Only when delivery invoice & data exists) */}
              {hasDeliverySection && (
                <div className="invoice-details-section">
                  <h3 className="invoice-section-title">
                    <FiTruck size={16} />
                    <span>{t("offlineInvoicesPage.deliveryInfoSection")}</span>
                  </h3>
                  <div className="invoice-details-grid">
                    {deliveryOrderNumber && (
                      <div className="invoice-detail-item">
                        <span className="label">
                          {t("offlineInvoicesPage.deliveryOrderNumber")}
                        </span>
                        <span className="value ltr-value" dir="ltr">
                          {deliveryOrderNumber}
                        </span>
                      </div>
                    )}

                    {deliveryOrderStatus && (
                      <div className="invoice-detail-item">
                        <span className="label">
                          {t("offlineInvoicesPage.deliveryOrderStatus")}
                        </span>
                        <span className="value">
                          {
                            getDeliveryOrderStatusMeta(deliveryOrderStatus, t)
                              .label
                          }
                        </span>
                      </div>
                    )}

                    {deliveryCustomerName && (
                      <div className="invoice-detail-item">
                        <span className="label">
                          {t("offlineInvoicesPage.customerName")}
                        </span>
                        <span className="value">{deliveryCustomerName}</span>
                      </div>
                    )}

                    {deliveryCustomerPhone && (
                      <div className="invoice-detail-item">
                        <span className="label">
                          {t("offlineInvoicesPage.customerPhone")}
                        </span>
                        <span className="value ltr-value" dir="ltr">
                          {deliveryCustomerPhone}
                        </span>
                      </div>
                    )}

                    {deliveryAddress && (
                      <div className="invoice-detail-item invoice-detail-full">
                        <span className="label">
                          {t("offlineInvoicesPage.deliveryAddress")}
                        </span>
                        <span className="value">{deliveryAddress}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. Products & Pulled Batches */}
              <div className="invoice-details-section">
                <h3 className="invoice-section-title">
                  <FiPackage size={16} />
                  <span>{t("offlineInvoicesPage.itemsSection")}</span>
                </h3>

                {items.length === 0 ? (
                  <p className="invoice-no-items">
                    {t("offlineInvoicesPage.noItems")}
                  </p>
                ) : (
                  <div className="invoice-items-table-wrapper">
                    <table
                      className="invoice-items-table"
                      dir={isRTL ? "rtl" : "ltr"}
                    >
                      <thead>
                        <tr>
                          <th>{t("offlineInvoicesPage.productName")}</th>
                          <th>{t("offlineInvoicesPage.barcode")}</th>
                          <th>{t("offlineInvoicesPage.quantity")}</th>
                          <th>{t("offlineInvoicesPage.unitPrice")}</th>
                          <th>{t("offlineInvoicesPage.discount")}</th>
                          <th>{t("offlineInvoicesPage.taxAmount")}</th>
                          <th>{t("offlineInvoicesPage.lineTotal")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => {
                          const productName =
                            item.product_name ||
                            (isRTL
                              ? item.product?.name_ar || item.product?.name_en
                              : item.product?.name_en ||
                                item.product?.name_ar) ||
                            "—";
                          const barcode =
                            item.barcode || item.product?.barcode || "—";
                          const batches = Array.isArray(item.batches)
                            ? item.batches
                            : [];

                          return (
                            <Fragment key={item.id ?? idx}>
                              <tr>
                                <td className="item-name-cell">{productName}</td>
                                <td>
                                  <span className="mono-ltr" dir="ltr">
                                    {barcode}
                                  </span>
                                </td>
                                <td className="qty-cell">
                                  {item.quantity ?? 0}
                                </td>
                                <td className="amount-cell">
                                  {formatInvoiceMoney(
                                    item.unit_price,
                                    currency
                                  )}
                                </td>
                                <td className="amount-cell discount-cell">
                                  {formatInvoiceMoney(
                                    item.discount_amount,
                                    currency
                                  )}
                                </td>
                                <td className="amount-cell">
                                  {formatInvoiceMoney(
                                    item.tax_amount,
                                    currency
                                  )}
                                </td>
                                <td className="amount-cell total-amount-cell">
                                  {formatInvoiceMoney(
                                    item.line_total,
                                    currency
                                  )}
                                </td>
                              </tr>

                              {batches.length > 0 && (
                                <tr className="item-batches-subrow">
                                  <td colSpan={7}>
                                    <div className="item-batches-box">
                                      <div className="item-batches-title">
                                        <FiLayers size={13} />
                                        <span>
                                          {t(
                                            "offlineInvoicesPage.batchesUsed"
                                          )}
                                        </span>
                                      </div>
                                      <div className="item-batches-list">
                                        {batches.map((b, bIdx) => (
                                          <div
                                            key={b.id ?? bIdx}
                                            className="item-batch-chip"
                                          >
                                            <span className="batch-chip-part">
                                              <strong>
                                                {t(
                                                  "offlineInvoicesPage.batchNumber"
                                                )}
                                                :
                                              </strong>{" "}
                                              <span dir="ltr">
                                                {b.batch_number || "—"}
                                              </span>
                                            </span>
                                            <span className="batch-chip-part">
                                              <strong>
                                                {t(
                                                  "offlineInvoicesPage.expiryDate"
                                                )}
                                                :
                                              </strong>{" "}
                                              {formatInvoiceDate(
                                                b.expiry_date,
                                                isRTL
                                              )}
                                            </span>
                                            <span className="batch-chip-part">
                                              <strong>
                                                {t(
                                                  "offlineInvoicesPage.pulledQty"
                                                )}
                                                :
                                              </strong>{" "}
                                              {b.quantity ??
                                                b.pulled_quantity ??
                                                0}
                                            </span>
                                            {b.unit_cost !== undefined &&
                                              b.unit_cost !== null && (
                                                <span className="batch-chip-part">
                                                  <strong>
                                                    {t(
                                                      "cashierInvoicesPage.unitCost"
                                                    )}
                                                    :
                                                  </strong>{" "}
                                                  {formatInvoiceMoney(
                                                    b.unit_cost,
                                                    currency
                                                  )}
                                                </span>
                                              )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 5. Financial Summary */}
              <div className="invoice-details-section">
                <h3 className="invoice-section-title">
                  <FiDollarSign size={16} />
                  <span>
                    {t("offlineInvoicesPage.financialSummarySection")}
                  </span>
                </h3>
                <div className="invoice-details-grid">
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.subtotal")}
                    </span>
                    <span className="value">
                      {formatInvoiceMoney(current.subtotal, currency)}
                    </span>
                  </div>
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.discountType")}
                    </span>
                    <span className="value">
                      {getDiscountTypeLabel(current.discount_type, t)}
                    </span>
                  </div>
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.discountValue")}
                    </span>
                    <span className="value">
                      {current.discount_value !== null &&
                      current.discount_value !== undefined
                        ? current.discount_value
                        : "—"}
                    </span>
                  </div>
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.discountAmount")}
                    </span>
                    <span className="value discount-cell">
                      {formatInvoiceMoney(current.discount_amount, currency)}
                    </span>
                  </div>
                  {(hasShippingFee || isDelivery) && (
                    <div className="invoice-detail-item">
                      <span className="label">
                        {t("offlineInvoicesPage.shippingFee")}
                      </span>
                      <span className="value">
                        {formatInvoiceMoney(
                          current.shipping_fee ?? current.delivery_order?.shipping_fee ?? 0,
                          currency
                        )}
                      </span>
                    </div>
                  )}
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.productsTotalLabel")}
                    </span>
                    <span className="value total-amount-cell">
                      {formatInvoiceMoney(resolveInvoiceNetSales(current), currency)}
                    </span>
                  </div>
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.taxAmount")}
                    </span>
                    <span className="value">
                      {formatInvoiceMoney(current.tax_amount, currency)}
                    </span>
                  </div>
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("cashierDeliveryOrdersPage.grandTotalLabel")}
                    </span>
                    <span className="value total-amount-cell">
                      {formatInvoiceMoney(current.total_amount, currency)}
                    </span>
                  </div>
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("offlineInvoicesPage.paidAmount")}
                    </span>
                    <span className="value paid-amount-cell">
                      {formatInvoiceMoney(current.paid_amount, currency)}
                    </span>
                  </div>
                  <div className="invoice-detail-item">
                    <span className="label">
                      {t("cashierInvoicesPage.remainingAmount")}
                    </span>
                    <span
                      className={`value remaining-amount-cell ${
                        Number(current.remaining_amount ?? 0) <= 0
                          ? "is-zero"
                          : ""
                      }`}
                    >
                      {formatInvoiceMoney(
                        current.remaining_amount ?? 0,
                        currency
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* 6. Notes (Only if present) */}
              {current.notes && (
                <div className="invoice-details-section">
                  <h3 className="invoice-section-title">
                    <FiFileText size={16} />
                    <span>{t("offlineInvoicesPage.notes")}</span>
                  </h3>
                  <div className="invoice-details-grid">
                    <div className="invoice-detail-item invoice-detail-full">
                      <span className="value">{current.notes}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer (no Print / PDF actions in this phase) */}
        <div
          className="invoice-modal-footer"
          style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}
        >
          {collectible && onCollectPayment && !loading && !error && (
            <button
              type="button"
              className="cashier-collect-btn"
              onClick={() => onCollectPayment(current)}
            >
              <FiDollarSign size={15} />
              <span>{t("cashierInvoicesPage.collectPayment")}</span>
            </button>
          )}
          <button
            type="button"
            className="invoice-modal-footer-close"
            onClick={onClose}
          >
            {t("offlineInvoicesPage.close")}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
