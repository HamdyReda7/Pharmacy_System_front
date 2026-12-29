import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiFileText,
  FiPackage,
  FiRotateCcw,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierSalesReturnService } from "../../../../services/cashierSalesReturnService";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatSalesReturnDate,
  getSalesReturnStatusMeta,
  resolveSalesReturnPricing,
} from "./cashierSalesReturnHelpers";
import { formatInvoiceMoney } from "../Invoices/cashierInvoiceHelpers";

export default function CashierSalesReturnDetailsModal({
  salesReturn,
  isOpen,
  onClose,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const languageRef = useRef(language);
  const requestIdRef = useRef(0);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const [details, setDetails] = useState(null);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const salesReturnId = salesReturn?.id ?? null;

  const loadDetails = useCallback(async () => {
    const reqId = ++requestIdRef.current;

    if (!salesReturnId || !token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await cashierSalesReturnService.getSalesReturnById(
        salesReturnId,
        token,
        languageRef.current
      );
      if (reqId !== requestIdRef.current) return;

      if (response && response.success !== false) {
        const data = response.data?.data || response.data || response;
        setDetails(data);
      } else {
        throw new Error(
          resolveLocalizedMessage(
            response?.message,
            languageRef.current === "ar"
              ? "فشل تحميل تفاصيل المرتجع."
              : "Failed to load sales return details.",
            languageRef.current
          )
        );
      }
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      console.error("Error loading cashier sales return details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          languageRef.current === "ar"
            ? "فشل تحميل تفاصيل المرتجع."
            : "Failed to load sales return details.",
          languageRef.current
        )
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [salesReturnId, token]);

  useEffect(() => {
    if (!isOpen || !token) return undefined;
    let ignore = false;
    cashierInvoiceService
      .getCashierProducts(token, languageRef.current)
      .then((res) => {
        if (!ignore && Array.isArray(res?.products)) {
          setCatalogProducts(res.products);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [isOpen, token]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const p = Promise.resolve().then(() => {
      loadDetails();
    });
    return () => {
      void p;
    };
  }, [isOpen, loadDetails]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".return-modal-close-btn")?.focus();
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

  const current = details || salesReturn || {};
  const statusMeta = getSalesReturnStatusMeta(current.status, t);
  const items = Array.isArray(current.items) ? current.items : [];
  const currency = t("orders.currency");
  const pricing = resolveSalesReturnPricing(current, catalogProducts);

  return createPortal(
    <div
      className="return-modal-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="return-modal-container"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cashier-sales-return-details-title"
      >
        {/* Header */}
        <div className="return-modal-header">
          <div className="return-modal-title-group">
            <FiRotateCcw size={20} className="return-modal-title-icon" />
            <h2 id="cashier-sales-return-details-title">
              {t("salesReturnsPage.detailsTitle")}
            </h2>
            {current.return_number && (
              <span className="return-number-chip" dir="ltr">
                {current.return_number}
              </span>
            )}
          </div>
          <button
            type="button"
            className="return-modal-close-btn"
            onClick={onClose}
            aria-label={t("salesReturnsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="return-modal-body">
          {loading ? (
            <div className="return-modal-loading">
              <div className="return-spinner" />
              <p>{t("salesReturnsPage.loadingDetails")}</p>
            </div>
          ) : error ? (
            <div className="return-modal-error">
              <FiAlertTriangle size={28} />
              <p>{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadDetails}
              >
                {t("salesReturnsPage.retry")}
              </button>
            </div>
          ) : (
            <div className="return-details-sections">
              {/* 1. Return Info */}
              <div className="return-details-section">
                <h3 className="return-section-title">
                  <FiFileText size={16} />
                  <span>{t("salesReturnsPage.returnInfoSection")}</span>
                </h3>
                <div className="return-details-grid">
                  <div className="return-detail-item">
                    <span className="label">
                      {t("salesReturnsPage.returnNumber")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.return_number || "—"}
                    </span>
                  </div>
                  <div className="return-detail-item">
                    <span className="label">{t("salesReturnsPage.status")}</span>
                    <span
                      className={`return-status-badge ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <div className="return-detail-item">
                    <span className="label">
                      {t("salesReturnsPage.itemsCount")}
                    </span>
                    <span className="value">
                      {current.items_count ?? items.length}
                    </span>
                  </div>
                  <div className="return-detail-item">
                    <span className="label">
                      {t("salesReturnsPage.totalReturnedQty")}
                    </span>
                    <span className="value">
                      {current.total_returned_quantity ?? 0}
                    </span>
                  </div>
                  <div className="return-detail-item">
                    <span className="label">
                      {t("cashierSalesReturnsPage.refundAmountLabel")}
                    </span>
                    <span className="value total-amount-cell">
                      {pricing.totalRefund !== null
                        ? formatInvoiceMoney(pricing.totalRefund, currency)
                        : "—"}
                    </span>
                  </div>
                  <div className="return-detail-item">
                    <span className="label">
                      {t("salesReturnsPage.createdAt")}
                    </span>
                    <span className="value">
                      {formatSalesReturnDate(current.created_at, isRTL, true)}
                    </span>
                  </div>
                  <div className="return-detail-item">
                    <span className="label">
                      {t("salesReturnsPage.updatedAt")}
                    </span>
                    <span className="value">
                      {formatSalesReturnDate(current.updated_at, isRTL, true)}
                    </span>
                  </div>
                  {current.notes && (
                    <div className="return-detail-item return-detail-full">
                      <span className="label">
                        {t("salesReturnsPage.notes")}
                      </span>
                      <span className="value">{current.notes}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Cashier Info */}
              <div className="return-details-section">
                <h3 className="return-section-title">
                  <FiUser size={16} />
                  <span>{t("salesReturnsPage.cashierInfoSection")}</span>
                </h3>
                <div className="return-details-grid">
                  <div className="return-detail-item">
                    <span className="label">
                      {t("salesReturnsPage.cashierName")}
                    </span>
                    <span className="value">
                      {current.cashier?.name || "—"}
                    </span>
                  </div>
                  <div className="return-detail-item">
                    <span className="label">
                      {t("salesReturnsPage.cashierEmail")}
                    </span>
                    <span className="value ltr-value" dir="ltr">
                      {current.cashier?.email || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Returned Items Table (no prices/totals per contract) */}
              <div className="return-details-section">
                <h3 className="return-section-title">
                  <FiPackage size={16} />
                  <span>{t("salesReturnsPage.itemsSection")}</span>
                </h3>

                {items.length === 0 ? (
                  <p className="return-no-items">
                    {t("salesReturnsPage.noItems")}
                  </p>
                ) : (
                  <div className="return-items-table-wrapper">
                    <table
                      className="return-items-table"
                      dir={isRTL ? "rtl" : "ltr"}
                    >
                      <thead>
                        <tr>
                          <th>{t("salesReturnsPage.productName")}</th>
                          <th>{t("salesReturnsPage.barcode")}</th>
                          <th>{t("salesReturnsPage.quantity")}</th>
                          <th>{t("cashierSalesReturnsPage.unitPriceLabel")}</th>
                          <th>{t("cashierSalesReturnsPage.lineRefundLabel")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => {
                          const productName = isRTL
                            ? item.product?.name_ar ||
                              item.product_name ||
                              item.product?.name_en ||
                              "—"
                            : item.product?.name_en ||
                              item.product_name ||
                              item.product?.name_ar ||
                              "—";
                          const barcode =
                            item.barcode || item.product?.barcode || "—";
                          const priceMeta = pricing.itemPrices[idx] || {};

                          return (
                            <tr key={item.id ?? idx}>
                              <td className="item-name-cell">{productName}</td>
                              <td>
                                <span className="mono-ltr" dir="ltr">
                                  {barcode}
                                </span>
                              </td>
                              <td className="qty-cell">
                                <span className="returned-qty-badge">
                                  {item.quantity ?? 0}
                                </span>
                              </td>
                              <td>
                                {priceMeta.unitPrice !== null &&
                                priceMeta.unitPrice !== undefined
                                  ? formatInvoiceMoney(
                                      priceMeta.unitPrice,
                                      currency
                                    )
                                  : "—"}
                              </td>
                              <td className="amount-cell total-amount-cell">
                                {priceMeta.lineTotal !== null &&
                                priceMeta.lineTotal !== undefined
                                  ? formatInvoiceMoney(
                                      priceMeta.lineTotal,
                                      currency
                                    )
                                  : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      {pricing.totalRefund !== null && (
                        <tfoot>
                          <tr>
                            <td colSpan={4} style={{ fontWeight: 700 }}>
                              {t("cashierSalesReturnsPage.refundAmountLabel")}
                            </td>
                            <td className="amount-cell total-amount-cell">
                              {formatInvoiceMoney(pricing.totalRefund, currency)}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="return-modal-footer">
          <button
            type="button"
            className="return-modal-footer-close"
            onClick={onClose}
          >
            {t("salesReturnsPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
