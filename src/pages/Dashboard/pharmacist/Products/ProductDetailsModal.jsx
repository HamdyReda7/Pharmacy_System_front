import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCalendar,
  FiClock,
  FiDollarSign,
  FiEdit2,
  FiHash,
  FiImage,
  FiLayers,
  FiPackage,
  FiShield,
  FiTag,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistProductService } from "../../../../services/pharmacistProductService";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  formatBatchDate,
  getBatchStatusMeta,
} from "../../admin/Batches/batchHelpers";
import {
  getProductBatches,
  getProductBatchesCount,
  getProductTotalQuantity,
  indexBatchesByProduct,
  toSafeQuantity,
} from "./pharmacistInventoryHelpers";

export default function ProductDetailsModal({
  product,
  batchesIndex = null,
  batchesLoaded = false,
  onBatchesUpdated = null,
  isOpen,
  onClose,
  onEdit,
  refreshKey = 0,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const batchesIndexRef = useRef(batchesIndex);
  const batchesLoadedRef = useRef(batchesLoaded);
  const onBatchesUpdatedRef = useRef(onBatchesUpdated);

  useEffect(() => {
    batchesIndexRef.current = batchesIndex;
  }, [batchesIndex]);

  useEffect(() => {
    batchesLoadedRef.current = batchesLoaded;
  }, [batchesLoaded]);

  useEffect(() => {
    onBatchesUpdatedRef.current = onBatchesUpdated;
  }, [onBatchesUpdated]);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [localBatchesIndex, setLocalBatchesIndex] = useState(null);
  const [localBatchesLoaded, setLocalBatchesLoaded] = useState(false);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [batchesError, setBatchesError] = useState("");

  const productId = product?.id ?? null;

  const loadBatchesForProduct = useCallback(async () => {
    if (!productId || !token) return;
    setBatchesLoading(true);
    setBatchesError("");
    try {
      const allBatches = await pharmacistBatchesService.getAllBatches(
        token,
        language
      );
      const nextIndex = indexBatchesByProduct(allBatches);
      setLocalBatchesIndex(nextIndex);
      setLocalBatchesLoaded(true);
      onBatchesUpdatedRef.current?.(nextIndex);
    } catch (err) {
      console.error("Error loading pharmacist product batches:", err);
      setBatchesError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "تعذر تحميل دفعات المنتج."
            : "Failed to load product batches.",
          language
        )
      );
    } finally {
      setBatchesLoading(false);
    }
  }, [productId, token, language]);

  const loadProductDetails = useCallback(async () => {
    if (!productId || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    setBatchesError("");

    const needsBatchesFetch =
      !batchesLoadedRef.current || !batchesIndexRef.current || refreshKey > 0;

    if (needsBatchesFetch) {
      setBatchesLoading(true);
    }

    try {
      const [productRes, allBatchesRes] = await Promise.all([
        pharmacistProductService.getProductById(productId, token, language),
        needsBatchesFetch
          ? pharmacistBatchesService
              .getAllBatches(token, language)
              .catch((batchErr) => {
                console.error(
                  "Error loading pharmacist product batches:",
                  batchErr
                );
                setBatchesError(
                  resolveLocalizedMessage(
                    batchErr?.response?.data?.message || batchErr?.message,
                    language === "ar"
                      ? "تعذر تحميل دفعات المنتج."
                      : "Failed to load product batches.",
                    language
                  )
                );
                return null;
              })
          : Promise.resolve(null),
      ]);

      if (productRes?.success !== false && productRes?.product) {
        setDetails(productRes.product);
      } else {
        throw new Error(
          resolveLocalizedMessage(
            productRes?.message,
            language === "ar"
              ? "تعذر تحميل تفاصيل المنتج."
              : "Failed to load product details.",
            language
          )
        );
      }

      if (Array.isArray(allBatchesRes)) {
        const nextIndex = indexBatchesByProduct(allBatchesRes);
        setLocalBatchesIndex(nextIndex);
        setLocalBatchesLoaded(true);
        onBatchesUpdatedRef.current?.(nextIndex);
      }
    } catch (err) {
      console.error("Error loading pharmacist product details:", err);
      setError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          language === "ar"
            ? "تعذر تحميل تفاصيل المنتج."
            : "Failed to load product details.",
          language
        )
      );
    } finally {
      setLoading(false);
      if (needsBatchesFetch) {
        setBatchesLoading(false);
      }
    }
  }, [productId, token, language, refreshKey]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = Promise.resolve().then(() => {
      loadProductDetails();
    });
    return () => {
      void timer;
    };
  }, [isOpen, loadProductDetails]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector(".product-modal-close-btn");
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

  if (!isOpen || !product) return null;

  const currentProduct = details || product;
  const isActive =
    currentProduct.status === "active" || currentProduct.is_active === true;
  const discountPct = Number(currentProduct.discount_percentage) || 0;

  const rawImages = Array.isArray(currentProduct.images)
    ? currentProduct.images.filter((img) => img?.image_url)
    : [];
  const images =
    rawImages.length > 0
      ? rawImages
      : currentProduct.primary_image?.image_url
      ? [currentProduct.primary_image]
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

  const activeBatchesIndex = localBatchesLoaded
    ? localBatchesIndex
    : batchesLoaded
    ? batchesIndex
    : null;
  const isBatchesReady = localBatchesLoaded || Boolean(batchesLoaded && batchesIndex);

  const productBatches = getProductBatches(
    currentProduct.id ?? product?.id,
    activeBatchesIndex
  );
  const totalQuantity = getProductTotalQuantity({
    product: currentProduct,
    productId: currentProduct.id ?? product?.id,
    batchesIndex: activeBatchesIndex,
    batchesLoaded: isBatchesReady,
  });
  const batchesCount = isBatchesReady
    ? getProductBatchesCount(
        currentProduct.id ?? product?.id,
        activeBatchesIndex
      )
    : product?.batches_count ?? 0;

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
            <h3>{t("pharmacistProductsPage.productDetails")}</h3>
            <span className="product-modal-subtitle">
              #{currentProduct.id} —{" "}
              {isRTL
                ? currentProduct.name_ar || currentProduct.name_en || "—"
                : currentProduct.name_en || currentProduct.name_ar || "—"}
            </span>
          </div>
          <button
            type="button"
            className="product-modal-close-btn"
            onClick={onClose}
            aria-label={t("pharmacistProductsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="product-modal-body">
          {loading ? (
            <div className="invoice-modal-loading">
              <div className="invoice-spinner" />
              <p>{t("pharmacistProductsPage.loadingDetails")}</p>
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
                {t("pharmacistProductsPage.retry")}
              </button>
            </div>
          ) : (
            <>
              {/* Images Gallery */}
              <div className="product-gallery-section">
                <div className="product-section-title">
                  <FiImage size={15} />
                  <span>{t("pharmacistProductsPage.images")}</span>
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
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        {img.is_primary && (
                          <span className="product-primary-badge">
                            {t("pharmacistProductsPage.primaryBadge")}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="product-gallery-empty">
                    <FiImage size={32} />
                    <span>{t("pharmacistProductsPage.noImages")}</span>
                  </div>
                )}
              </div>

              {/* Information Grid (exact 3-column Admin layout) */}
              <div className="product-details-grid">
                <div className="product-detail-item">
                  <span className="label">
                    <FiTag size={13} />
                    <span>{t("pharmacistProductsPage.nameAr")}</span>
                  </span>
                  <span className="value">{currentProduct.name_ar || "—"}</span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiTag size={13} />
                    <span>{t("pharmacistProductsPage.nameEn")}</span>
                  </span>
                  <span className="value ltr-cell">
                    {currentProduct.name_en || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiPackage size={13} />
                    <span>{t("pharmacistProductsPage.categoryCol")}</span>
                  </span>
                  <span className="value">{categoryName}</span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiLayers size={13} />
                    <span>{t("pharmacistProductsPage.manufacturer")}</span>
                  </span>
                  <span className="value">
                    {currentProduct.manufacturer || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiHash size={13} />
                    <span>{t("pharmacistProductsPage.barcode")}</span>
                  </span>
                  <span className="value ltr-cell mono-cell">
                    {currentProduct.barcode || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiHash size={13} />
                    <span>{t("pharmacistProductsPage.sku")}</span>
                  </span>
                  <span className="value ltr-cell mono-cell">
                    {currentProduct.sku || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    {t("pharmacistProductsPage.dosageForm")}
                  </span>
                  <span className="value">
                    {currentProduct.dosage_form || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    {t("pharmacistProductsPage.strength")}
                  </span>
                  <span className="value ltr-cell">
                    {currentProduct.strength || "—"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiShield size={13} />
                    <span>
                      {t("pharmacistProductsPage.requiresPrescription")}
                    </span>
                  </span>
                  <span className="value">
                    <span
                      className={`prescription-badge ${
                        currentProduct.requires_prescription ? "yes" : "no"
                      }`}
                    >
                      {currentProduct.requires_prescription
                        ? t("pharmacistProductsPage.yes")
                        : t("pharmacistProductsPage.no")}
                    </span>
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    {t("pharmacistProductsPage.minStockLevel")}
                  </span>
                  <span className="value">
                    {currentProduct.min_stock_level ?? 0}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiPackage size={13} />
                    <span>{t("pharmacistProductsPage.totalQuantity")}</span>
                  </span>
                  <span className="value">
                    <span
                      className={`product-qty-badge ${
                        totalQuantity === 0 ? "zero" : "in-stock"
                      }`}
                    >
                      {totalQuantity}
                    </span>
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiLayers size={13} />
                    <span>{t("pharmacistProductsPage.batchesCount")}</span>
                  </span>
                  <span className="value">{batchesCount}</span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiDollarSign size={13} />
                    <span>{t("pharmacistProductsPage.sellingPrice")}</span>
                  </span>
                  <span className="value amount-cell">
                    {formatMoney(currentProduct.selling_price)}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    {t("pharmacistProductsPage.discountPercentage")}
                  </span>
                  <span className="value">
                    {discountPct > 0 ? `${discountPct}%` : "0%"}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiDollarSign size={13} />
                    <span>{t("pharmacistProductsPage.finalPrice")}</span>
                  </span>
                  <span className="value amount-cell final-price-cell">
                    {formatMoney(
                      currentProduct.final_price ?? currentProduct.selling_price
                    )}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    {t("pharmacistProductsPage.status")}
                  </span>
                  <span className="value">
                    <span
                      className={`status-badge ${
                        isActive ? "active" : "inactive"
                      }`}
                    >
                      {isActive
                        ? t("pharmacistProductsPage.active")
                        : t("pharmacistProductsPage.inactive")}
                    </span>
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiCalendar size={13} />
                    <span>{t("pharmacistProductsPage.createdAt")}</span>
                  </span>
                  <span className="value">
                    {formatDate(currentProduct.created_at, true)}
                  </span>
                </div>

                <div className="product-detail-item">
                  <span className="label">
                    <FiClock size={13} />
                    <span>{t("pharmacistProductsPage.updatedAt")}</span>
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
                    {t("pharmacistProductsPage.descriptionAr")}
                  </span>
                  <p className="value">
                    {currentProduct.description_ar || "—"}
                  </p>
                </div>
                <div className="product-description-box">
                  <span className="label">
                    {t("pharmacistProductsPage.descriptionEn")}
                  </span>
                  <p className="value ltr-cell">
                    {currentProduct.description_en || "—"}
                  </p>
                </div>
              </div>

              {/* Batches & Inventory Section */}
              <div className="product-batches-section">
                <div className="product-batches-section-header">
                  <div className="product-section-title">
                    <FiLayers size={15} />
                    <span>{t("pharmacistProductsPage.productBatchesTitle")}</span>
                  </div>
                  <div className="product-batches-summary-pill">
                    <span>{t("pharmacistProductsPage.totalQuantity")}:</span>
                    <span
                      className={`product-qty-badge ${
                        totalQuantity === 0 ? "zero" : "in-stock"
                      }`}
                    >
                      {totalQuantity}
                    </span>
                  </div>
                </div>

                {batchesLoading ? (
                  <div className="product-batches-loading">
                    <div className="invoice-spinner" />
                    <span>{t("pharmacistProductsPage.loadingBatches")}</span>
                  </div>
                ) : batchesError ? (
                  <div className="product-batches-error">
                    <FiAlertTriangle size={22} />
                    <span>{batchesError}</span>
                    <button
                      type="button"
                      className="retry-action-btn"
                      onClick={loadBatchesForProduct}
                    >
                      {t("pharmacistProductsPage.retry")}
                    </button>
                  </div>
                ) : productBatches.length === 0 ? (
                  <div className="product-batches-empty">
                    <FiLayers size={28} />
                    <strong>{t("pharmacistProductsPage.noBatchesTitle")}</strong>
                    <span>{t("pharmacistProductsPage.noBatchesSubtitle")}</span>
                  </div>
                ) : (
                  <div className="product-batches-table-wrapper">
                    <table className="product-batches-table">
                      <thead>
                        <tr>
                          <th>{t("pharmacistProductsPage.batchNumberCol")}</th>
                          <th>
                            {t("pharmacistProductsPage.initialQuantityCol")}
                          </th>
                          <th>
                            {t("pharmacistProductsPage.remainingQuantityCol")}
                          </th>
                          <th>
                            {t("pharmacistProductsPage.productionDateCol")}
                          </th>
                          <th>{t("pharmacistProductsPage.expiryDateCol")}</th>
                          <th>{t("pharmacistProductsPage.batchStatusCol")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productBatches.map((batch, idx) => {
                          const statusMeta = getBatchStatusMeta(
                            batch.status,
                            t
                          );
                          const currentQty = toSafeQuantity(
                            batch.current_quantity
                          );
                          const initialQty =
                            batch.initial_quantity !== null &&
                            batch.initial_quantity !== undefined
                              ? batch.initial_quantity
                              : "—";

                          return (
                            <tr key={batch.id ?? batch.batch_number ?? idx}>
                              <td>
                                <span
                                  className="mono-cell ltr-cell"
                                  dir="ltr"
                                >
                                  {batch.batch_number || "—"}
                                </span>
                              </td>
                              <td className="qty-cell">{initialQty}</td>
                              <td className="qty-cell">
                                <span
                                  className={`product-qty-badge ${
                                    currentQty === 0 ? "zero" : "in-stock"
                                  }`}
                                >
                                  {currentQty}
                                </span>
                              </td>
                              <td className="nowrap-cell">
                                {formatBatchDate(batch.production_date, isRTL)}
                              </td>
                              <td className="nowrap-cell">
                                {formatBatchDate(batch.expiry_date, isRTL)}
                              </td>
                              <td>
                                <span
                                  className={`status-badge ${statusMeta.badgeClass}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="product-modal-footer" style={{ gap: "0.75rem" }}>
          {onEdit && (
            <button
              type="button"
              className="form-submit-btn"
              onClick={() => onEdit(currentProduct)}
            >
              <FiEdit2 size={15} />
              <span>{t("pharmacistProductsPage.editAction")}</span>
            </button>
          )}
          <button
            type="button"
            className="product-btn-secondary"
            onClick={onClose}
          >
            {t("pharmacistProductsPage.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
