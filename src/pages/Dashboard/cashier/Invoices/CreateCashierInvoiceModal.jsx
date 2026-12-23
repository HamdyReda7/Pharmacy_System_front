import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiCheck,
  FiDollarSign,
  FiFileText,
  FiMinus,
  FiPackage,
  FiPlus,
  FiShoppingBag,
  FiTrash2,
  FiTruck,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import IssueDeliveryInvoiceModal from "../DeliveryOrders/IssueDeliveryInvoiceModal";
import CashierBarcodeSearchBar from "../components/CashierBarcodeSearchBar";
import CashierDeliveryInvoicePanel from "./CashierDeliveryInvoicePanel";
import CashierProductSelector from "./CashierProductSelector";
import { getPurchaseProductLocalizedNames } from "../../pharmacist/Purchases/pharmacistPurchaseHelpers";
import {
  applyScannedCashierInvoiceProduct,
  buildCreateInvoicePayload,
  calculateCashierInvoicePreview,
  canIssueDeliveryOrderInvoice,
  extractIssuedInvoiceFromResponse,
  formatInvoiceMoney,
  getCashierProductAvailability,
  getCashierProductPrice,
  getLocalizedCatalogProductName,
  getRemainingAvailableQuantity,
  normalizeCashierProduct,
  normalizeDiscountType,
} from "./cashierInvoiceHelpers";

let nextCashierInvoiceRowCounter = 1;
const createEmptyItem = () => ({
  _rowKey: `inv-row-${nextCashierInvoiceRowCounter++}`,
  product_id: "",
  quantity: 1,
  unit_price: 0,
  barcode: "",
  productFallback: null,
});

export default function CreateCashierInvoiceModal({
  isOpen,
  onClose,
  onSuccess,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const itemsRef = useRef([]);
  const languageRef = useRef(language);
  const tRef = useRef(t);
  const submittingRef = useRef(false);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState("");

  const [invoiceType, setInvoiceType] = useState("offline");
  const [selectedDeliveryOrder, setSelectedDeliveryOrder] = useState(null);
  const [loadingDeliveryDetails, setLoadingDeliveryDetails] = useState(false);
  const [isConfirmDeliveryIssueOpen, setIsConfirmDeliveryIssueOpen] =
    useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discountType, setDiscountType] = useState("");
  const [discountValue, setDiscountValue] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([createEmptyItem()]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !token) return undefined;
    let ignore = false;

    Promise.resolve().then(async () => {
      if (ignore) return;
      setLoadingProducts(true);
      setProductsError("");

      try {
        const res = await cashierInvoiceService.getCashierProducts(
          token,
          languageRef.current
        );
        if (!ignore) {
          const normalized = (
            Array.isArray(res?.products) ? res.products : []
          )
            .map(normalizeCashierProduct)
            .filter(Boolean);
          setProducts(normalized);
        }
      } catch (err) {
        console.error("Error loading cashier products:", err);
        if (!ignore) {
          setProductsError(
            resolveLocalizedMessage(
              err?.response?.data?.message || err?.message,
              tRef.current("cashierInvoicesPage.loadProductsError"),
              languageRef.current
            )
          );
        }
      } finally {
        if (!ignore) {
          setLoadingProducts(false);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [isOpen, token]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".admin-modal-close-btn")?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, submitting]);

  const productsById = useMemo(() => {
    const map = {};
    products.forEach((prod) => {
      if (prod?.id !== undefined && prod?.id !== null) {
        map[String(prod.id)] = prod;
      }
    });
    return map;
  }, [products]);

  const selectedQtyByProductId = useMemo(() => {
    const map = {};
    items.forEach((it) => {
      const pid = String(it?.product_id || "").trim();
      if (!pid) return;
      const qty = Number(it?.quantity);
      const safeQty = Number.isInteger(qty) && qty > 0 ? qty : 0;
      map[pid] = (map[pid] || 0) + safeQty;
    });
    return map;
  }, [items]);

  const previewSummary = useMemo(
    () =>
      calculateCashierInvoicePreview({
        items,
        productsById,
        discountType,
        discountValue,
      }),
    [items, productsById, discountType, discountValue]
  );

  const handleDeliveryDetailsChange = useCallback((nextDetails, loadingFlag) => {
    setSelectedDeliveryOrder(nextDetails || null);
    setLoadingDeliveryDetails(Boolean(loadingFlag));
    if (nextDetails) {
      setSubmitError("");
    }
  }, []);

  if (!isOpen) return null;

  const currency = t("orders.currency");

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const isDelivery = invoiceType === "delivery";

  const handleInvoiceTypeChange = (nextType) => {
    const normalized = nextType === "delivery" ? "delivery" : "offline";
    if (normalized === invoiceType) return;
    setInvoiceType(normalized);
    setSubmitError("");
    setSelectedDeliveryOrder(null);
    setLoadingDeliveryDetails(false);
    setIsConfirmDeliveryIssueOpen(false);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.delivery_address;
      delete next.customer_phone;
      delete next.invoice_type;
      return next;
    });
  };

  const commitItems = (nextItems) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
  };

  const handleAddItem = () => {
    commitItems([...itemsRef.current, createEmptyItem()]);
    clearFieldError("items");
  };

  const handleRemoveItem = (index) => {
    if (itemsRef.current.length <= 1) return;
    commitItems(itemsRef.current.filter((_, idx) => idx !== index));
    setErrors((prev) => {
      const next = {};
      Object.entries(prev).forEach(([key, val]) => {
        if (!key.startsWith("items.")) {
          next[key] = val;
        }
      });
      return next;
    });
  };

  const handleBarcodeSelectProduct = (product) => {
    const result = applyScannedCashierInvoiceProduct({
      items: itemsRef.current,
      product,
      createEmptyItemFn: createEmptyItem,
    });
    const { primaryName } = getPurchaseProductLocalizedNames(product, isRTL);

    if (result.status === "out_of_stock") {
      return {
        type: "error",
        message: t("cashierInvoicesPage.validation.productOutOfStock"),
        clearInput: false,
        selectInput: true,
      };
    }

    if (result.status === "max_stock_reached") {
      return {
        type: "error",
        message: t("cashierInvoicesPage.validation.maxStockAlreadyAllocated"),
        clearInput: true,
        focusInput: true,
      };
    }

    if (result.status === "added" || result.status === "incremented") {
      commitItems(result.items);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.items;
        delete next[`items.${result.itemIndex}.product_id`];
        delete next[`items.${result.itemIndex}.quantity`];
        return next;
      });
      const msg =
        result.status === "incremented"
          ? t("cashierInvoicesPage.productQtyIncrementedNotice")
              .replace("{name}", primaryName)
              .replace("{quantity}", String(result.quantity))
          : t("cashierInvoicesPage.productAddedNotice").replace(
              "{name}",
              primaryName
            );
      return {
        type: "success",
        message: msg,
        clearInput: true,
        focusInput: true,
      };
    }

    return null;
  };

  const getInvoiceOptionMeta = (prod) => {
    const avail = getCashierProductAvailability(prod);
    const existingQty = selectedQtyByProductId[String(prod.id)] || 0;
    const isMaxReached =
      avail.isSelectable &&
      avail.hasKnownStock &&
      avail.availableQuantity !== null &&
      existingQty >= avail.availableQuantity;
    const isDisabled = !avail.isSelectable || isMaxReached;

    const badgeClass = avail.isOutOfStock ? "out-of-stock" : "in-stock";
    const badgeText = avail.isOutOfStock
      ? t("cashierInvoicesPage.outOfStockBadge")
      : avail.availableQuantity !== null
      ? `${t("cashierInvoicesPage.availableQtyLabel")}: ${avail.availableQuantity}`
      : t("cashierInvoicesPage.inStockBadge");

    const price = getCashierProductPrice(prod);
    const extraParts = [
      formatInvoiceMoney(price, currency),
      prod.strength,
      prod.manufacturer,
    ].filter(Boolean);

    const actionLabel = isMaxReached
      ? t("cashierInvoicesPage.maxStockReachedBadge")
      : existingQty > 0
      ? `${t("cashierInvoicesPage.alreadyAddedBadge")} (${existingQty})`
      : t("cashierInvoicesPage.addThisProduct");

    return {
      disabled: isDisabled,
      selected: existingQty > 0,
      extraParts,
      badgeText,
      badgeClass,
      actionLabel,
    };
  };

  const handleItemProductChange = (
    index,
    nextProductId,
    selectedProductObj = null
  ) => {
    const pidStr = nextProductId ? String(nextProductId) : "";
    const prod = pidStr
      ? selectedProductObj || productsById[pidStr] || null
      : null;
    const avail = prod ? getCashierProductAvailability(prod) : null;

    if (prod && avail && !avail.isSelectable) {
      setErrors((prev) => ({
        ...prev,
        [`items.${index}.product_id`]: t(
          "cashierInvoicesPage.validation.productOutOfStock"
        ),
      }));
      return;
    }

    // If same product already exists on another row, merge quantity up to available stock
    const currentList = itemsRef.current;
    const existingIdx = pidStr
      ? currentList.findIndex(
          (it, idx) => idx !== index && String(it.product_id || "") === pidStr
        )
      : -1;

    if (existingIdx !== -1 && prod) {
      const existingQty = Math.max(1, Number(currentList[existingIdx]?.quantity) || 1);
      const requestedAdd = Math.max(1, Number(currentList[index]?.quantity) || 1);
      const totalAvail = avail?.hasKnownStock ? avail.availableQuantity : null;
      const remaining =
        totalAvail !== null ? Math.max(0, totalAvail - existingQty) : null;

      if (remaining !== null && remaining <= 0) {
        setErrors((prev) => ({
          ...prev,
          [`items.${index}.product_id`]: t(
            "cashierInvoicesPage.validation.maxStockAlreadyAllocated"
          ),
        }));
        return;
      }

      const addedQty =
        remaining !== null ? Math.min(requestedAdd, remaining) : requestedAdd;
      const nextMergedQty = existingQty + addedQty;

      const merged = currentList.map((it, idx) =>
        idx === existingIdx ? { ...it, quantity: nextMergedQty } : it
      );
      commitItems(
        merged.length > 1 ? merged.filter((_, idx) => idx !== index) : merged
      );
      setErrors((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, val]) => {
          if (!key.startsWith("items.")) next[key] = val;
        });
        return next;
      });
      return;
    }

    const currentQtyNum = Number(currentList[index]?.quantity);
    commitItems(
      currentList.map((it, idx) =>
        idx === index
          ? {
              ...it,
              product_id: pidStr,
              unit_price: prod ? getCashierProductPrice(prod) : 0,
              barcode: prod?.barcode || "",
              productFallback: prod || null,
            }
          : it
      )
    );
    clearFieldError(`items.${index}.product_id`);
    if (
      avail &&
      avail.hasKnownStock &&
      avail.availableQuantity !== null &&
      Number.isInteger(currentQtyNum) &&
      currentQtyNum > avail.availableQuantity
    ) {
      setErrors((prev) => ({
        ...prev,
        [`items.${index}.quantity`]: t(
          "cashierInvoicesPage.validation.quantityExceedsStock"
        )
          .replace("{requested}", String(currentQtyNum))
          .replace("{available}", String(avail.availableQuantity)),
      }));
    } else {
      clearFieldError(`items.${index}.quantity`);
    }
    clearFieldError("items");
  };

  const handleItemQuantityChange = (index, nextQty) => {
    const currentList = itemsRef.current;
    const currentItem = currentList[index];
    commitItems(
      currentList.map((it, idx) =>
        idx === index ? { ...it, quantity: nextQty } : it
      )
    );
    const currentPid = currentItem?.product_id
      ? String(currentItem.product_id)
      : "";
    const prod = currentPid
      ? productsById[currentPid] || currentItem?.productFallback
      : null;
    const stockInfo = prod
      ? getRemainingAvailableQuantity({
          product: prod,
          items,
          excludeIndex: index,
        })
      : null;
    const maxAllowed = stockInfo?.remainingQuantity ?? null;

    const rawTrimmed = String(nextQty ?? "").trim();
    const qtyNum = Number(nextQty);

    if (rawTrimmed !== "" && (!Number.isInteger(qtyNum) || qtyNum <= 0)) {
      setErrors((prev) => ({
        ...prev,
        [`items.${index}.quantity`]: t(
          "cashierInvoicesPage.validation.quantityPositiveInteger"
        ),
      }));
    } else if (
      rawTrimmed !== "" &&
      stockInfo?.hasKnownStock &&
      maxAllowed !== null &&
      qtyNum > maxAllowed
    ) {
      setErrors((prev) => ({
        ...prev,
        [`items.${index}.quantity`]: t(
          "cashierInvoicesPage.validation.quantityExceedsStock"
        )
          .replace("{requested}", String(qtyNum))
          .replace("{available}", String(maxAllowed)),
      }));
    } else {
      clearFieldError(`items.${index}.quantity`);
    }
    clearFieldError("items");
  };

  const validate = (targetProductsById = productsById) => {
    const nextErrors = {};

    if (!customerName.trim()) {
      nextErrors.customer_name = t(
        "cashierInvoicesPage.validation.customerNameRequired"
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      nextErrors.items = t("cashierInvoicesPage.validation.itemsRequired");
    } else {
      const seenProductIds = new Set();
      items.forEach((item, idx) => {
        const pid = String(item.product_id || "").trim();
        const prod = pid
          ? targetProductsById[pid] || item.productFallback
          : null;
        const stockInfo = pid
          ? getRemainingAvailableQuantity({
              product: prod,
              items,
              excludeIndex: idx,
            })
          : null;
        const maxAllowed = stockInfo?.remainingQuantity ?? null;

        if (!pid) {
          nextErrors[`items.${idx}.product_id`] = t(
            "cashierInvoicesPage.validation.productRequired"
          );
        } else if (seenProductIds.has(pid)) {
          nextErrors[`items.${idx}.product_id`] = t(
            "cashierInvoicesPage.validation.duplicateProduct"
          );
        } else if (stockInfo && !stockInfo.isSelectable) {
          nextErrors[`items.${idx}.product_id`] = t(
            "cashierInvoicesPage.validation.productOutOfStock"
          );
        } else {
          seenProductIds.add(pid);
        }

        const qty = Number(item.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          nextErrors[`items.${idx}.quantity`] = t(
            "cashierInvoicesPage.validation.quantityPositiveInteger"
          );
        } else if (
          stockInfo?.hasKnownStock &&
          maxAllowed !== null &&
          qty > maxAllowed
        ) {
          nextErrors[`items.${idx}.quantity`] = t(
            "cashierInvoicesPage.validation.quantityExceedsStock"
          )
            .replace("{requested}", String(qty))
            .replace("{available}", String(maxAllowed));
        }
      });
    }

    const normalizedType = normalizeDiscountType(discountType);
    if (normalizedType) {
      const discVal = Number(discountValue === "" ? 0 : discountValue);
      if (Number.isNaN(discVal) || discVal < 0) {
        nextErrors.discount_value = t(
          "cashierInvoicesPage.validation.discountValueInvalid"
        );
      } else if (normalizedType === "percentage" && discVal > 100) {
        nextErrors.discount_value = t(
          "cashierInvoicesPage.validation.discountPercentageRange"
        );
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || submittingRef.current) return;

    setSubmitError("");

    // Delivery flow: issue invoice for a verified pending delivery order (POST /cashier/delivery-orders/{id}/invoice, no body)
    if (isDelivery) {
      if (!selectedDeliveryOrder || loadingDeliveryDetails) {
        setSubmitError(t("cashierInvoicesPage.deliveryOrderSelectRequired"));
        return;
      }
      if (!canIssueDeliveryOrderInvoice(selectedDeliveryOrder)) {
        setSubmitError(t("cashierDeliveryOrdersPage.alreadyInvoicedError"));
        return;
      }
      setIsConfirmDeliveryIssueOpen(true);
      return;
    }

    if (!validate(productsById)) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      // Refresh all products once before POST via GET /api/cashier/products so stale stock is caught immediately
      try {
        const freshRes = await cashierInvoiceService.getCashierProducts(
          token,
          language
        );
        const freshNormalized = (
          Array.isArray(freshRes?.products) ? freshRes.products : []
        )
          .map(normalizeCashierProduct)
          .filter(Boolean);

        if (freshNormalized.length > 0) {
          const freshById = {};
          freshNormalized.forEach((p) => {
            if (p?.id !== undefined && p?.id !== null) {
              freshById[String(p.id)] = p;
            }
          });
          setProducts(freshNormalized);
          if (!validate(freshById)) {
            setSubmitError(t("cashierInvoicesPage.stockChangedNotice"));
            return;
          }
        }
      } catch (refreshErr) {
        console.warn("Pre-submit product stock refresh skipped:", refreshErr);
      }

      const payload = buildCreateInvoicePayload({
        invoiceType: "offline",
        customerName,
        customerPhone,
        discountType,
        discountValue,
        notes,
        items,
      });

      const res = await cashierInvoiceService.createInvoice(
        payload,
        token,
        language
      );
      if (!res || res.success === false) {
        throw new Error(
          resolveLocalizedMessage(
            res?.message,
            t("cashierInvoicesPage.createError"),
            language
          )
        );
      }
      const createdInvoice = extractIssuedInvoiceFromResponse(res);
      if (!createdInvoice?.id) {
        throw new Error(t("cashierInvoicesPage.createError"));
      }

      // Refetch all products from GET /api/cashier/products after successful invoice creation to update stock
      try {
        const reloaded = await cashierInvoiceService.getCashierProducts(
          token,
          language
        );
        const reloadedNormalized = (
          Array.isArray(reloaded?.products) ? reloaded.products : []
        )
          .map(normalizeCashierProduct)
          .filter(Boolean);
        setProducts(reloadedNormalized);
      } catch (reloadErr) {
        console.warn("Post-invoice product stock reload skipped:", reloadErr);
      }

      onSuccess(createdInvoice, "offline");
    } catch (err) {
      console.error("Error creating cashier invoice:", err);
      const apiErrors = err.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        });
        setErrors(mapped);
      }
      setSubmitError(
        resolveLocalizedMessage(
          err.response?.data?.message || err.message,
          t("cashierInvoicesPage.createError"),
          language
        )
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay cashier-create-invoice-overlay"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      style={{ zIndex: 1060 }}
    >
      <div
        className="admin-modal-content delivery-order-form-modal-content cashier-form-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="admin-modal-header">
          <div>
            <h3>{t("cashierInvoicesPage.createTitle")}</h3>
            <span className="admin-modal-subtitle">
              {t("cashierInvoicesPage.createSubtitle")}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("offlineInvoicesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="admin-modal-body">
            {submitError && (
              <div className="cashier-form-banner-error" role="alert">
                {submitError}
              </div>
            )}

            {productsError && (
              <div className="cashier-form-banner-error" role="alert">
                {productsError}
              </div>
            )}

            {/* 1. Invoice Type Selector (Offline Direct Sale vs Delivery) */}
            <div className="cashier-form-section">
              <h4 className="cashier-form-section-title">
                <FiFileText size={16} />
                <span>{t("cashierInvoicesPage.invoiceTypeSection")}</span>
              </h4>

              <div
                className="cashier-invoice-type-grid"
                role="radiogroup"
                aria-label={t("cashierInvoicesPage.invoiceTypeSection")}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={!isDelivery}
                  className={`cashier-invoice-type-option ${
                    !isDelivery ? "is-active" : ""
                  }`}
                  onClick={() => handleInvoiceTypeChange("offline")}
                  disabled={submitting}
                >
                  <span className="cashier-invoice-type-icon">
                    <FiShoppingBag size={18} />
                  </span>
                  <span className="cashier-invoice-type-text">
                    <strong>{t("cashierInvoicesPage.directSaleTitle")}</strong>
                    <span>{t("cashierInvoicesPage.directSaleHint")}</span>
                  </span>
                  <span
                    className={`cashier-invoice-type-radio ${
                      !isDelivery ? "is-checked" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={isDelivery}
                  className={`cashier-invoice-type-option ${
                    isDelivery ? "is-active" : ""
                  }`}
                  onClick={() => handleInvoiceTypeChange("delivery")}
                  disabled={submitting}
                >
                  <span className="cashier-invoice-type-icon">
                    <FiTruck size={18} />
                  </span>
                  <span className="cashier-invoice-type-text">
                    <strong>
                      {t("cashierInvoicesPage.deliverySaleTitle")}
                    </strong>
                    <span>{t("cashierInvoicesPage.deliverySaleHint")}</span>
                  </span>
                  <span
                    className={`cashier-invoice-type-radio ${
                      isDelivery ? "is-checked" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {isDelivery ? (
              <CashierDeliveryInvoicePanel
                token={token}
                language={language}
                t={t}
                isRTL={isRTL}
                disabled={submitting || isConfirmDeliveryIssueOpen}
                onDetailsChange={handleDeliveryDetailsChange}
              />
            ) : (
              <>
                {/* 2. Customer Info (Offline Direct Sale: Name required, Phone optional, No delivery fields) */}
                <div className="cashier-form-section">
                  <h4 className="cashier-form-section-title">
                    <FiUser size={16} />
                    <span>{t("cashierInvoicesPage.customerInfoSection")}</span>
                  </h4>

                  <div className="cashier-form-grid-two">
                    <div className="admin-form-group">
                      <label
                        className="admin-form-label"
                        htmlFor="cashier-customer-name"
                      >
                        {t("offlineInvoicesPage.customerName")}{" "}
                        <span className="req">*</span>
                      </label>
                      <input
                        id="cashier-customer-name"
                        type="text"
                        className={`admin-form-input ${
                          errors.customer_name ? "has-error" : ""
                        }`}
                        placeholder={t(
                          "cashierInvoicesPage.customerNamePlaceholder"
                        )}
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          clearFieldError("customer_name");
                        }}
                        disabled={submitting}
                      />
                      {errors.customer_name && (
                        <span className="form-field-error">
                          {errors.customer_name}
                        </span>
                      )}
                    </div>

                    <div className="admin-form-group">
                      <label
                        className="admin-form-label"
                        htmlFor="cashier-customer-phone"
                      >
                        {t("offlineInvoicesPage.customerPhone")}{" "}
                        <span className="cashier-optional-hint">
                          {t("cashierInvoicesPage.customerPhoneOptionalHint")}
                        </span>
                      </label>
                      <input
                        id="cashier-customer-phone"
                        type="text"
                        dir={isRTL ? "rtl" : "ltr"}
                        className={`admin-form-input ${
                          errors.customer_phone ? "has-error" : ""
                        }`}
                        placeholder={t(
                          "cashierInvoicesPage.customerPhonePlaceholder"
                        )}
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(e.target.value);
                          clearFieldError("customer_phone");
                        }}
                        disabled={submitting}
                      />
                      {errors.customer_phone && (
                        <span className="form-field-error">
                          {errors.customer_phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

            {/* 3. Invoice Items */}
            <div className="cashier-form-section">
              <CashierBarcodeSearchBar
                heading={
                  <h4 className="cashier-form-section-title">
                    <FiPackage size={16} />
                    <span>
                      {t("offlineInvoicesPage.itemsSection")} ({items.length})
                    </span>
                  </h4>
                }
                addButton={
                  <button
                    type="button"
                    className="cashier-add-product-btn"
                    onClick={handleAddItem}
                    disabled={submitting}
                  >
                    <FiPlus size={14} />
                    <span>{t("cashierInvoicesPage.addProductBtn")}</span>
                  </button>
                }
                products={products}
                loading={loadingProducts}
                disabled={submitting}
                isRTL={isRTL}
                placeholder={t("cashierInvoicesPage.productsSearchPlaceholder")}
                searchBtnLabel={t("cashierInvoicesPage.searchBtnLabel")}
                clearSearchLabel={t("cashierInvoicesPage.clearSearchLabel")}
                noMatchingText={t("cashierInvoicesPage.noMatchingProducts")}
                barcodeNotFoundTemplate={t(
                  "cashierInvoicesPage.barcodeNotFound"
                )}
                getOptionMeta={getInvoiceOptionMeta}
                onSelectProduct={handleBarcodeSelectProduct}
              />

              {errors.items && (
                <span className="form-field-error">{errors.items}</span>
              )}

              <div className="cashier-invoice-items-list">
                {items.map((item, idx) => {
                  const summaryRow = previewSummary.lineSummaries[idx] || {};
                  const currentPid = item.product_id
                    ? String(item.product_id)
                    : "";
                  const selectedProd = currentPid
                    ? productsById[currentPid] || item.productFallback
                    : null;
                  const stockInfo = selectedProd
                    ? getRemainingAvailableQuantity({
                        product: selectedProd,
                        items,
                        excludeIndex: idx,
                      })
                    : null;
                  const maxForRow =
                    stockInfo?.hasKnownStock &&
                    stockInfo?.remainingQuantity !== null
                      ? stockInfo.remainingQuantity
                      : null;

                  // Track quantities already entered on OTHER rows so selector shows live stock
                  const allocatedByOtherRows = {};
                  items.forEach((otherIt, otherIdx) => {
                    if (otherIdx === idx || !otherIt?.product_id) return;
                    const key = String(otherIt.product_id);
                    const q = Math.max(0, Number(otherIt.quantity) || 0);
                    allocatedByOtherRows[key] =
                      (allocatedByOtherRows[key] || 0) + q;
                  });

                  const numericQty = Number(item.quantity);
                  const validQty =
                    Number.isInteger(numericQty) && numericQty > 0
                      ? numericQty
                      : 0;
                  const remainingAfterQty =
                    maxForRow !== null
                      ? Math.max(0, maxForRow - validQty)
                      : null;
                  const isAtMaxStock =
                    Boolean(selectedProd) &&
                    maxForRow !== null &&
                    maxForRow > 0 &&
                    validQty >= maxForRow;

                  return (
                    <div
                      key={item._rowKey || `${idx}-${currentPid}`}
                      className="cashier-invoice-item-card"
                    >
                      <div className="cashier-invoice-item-controls">
                        <div className="admin-form-group">
                          <label className="admin-form-label">
                            {t("offlineInvoicesPage.productName")}{" "}
                            <span className="req">*</span>
                          </label>
                          <CashierProductSelector
                            products={products}
                            selectedProductId={currentPid}
                            selectedProductFallback={item.productFallback}
                            currentRowQuantity={validQty}
                            allocatedByOtherRows={allocatedByOtherRows}
                            disabled={submitting}
                            loading={loadingProducts}
                            hasError={Boolean(
                              errors[`items.${idx}.product_id`]
                            )}
                            currency={currency}
                            isRTL={isRTL}
                            t={t}
                            onSelect={(nextPid, prodObj) =>
                              handleItemProductChange(idx, nextPid, prodObj)
                            }
                          />
                          {errors[`items.${idx}.product_id`] && (
                            <span className="form-field-error">
                              {errors[`items.${idx}.product_id`]}
                            </span>
                          )}
                        </div>

                        <div className="admin-form-group">
                          <label className="admin-form-label">
                            {t("offlineInvoicesPage.quantity")}{" "}
                            <span className="req">*</span>
                          </label>
                          <div className="cashier-qty-stepper">
                            <button
                              type="button"
                              className="cashier-qty-step-btn"
                              onClick={() =>
                                handleItemQuantityChange(
                                  idx,
                                  Math.max(1, validQty - 1)
                                )
                              }
                              disabled={submitting || !selectedProd || validQty <= 1}
                              aria-label={t("cashierInvoicesPage.decreaseQtyAria")}
                            >
                              <FiMinus size={14} />
                            </button>
                            <input
                              type="number"
                              min="1"
                              max={
                                maxForRow !== null && maxForRow > 0
                                  ? maxForRow
                                  : undefined
                              }
                              step="1"
                              className={`admin-form-input cashier-qty-stepper-input ${
                                errors[`items.${idx}.quantity`] ? "has-error" : ""
                              }`}
                              value={item.quantity}
                              onChange={(e) =>
                                handleItemQuantityChange(idx, e.target.value)
                              }
                              disabled={submitting}
                            />
                            <button
                              type="button"
                              className="cashier-qty-step-btn"
                              onClick={() =>
                                handleItemQuantityChange(idx, validQty + 1)
                              }
                              disabled={
                                submitting ||
                                !selectedProd ||
                                (maxForRow !== null && validQty >= maxForRow)
                              }
                              aria-label={t("cashierInvoicesPage.increaseQtyAria")}
                            >
                              <FiPlus size={14} />
                            </button>
                          </div>
                          {errors[`items.${idx}.quantity`] ? (
                            <span className="form-field-error">
                              {errors[`items.${idx}.quantity`]}
                            </span>
                          ) : (
                            isAtMaxStock && (
                              <span className="cashier-max-stock-hint">
                                {t("cashierInvoicesPage.maxStockReachedHint")}
                              </span>
                            )
                          )}
                        </div>

                        <button
                          type="button"
                          className="cashier-remove-item-btn"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={items.length <= 1 || submitting}
                          title={t("cashierInvoicesPage.removeProductBtn")}
                          aria-label={t("cashierInvoicesPage.removeProductBtn")}
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>

                      {selectedProd && (
                        <div className="cashier-item-meta-strip">
                          <span>
                            {t("offlineInvoicesPage.productName")}:{" "}
                            <strong>
                              {getLocalizedCatalogProductName(
                                selectedProd,
                                isRTL
                              )}
                            </strong>
                          </span>
                          <span>
                            {t("offlineInvoicesPage.barcode")}:{" "}
                            <strong dir="ltr">
                              {summaryRow.barcode || "—"}
                            </strong>
                          </span>
                          {stockInfo?.hasKnownStock &&
                            stockInfo?.totalAvailable !== null && (
                              <>
                                <span>
                                  {t("cashierInvoicesPage.availableQtyLabel")}:{" "}
                                  <span
                                    className={`cashier-stock-pill ${
                                      stockInfo.isSelectable
                                        ? "in-stock"
                                        : "out-of-stock"
                                    }`}
                                  >
                                    {stockInfo.totalAvailable}
                                  </span>
                                </span>
                                <span>
                                  {t("cashierInvoicesPage.remainingLabel")}:{" "}
                                  <strong
                                    className={
                                      remainingAfterQty === 0
                                        ? "cashier-remaining-zero"
                                        : ""
                                    }
                                  >
                                    {remainingAfterQty}
                                  </strong>
                                </span>
                              </>
                            )}
                          <span>
                            {t("cashierInvoicesPage.priceLabel")}:{" "}
                            <strong>
                              {formatInvoiceMoney(
                                summaryRow.unitPrice,
                                currency
                              )}
                            </strong>
                          </span>
                          <span>
                            {t("offlineInvoicesPage.quantity")}:{" "}
                            <strong>{summaryRow.quantity || 0}</strong>
                          </span>
                          <span>
                            {t("offlineInvoicesPage.lineTotal")}:{" "}
                            <strong>
                              {formatInvoiceMoney(
                                summaryRow.lineTotal,
                                currency
                              )}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Discount & Notes */}
            <div className="cashier-form-section">
              <h4 className="cashier-form-section-title">
                <FiDollarSign size={16} />
                <span>{t("cashierInvoicesPage.discountAndNotesSection")}</span>
              </h4>

              <div className="cashier-form-grid-two">
                <div className="admin-form-group">
                  <label
                    className="admin-form-label"
                    htmlFor="cashier-discount-type"
                  >
                    {t("offlineInvoicesPage.discountType")}
                  </label>
                  <select
                    id="cashier-discount-type"
                    className={`admin-form-input ${
                      errors.discount_type ? "has-error" : ""
                    }`}
                    value={discountType}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDiscountType(next);
                      if (!next) {
                        setDiscountValue("0");
                      }
                      clearFieldError("discount_type");
                      clearFieldError("discount_value");
                    }}
                    disabled={submitting}
                  >
                    <option value="">
                      {t("offlineInvoicesPage.discountNone")}
                    </option>
                    <option value="percentage">
                      {t("offlineInvoicesPage.discountPercentage")}
                    </option>
                    <option value="fixed">
                      {t("offlineInvoicesPage.discountFixed")}
                    </option>
                  </select>
                </div>

                <div className="admin-form-group">
                  <label
                    className="admin-form-label"
                    htmlFor="cashier-discount-value"
                  >
                    {t("offlineInvoicesPage.discountValue")}
                  </label>
                  <input
                    id="cashier-discount-value"
                    type="number"
                    min="0"
                    max={
                      normalizeDiscountType(discountType) === "percentage"
                        ? "100"
                        : undefined
                    }
                    step="0.01"
                    className={`admin-form-input ${
                      errors.discount_value ? "has-error" : ""
                    }`}
                    value={discountValue}
                    onChange={(e) => {
                      setDiscountValue(e.target.value);
                      clearFieldError("discount_value");
                    }}
                    disabled={
                      submitting || !normalizeDiscountType(discountType)
                    }
                  />
                  {errors.discount_value && (
                    <span className="form-field-error">
                      {errors.discount_value}
                    </span>
                  )}
                </div>
              </div>

              <div className="admin-form-group">
                <label
                  className="admin-form-label"
                  htmlFor="cashier-invoice-notes"
                >
                  {t("offlineInvoicesPage.notes")}
                </label>
                <textarea
                  id="cashier-invoice-notes"
                  className={`admin-form-input ${
                    errors.notes ? "has-error" : ""
                  }`}
                  placeholder={t("cashierInvoicesPage.notesPlaceholder")}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    clearFieldError("notes");
                  }}
                  disabled={submitting}
                />
                {errors.notes && (
                  <span className="form-field-error">{errors.notes}</span>
                )}
              </div>
            </div>

            {/* 5. Live Estimated Summary */}
            <div className="cashier-summary-box">
              <div className="cashier-summary-row">
                <span>{t("offlineInvoicesPage.subtotal")}</span>
                <strong>
                  {formatInvoiceMoney(previewSummary.subtotal, currency)}
                </strong>
              </div>
              <div className="cashier-summary-row">
                <span>{t("offlineInvoicesPage.discountAmount")}</span>
                <strong>
                  {formatInvoiceMoney(previewSummary.discountAmount, currency)}
                </strong>
              </div>
              <div className="cashier-summary-row total-row">
                <span>{t("cashierInvoicesPage.estimatedTotal")}</span>
                <strong>
                  {formatInvoiceMoney(previewSummary.estimatedTotal, currency)}
                </strong>
              </div>
              <p className="cashier-summary-note">
                {t("cashierInvoicesPage.backendAuthoritativeNote")}
              </p>
            </div>
              </>
            )}
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={submitting || isConfirmDeliveryIssueOpen}
            >
              {t("cashierInvoicesPage.cancel")}
            </button>
            <button
              type="submit"
              className="form-submit-btn"
              disabled={
                submitting ||
                isConfirmDeliveryIssueOpen ||
                (isDelivery &&
                  (loadingDeliveryDetails ||
                    !selectedDeliveryOrder ||
                    !canIssueDeliveryOrderInvoice(selectedDeliveryOrder)))
              }
            >
              <FiCheck size={16} />
              <span>
                {isDelivery
                  ? t("cashierInvoicesPage.issueDeliveryInvoiceBtn")
                  : submitting
                  ? t("cashierInvoicesPage.creatingInvoice")
                  : t("cashierInvoicesPage.saveDirectInvoice")}
              </span>
            </button>
          </div>
        </form>
      </div>

      {isConfirmDeliveryIssueOpen && selectedDeliveryOrder && (
        <IssueDeliveryInvoiceModal
          order={selectedDeliveryOrder}
          isOpen={isConfirmDeliveryIssueOpen}
          onClose={() => setIsConfirmDeliveryIssueOpen(false)}
          onSuccess={(issuedInvoice) => {
            setIsConfirmDeliveryIssueOpen(false);
            onSuccess(issuedInvoice, "delivery");
          }}
          token={token}
          language={language}
        />
      )}
    </div>,
    document.body
  );
}
