import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiX,
  FiAlertTriangle,
  FiPackage,
  FiTag,
  FiHash,
  FiCalendar,
  FiClock,
  FiImage,
  FiDollarSign,
  FiLayers,
  FiShield,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { productService } from "../../../../services/productService";
import { batchService } from "../../../../services/batchService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";

export default function ProductDetailsModal({
  product,
  isOpen,
  onClose,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [fallbackBatches, setFallbackBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProductDetails = useCallback(async () => {
    if (!product?.id || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");

    try {
      const response = await productService.getAdminProductById(
        product.id,
        token,
        language
      );
      if (response && response.success !== false) {
        const data = response.data?.data || response.data || response;
        setDetails(data);
      } else {
        throw new Error(
          resolveLocalizedMessage(
            response?.message,
            language === "ar"
              ? "فشل تحميل تفاصيل المنتج."
              : "Failed to load product details.",
            language
          )
        );
      }
    } catch (err) {
      console.error("Error loading product details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "فشل تحميل تفاصيل المنتج."
            : "Failed to load product details.",
          language
        )
      );
    } finally {
      setLoading(false);
    }
  }, [product?.id, token, language]);

  useEffect(() => {
    if (isOpen) {
      loadProductDetails();
    }
  }, [isOpen, loadProductDetails]);

  useEffect(() => {
    if (!isOpen || !product?.id || !token) return undefined;
    const targetProduct = details || product;
    const hasDirectCost =
      targetProduct.purchase_price !== undefined &&
      targetProduct.purchase_price !== null &&
      targetProduct.purchase_price !== "";
    const hasNestedBatches =
      Array.isArray(targetProduct.batches) && targetProduct.batches.length > 0;
    if (hasDirectCost || hasNestedBatches) return undefined;

    let ignore = false;
    (async () => {
      try {
        const firstRes = await batchService.getAdminBatches(1, token, language);
        const firstItems = Array.isArray(firstRes?.batches) ? firstRes.batches : [];
        const lastPage = Math.max(1, Number(firstRes?.pagination?.last_page) || 1);
        let all = [...firstItems];
        if (lastPage > 1) {
          const rest = await Promise.all(
            Array.from({ length: lastPage - 1 }, (_, i) =>
              batchService.getAdminBatches(i + 2, token, language)
            )
          );
          rest.forEach((r) => {
            if (Array.isArray(r?.batches)) all = all.concat(r.batches);
          });
        }
        if (!ignore) {
          const pid = String(product.id);
          setFallbackBatches(
            all.filter((b) => String(b?.product_id ?? b?.product?.id ?? "") === pid)
          );
        }
      } catch {
        // Leave purchase price empty if batches cannot be loaded
      }
    })();

    return () => {
      ignore = true;
    };
  }, [isOpen, product, details, token, language]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".product-modal-close-btn");
      if (closeBtn) closeBtn.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const currentProduct = details || product;
  const isActive =
    currentProduct.status === "active" || currentProduct.is_active === true;
  const discountPct = Number(currentProduct.discount_percentage) || 0;

  const images = Array.isArray(currentProduct.images)
    ? currentProduct.images.filter((img) => img?.image_url)
    : [];

  const categoryName = currentProduct.category
    ? isRTL
      ? currentProduct.category.name_ar ||
        currentProduct.category.name ||
        currentProduct.category.name_en ||
        "—"
      : currentProduct.category.name_en ||
        currentProduct.category.name ||
        currentProduct.category.name_ar ||
        "—"
    : "—";

  const formatDate = (dateStr, includeTime = false) => {
    if (!dateStr) return "—";
    try {
      const options = { year: "numeric", month: "short", day: "numeric" };
      if (includeTime) {
        options.hour = "2-digit";
        options.minute = "2-digit";
      }
      return new Date(dateStr).toLocaleDateString(
        isRTL ? "ar-EG" : "en-US",
        options
      );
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

  const purchasePriceDisplay = (() => {
    const direct =
      currentProduct.purchase_price ??
      currentProduct.unit_cost ??
      currentProduct.cost_price;
    if (direct !== null && direct !== undefined && direct !== "") {
      const num = Number(direct);
      if (Number.isFinite(num) && num >= 0) {
        return formatMoney(num);
      }
    }

    const batches =
      Array.isArray(currentProduct.batches) && currentProduct.batches.length > 0
        ? currentProduct.batches
        : fallbackBatches;
    if (!Array.isArray(batches) || batches.length === 0) return "—";

    const toValidCost = (b) => {
      if (b?.unit_cost === null || b?.unit_cost === undefined || b?.unit_cost === "") {
        return null;
      }
      const n = Number(b.unit_cost);
      return Number.isFinite(n) && n >= 0 ? n : null;
    };

    const inStockCosts = batches
      .filter((b) => (Number(b?.current_quantity) || 0) > 0)
      .map(toValidCost)
      .filter((v) => v !== null);
    const costs =
      inStockCosts.length > 0
        ? inStockCosts
        : batches.map(toValidCost).filter((v) => v !== null);

    if (costs.length === 0) return "—";
    const min = Math.min(...costs);
    const max = Math.max(...costs);
    if (Math.abs(max - min) < 0.001) {
      return formatMoney(min);
    }
    return `${min.toFixed(2)} - ${max.toFixed(2)} ${t("orders.currency")}`;
  })();

  return createPortal(
    <div
      className="product-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="product-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="product-modal-header">
          <div>
            <h3>{t("productsPage.detailsTitle")}</h3>
            <span className="product-modal-subtitle">
              {t("productsPage.productId")}: #{currentProduct.id}
            </span>
          </div>
          <button
            type="button"
            className="product-modal-close-btn"
            onClick={onClose}
            aria-label={t("productsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="product-modal-body">
          {loading ? (
            <div className="admin-details-loading">
              <div className="admin-details-spinner" />
              <p>
                {isRTL
                  ? "جاري تحميل تفاصيل المنتج..."
                  : "Loading product details..."}
              </p>
            </div>
          ) : error ? (
            <div className="product-modal-error">
              <FiAlertTriangle size={42} className="product-error-icon" />
              <p className="product-error-text">{error}</p>
              <button
                type="button"
                className="retry-action-btn"
                onClick={loadProductDetails}
              >
                {t("productsPage.retry")}
              </button>
            </div>
          ) : (
            <>
              {/* Images Gallery */}
              <div className="product-gallery-section">
                <div className="product-section-title">
                  <FiImage size={15} />
                  <span>{t("productsPage.productImages")}</span>
                </div>

                {images.length > 0 ? (
                  <div className="product-images-grid">
                    {images.map((img, idx) => (
                      <div
                        key={img.id ?? idx}
                        className={`product-gallery-card ${
                          img.is_primary ? "is-primary" : ""
                        }`}
                      >
                        <img
                          src={img.image_url}
                          alt={
                            isRTL
                              ? currentProduct.name_ar
                              : currentProduct.name_en
                          }
                          className="product-gallery-img"
                        />
                        {img.is_primary && (
                          <span className="product-primary-badge">
                            {t("productsPage.primaryImage")}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="product-gallery-empty">
                    <FiImage size={32} />
                    <span>{t("productsPage.noImages")}</span>
                  </div>
                )}
              </div>

              {/* Information Grid */}
              <div className="product-details-grid">
                <div className="product-detail-item">
                  <span className="label">
                    <FiTag size={13} />
                    <span>{t("productsPage.nameAr")}</span>
                  </span>
                  <span className="value">{currentProduct.name_ar || "—"}</span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiTag size={13} />
                    <span>{t("productsPage.nameEn")}</span>
                  </span>
                  <span className="value ltr-cell">
                    {currentProduct.name_en || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiPackage size={13} />
                    <span>{t("productsPage.category")}</span>
                  </span>
                  <span className="value">{categoryName}</span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiLayers size={13} />
                    <span>{t("productsPage.manufacturer")}</span>
                  </span>
                  <span className="value">
                    {currentProduct.manufacturer || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiHash size={13} />
                    <span>{t("productsPage.barcode")}</span>
                  </span>
                  <span className="value ltr-cell mono-cell">
                    {currentProduct.barcode || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiHash size={13} />
                    <span>{t("productsPage.sku")}</span>
                  </span>
                  <span className="value ltr-cell mono-cell">
                    {currentProduct.sku || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">{t("productsPage.dosageForm")}</span>
                  <span className="value">
                    {currentProduct.dosage_form || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">{t("productsPage.strength")}</span>
                  <span className="value ltr-cell">
                    {currentProduct.strength || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiShield size={13} />
                    <span>{t("productsPage.requiresPrescription")}</span>
                  </span>
                  <span className="value">
                    <span
                      className={`prescription-badge ${
                        currentProduct.requires_prescription ? "yes" : "no"
                      }`}
                    >
                      {currentProduct.requires_prescription
                        ? t("productsPage.yes")
                        : t("productsPage.no")}
                    </span>
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">{t("productsPage.minStockLevel")}</span>
                  <span className="value">
                    {currentProduct.min_stock_level ?? 0}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">{t("productsPage.totalQuantity")}</span>
                  <span className="value">
                    {(() => {
                      const rawQty =
                        currentProduct.total_quantity ??
                        (Array.isArray(currentProduct.batches)
                          ? currentProduct.batches.reduce(
                              (sum, b) => sum + (Number(b.current_quantity) || 0),
                              0
                            )
                          : undefined) ??
                        product?.total_quantity ??
                        0;
                      const numQty = Number(rawQty) || 0;
                      return (
                        <span
                          className={`product-qty-badge ${
                            numQty === 0 ? "zero" : "in-stock"
                          }`}
                        >
                          {numQty}
                        </span>
                      );
                    })()}
                  </span>
                </div>

                {(currentProduct.batches_count !== undefined ||
                  Array.isArray(currentProduct.batches) ||
                  product?.batches_count !== undefined) && (
                  <div className="product-detail-item">
                    <span className="label">{t("productsPage.batchesCount")}</span>
                    <span className="value">
                      {currentProduct.batches_count ??
                        (Array.isArray(currentProduct.batches)
                          ? currentProduct.batches.length
                          : product?.batches_count ?? 0)}
                    </span>
                  </div>
                )}

                <div className="product-detail-item">
                  <span className="label">
                    <FiDollarSign size={13} />
                    <span>{t("productsPage.purchasePrice")}</span>
                  </span>
                  <span className="value amount-cell">
                    {purchasePriceDisplay}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiDollarSign size={13} />
                    <span>{t("productsPage.sellingPrice")}</span>
                  </span>
                  <span className="value amount-cell">
                    {formatMoney(currentProduct.selling_price)}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">{t("productsPage.discount")}</span>
                  <span className="value">
                    {discountPct > 0 ? `${discountPct}%` : "0%"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiDollarSign size={13} />
                    <span>{t("productsPage.finalPrice")}</span>
                  </span>
                  <span className="value amount-cell final-price-cell">
                    {formatMoney(currentProduct.final_price)}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">{t("productsPage.status")}</span>
                  <span className="value">
                    <span
                      className={`status-badge ${
                        isActive ? "active" : "inactive"
                      }`}
                    >
                      {isActive
                        ? t("productsPage.active")
                        : t("productsPage.inactive")}
                    </span>
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiCalendar size={13} />
                    <span>{t("productsPage.createdAt")}</span>
                  </span>
                  <span className="value">
                    {formatDate(currentProduct.created_at, true)}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiClock size={13} />
                    <span>{t("productsPage.updatedAt")}</span>
                  </span>
                  <span className="value">
                    {formatDate(currentProduct.updated_at, true)}
                  </span>
                </div>
              </div>

              {/* Descriptions (Arabic & English) */}
              <div className="product-descriptions-grid">
                <div className="product-description-box">
                  <span className="label">
                    {t("productsPage.descriptionAr")}
                  </span>
                  <p className="value">
                    {currentProduct.description_ar ||
                      t("productsPage.noDescription")}
                  </p>
                </div>
                <div className="product-description-box">
                  <span className="label">
                    {t("productsPage.descriptionEn")}
                  </span>
                  <p className="value ltr-cell">
                    {currentProduct.description_en ||
                      t("productsPage.noDescription")}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="product-modal-footer">
          <button
            type="button"
            className="product-btn-secondary"
            onClick={onClose}
          >
            {t("productsPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
