import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiCheckCircle,
  FiPackage,
  FiPercent,
  FiDollarSign,
  FiRefreshCw,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { purchaseService } from "../../../../services/purchaseService";

export default function PurchaseConfirmModal({
  purchase,
  isOpen,
  onClose,
  onConfirmed,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [unitCosts, setUnitCosts] = useState({});
  // Authoritative discount state: activeDiscountMode ("percentage" | "amount") + raw input value
  // This prevents double-discounting and keeps both inputs cleanly synchronized without cursor jumps.
  const [activeDiscountMode, setActiveDiscountMode] = useState("percentage");
  const [rawDiscountValue, setRawDiscountValue] = useState("");
  const [validationError, setValidationError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initializeCosts = useCallback((purchaseData) => {
    const items = Array.isArray(purchaseData?.items) ? purchaseData.items : [];
    const initial = {};
    items.forEach((item) => {
      const itemId = item.purchase_item_id ?? item.id;
      const existingCost = item.unit_cost;
      if (
        existingCost !== null &&
        existingCost !== undefined &&
        existingCost !== "" &&
        Number(existingCost) > 0
      ) {
        initial[itemId] = String(existingCost);
      } else {
        initial[itemId] = "";
      }
    });
    setUnitCosts(initial);

    if (
      purchaseData?.discount_percentage !== null &&
      purchaseData?.discount_percentage !== undefined &&
      purchaseData?.discount_percentage !== "" &&
      Number(purchaseData.discount_percentage) > 0
    ) {
      setActiveDiscountMode("percentage");
      setRawDiscountValue(String(purchaseData.discount_percentage));
    } else if (
      purchaseData?.discount_amount !== null &&
      purchaseData?.discount_amount !== undefined &&
      purchaseData?.discount_amount !== "" &&
      Number(purchaseData.discount_amount) > 0
    ) {
      setActiveDiscountMode("amount");
      setRawDiscountValue(String(purchaseData.discount_amount));
    } else {
      setActiveDiscountMode("percentage");
      setRawDiscountValue("");
    }
  }, []);

  const loadPurchaseDetails = useCallback(async () => {
    const purchaseId = purchase?.id ?? purchase?.purchase_id;
    if (!purchaseId || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    setValidationError("");
    setSubmitError("");

    try {
      const response = await purchaseService.getPurchaseById(purchaseId, token);
      if (response && response.success !== false) {
        const raw = response.data?.data || response.data || response;
        const normalized = raw?.purchase
          ? {
              ...raw.purchase,
              items: raw.items ?? raw.purchase.items ?? [],
            }
          : raw;
        setDetails(normalized);
        initializeCosts(normalized);
      } else {
        throw new Error(
          response?.message ||
            (language === "ar"
              ? "فشل تحميل تفاصيل الفاتورة."
              : "Failed to load purchase details.")
        );
      }
    } catch (err) {
      console.error("Error loading purchase for confirmation:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          (language === "ar"
            ? "فشل تحميل تفاصيل الفاتورة."
            : "Failed to load purchase details.")
      );
    } finally {
      setLoading(false);
    }
  }, [purchase?.id, purchase?.purchase_id, token, initializeCosts, language]);

  useEffect(() => {
    if (isOpen) {
      loadPurchaseDetails();
    }
  }, [isOpen, loadPurchaseDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".purchase-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, isSubmitting]);

  const currentPurchase = details || purchase;
  const items = useMemo(
    () => (Array.isArray(currentPurchase?.items) ? currentPurchase.items : []),
    [currentPurchase]
  );

  // Live calculation: Subtotal from items, then synchronized global invoice discount
  const computedSummary = useMemo(() => {
    let subtotal = 0;

    items.forEach((item) => {
      const itemId = item.purchase_item_id ?? item.id;
      const qty = Number(item.quantity) || 0;
      const rawVal = unitCosts[itemId];
      const cost =
        rawVal !== undefined && rawVal !== "" && !Number.isNaN(Number(rawVal))
          ? Math.max(0, Number(rawVal))
          : 0;

      subtotal += cost * qty;
    });

    const hasDiscountInput =
      rawDiscountValue !== "" &&
      !Number.isNaN(Number(rawDiscountValue)) &&
      Number.isFinite(Number(rawDiscountValue));

    let pct = 0;
    let discountAmount = 0;

    if (hasDiscountInput) {
      const numVal = Math.max(0, Number(rawDiscountValue));
      if (activeDiscountMode === "percentage") {
        pct = Math.min(100, numVal);
        discountAmount = (subtotal * pct) / 100;
      } else {
        discountAmount = Math.min(subtotal, numVal);
        pct = subtotal > 0 ? (discountAmount / subtotal) * 100 : 0;
      }
    }

    const total = Math.max(0, subtotal - discountAmount);

    // Synchronized display values for both inputs
    const percentageInputValue =
      activeDiscountMode === "percentage"
        ? rawDiscountValue
        : rawDiscountValue === ""
        ? ""
        : subtotal > 0
        ? String(Number(pct.toFixed(2)))
        : "0";

    const amountInputValue =
      activeDiscountMode === "amount"
        ? rawDiscountValue
        : rawDiscountValue === ""
        ? ""
        : String(Number(discountAmount.toFixed(2)));

    return {
      subtotal,
      discountPercentage: Number(pct.toFixed(2)),
      discountAmount,
      total,
      percentageInputValue,
      amountInputValue,
    };
  }, [items, unitCosts, activeDiscountMode, rawDiscountValue]);

  const handleCostChange = (itemId, value) => {
    setUnitCosts((prev) => ({ ...prev, [itemId]: value }));
    if (validationError) setValidationError("");
    if (submitError) setSubmitError("");
  };

  const handlePercentageChange = (value) => {
    setActiveDiscountMode("percentage");
    setRawDiscountValue(value);
    if (validationError) setValidationError("");
    if (submitError) setSubmitError("");
  };

  const handleAmountChange = (value) => {
    setActiveDiscountMode("amount");
    setRawDiscountValue(value);
    if (validationError) setValidationError("");
    if (submitError) setSubmitError("");
  };

  const handleConfirmPurchase = async () => {
    if (isSubmitting) return;

    setValidationError("");
    setSubmitError("");

    const payloadItems = [];
    for (const item of items) {
      const itemId = item.purchase_item_id ?? item.id;
      const rawVal = unitCosts[itemId];

      if (rawVal === undefined || rawVal === null || String(rawVal).trim() === "") {
        setValidationError(t("purchases.allCostsRequired"));
        return;
      }

      const numVal = Number(rawVal);
      if (Number.isNaN(numVal) || !Number.isFinite(numVal) || numVal <= 0) {
        setValidationError(t("purchases.invalidCostValue"));
        return;
      }

      payloadItems.push({
        purchase_item_id: itemId,
        unit_cost: numVal,
      });
    }

    if (rawDiscountValue !== "") {
      const discNum = Number(rawDiscountValue);
      if (Number.isNaN(discNum) || !Number.isFinite(discNum) || discNum < 0) {
        setValidationError(t("purchases.invalidDiscountValue"));
        return;
      }
      if (activeDiscountMode === "percentage" && discNum > 100) {
        setValidationError(t("purchases.invalidDiscountPercentage"));
        return;
      }
      if (
        activeDiscountMode === "amount" &&
        discNum > computedSummary.subtotal
      ) {
        setValidationError(t("purchases.discountExceedsSubtotal"));
        return;
      }
    }

    if (payloadItems.length === 0) {
      setValidationError(t("purchases.noItemsToConfirm"));
      return;
    }

    setIsSubmitting(true);

    try {
      const roundedDiscountAmount = Number(
        computedSummary.discountAmount.toFixed(2)
      );

      const response = await purchaseService.submitPurchaseCosts(
        currentPurchase.id,
        payloadItems,
        token,
        roundedDiscountAmount
      );

      if (response && response.success !== false) {
        const raw = response.data?.data || response.data || response;
        const updated = raw?.purchase
          ? {
              ...raw.purchase,
              items: raw.items ?? raw.purchase.items ?? [],
            }
          : raw;
        if (onConfirmed) {
          onConfirmed(updated);
        }
        onClose();
      } else {
        throw new Error(response?.message || t("purchases.confirmError"));
      }
    } catch (err) {
      console.error("Error confirming purchase costs:", err);
      const apiMsg =
        err?.response?.data?.message || err?.message || t("purchases.confirmError");
      setSubmitError(apiMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !purchase) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      return new Date(dateStr).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatMoney = (val) => {
    if (val === null || val === undefined || val === "") return "—";
    const num = Number(val);
    if (Number.isNaN(num)) return val;
    return `${num.toFixed(2)} ${t("orders.currency")}`;
  };

  return createPortal(
    <div
      className="purchase-modal-overlay"
      onClick={() => !isSubmitting && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="purchase-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="purchase-modal-header">
          <div className="purchase-modal-header-info">
            <h3>{t("purchases.confirmModalTitle")}</h3>
            <span className="purchase-modal-subtitle">
              {currentPurchase?.purchase_number || `#${currentPurchase?.id}`}
              {currentPurchase?.supplier?.name
                ? ` — ${currentPurchase.supplier.name}`
                : ""}
            </span>
          </div>
          <button
            type="button"
            className="purchase-modal-close-btn"
            onClick={() => !isSubmitting && onClose()}
            disabled={isSubmitting}
            aria-label={t("purchases.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="purchase-modal-body">
          {loading ? (
            <div className="purchase-modal-skeleton">
              <div className="skeleton-pulse skeleton-modal-table" />
            </div>
          ) : error ? (
            <div className="purchase-modal-error">
              <FiAlertTriangle size={42} className="purchases-state-icon error" />
              <p className="purchases-state-text error">{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadPurchaseDetails}
              >
                {t("purchases.retry")}
              </button>
            </div>
          ) : (
            <>
              {validationError && (
                <div className="purchase-modal-alert error">
                  <FiAlertTriangle size={16} />
                  <span>{validationError}</span>
                </div>
              )}
              {submitError && (
                <div className="purchase-modal-alert error">
                  <FiAlertTriangle size={16} />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="purchase-items-section">
                <div className="purchase-items-header">
                  <FiPackage size={16} />
                  <h4>
                    {t("purchases.itemsList")} ({items.length})
                  </h4>
                  <span className="purchase-draft-hint">
                    {t("purchases.enterCostsHint")}
                  </span>
                </div>

                {/* Desktop Table (No Discount / No Tax columns) */}
                <div className="purchase-items-table-wrapper">
                  <table className="purchase-items-table">
                    <thead>
                      <tr>
                        <th>{t("purchases.productName")}</th>
                        <th>{t("purchases.batchNumber")}</th>
                        <th>{t("purchases.expiryDate")}</th>
                        <th>{t("purchases.quantity")}</th>
                        <th>{t("purchases.purchaseUnitCost")}</th>
                        <th>{t("purchases.lineTotal")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => {
                        const itemId = item.purchase_item_id ?? item.id ?? idx;
                        const qty = Number(item.quantity) || 0;
                        const rawCost = unitCosts[itemId];

                        const lineTotalDisplay =
                          rawCost !== undefined &&
                          rawCost !== "" &&
                          !Number.isNaN(Number(rawCost)) &&
                          Number(rawCost) >= 0
                            ? formatMoney(Number(rawCost) * qty)
                            : "—";

                        return (
                          <tr key={itemId}>
                            <td className="product-name-cell">
                              {item.product_name || item.product?.name || "—"}
                            </td>
                            <td className="ltr-cell" dir="ltr">
                              {item.batch_number || "—"}
                            </td>
                            <td>{formatDate(item.expiry_date)}</td>
                            <td>{qty}</td>
                            <td>
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                className="purchase-cost-input"
                                value={unitCosts[itemId] ?? ""}
                                onChange={(e) =>
                                  handleCostChange(itemId, e.target.value)
                                }
                                placeholder={t("purchases.costPlaceholder")}
                                disabled={isSubmitting}
                              />
                            </td>
                            <td className="amount-cell">{lineTotalDisplay}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards (No Discount / No Tax) */}
                <div className="purchase-items-mobile">
                  {items.map((item, idx) => {
                    const itemId = item.purchase_item_id ?? item.id ?? idx;
                    const qty = Number(item.quantity) || 0;
                    const rawCost = unitCosts[itemId];

                    const lineTotalDisplay =
                      rawCost !== undefined &&
                      rawCost !== "" &&
                      !Number.isNaN(Number(rawCost)) &&
                      Number(rawCost) >= 0
                        ? formatMoney(Number(rawCost) * qty)
                        : "—";

                    return (
                      <div key={itemId} className="purchase-item-mobile-card">
                        <div className="purchase-item-mobile-title">
                          {item.product_name || item.product?.name || "—"}
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.batchNumber")}</span>
                          <span className="value ltr-cell" dir="ltr">
                            {item.batch_number || "—"}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.expiryDate")}</span>
                          <span className="value">
                            {formatDate(item.expiry_date)}
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.quantity")}</span>
                          <span className="value">{qty}</span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">
                            {t("purchases.purchaseUnitCost")}
                          </span>
                          <span className="value">
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              className="purchase-cost-input"
                              value={unitCosts[itemId] ?? ""}
                              onChange={(e) =>
                                handleCostChange(itemId, e.target.value)
                              }
                              placeholder={t("purchases.costPlaceholder")}
                              disabled={isSubmitting}
                            />
                          </span>
                        </div>
                        <div className="purchase-mobile-row">
                          <span className="label">{t("purchases.lineTotal")}</span>
                          <span className="value amount-cell">
                            {lineTotalDisplay}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Global Invoice Discount (% & Fixed Amount) + Totals Summary */}
              <div className="purchase-confirm-bottom">
                <div className="purchase-discount-box">
                  <div className="purchase-discount-title">
                    {t("purchases.globalDiscountTitle")}
                  </div>
                  <p className="purchase-discount-subtitle">
                    {t("purchases.globalDiscountHint")}
                  </p>

                  <div className="purchase-discount-fields">
                    {/* Percentage Discount (%) */}
                    <div className="purchase-discount-field">
                      <label
                        className="purchase-discount-label"
                        htmlFor="purchase-discount-pct"
                      >
                        <FiPercent size={14} />
                        <span>{t("purchases.discountPercentage")}</span>
                      </label>
                      <div className="purchase-discount-input-wrap">
                        <input
                          id="purchase-discount-pct"
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className="purchase-discount-input"
                          value={computedSummary.percentageInputValue}
                          onChange={(e) => handlePercentageChange(e.target.value)}
                          placeholder="0"
                          disabled={isSubmitting}
                        />
                        <span className="purchase-discount-unit">%</span>
                      </div>
                    </div>

                    {/* Fixed Amount Discount */}
                    <div className="purchase-discount-field">
                      <label
                        className="purchase-discount-label"
                        htmlFor="purchase-discount-amt"
                      >
                        <FiDollarSign size={14} />
                        <span>{t("purchases.fixedDiscountAmount")}</span>
                      </label>
                      <div className="purchase-discount-input-wrap">
                        <input
                          id="purchase-discount-amt"
                          type="number"
                          min="0"
                          step="0.01"
                          className="purchase-discount-input"
                          value={computedSummary.amountInputValue}
                          onChange={(e) => handleAmountChange(e.target.value)}
                          placeholder="0.00"
                          disabled={isSubmitting}
                        />
                        <span className="purchase-discount-unit">
                          {t("orders.currency")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="purchase-summary-box">
                  <div className="purchase-summary-row">
                    <span>{t("purchases.subtotalBeforeDiscount")}</span>
                    <span>{formatMoney(computedSummary.subtotal)}</span>
                  </div>
                  <div className="purchase-summary-row">
                    <span>{t("purchases.discountPercentage")}</span>
                    <span>{computedSummary.discountPercentage}%</span>
                  </div>
                  <div className="purchase-summary-row discount-amount">
                    <span>{t("purchases.discountAmount")}</span>
                    <span>- {formatMoney(computedSummary.discountAmount)}</span>
                  </div>
                  <div className="purchase-summary-row total">
                    <span>{t("purchases.totalAfterDiscount")}</span>
                    <span>{formatMoney(computedSummary.total)}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="purchase-modal-footer">
          <button
            type="button"
            className="purchase-btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {t("purchases.close")}
          </button>

          {!loading && !error && (
            <button
              type="button"
              className="purchase-btn-primary"
              onClick={handleConfirmPurchase}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FiRefreshCw size={16} className="animate-spin" />
                  <span>{t("purchases.confirming")}</span>
                </>
              ) : (
                <>
                  <FiCheckCircle size={16} />
                  <span>{t("purchases.confirmPurchase")}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
