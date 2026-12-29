import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiCheck,
  FiFileText,
  FiInfo,
  FiMinus,
  FiPackage,
  FiPlus,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { cashierInvoiceService } from "../../../../services/cashierInvoiceService";
import { cashierSalesReturnService } from "../../../../services/cashierSalesReturnService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import CashierBarcodeSearchBar from "../components/CashierBarcodeSearchBar";
import CashierProductSelector from "../Invoices/CashierProductSelector";
import { getPurchaseProductLocalizedNames } from "../../pharmacist/Purchases/pharmacistPurchaseHelpers";
import {
  applyScannedSalesReturnProduct,
  buildCreateSalesReturnPayload,
  buildSalesReturnCreationSnapshotItems,
  getCashierProductPrice,
  getLocalizedCatalogProductName,
  normalizeCashierProduct,
  saveSalesReturnPriceSnapshot,
} from "./cashierSalesReturnHelpers";
import { formatInvoiceMoney } from "../Invoices/cashierInvoiceHelpers";

let nextSalesReturnRowCounter = 1;
const createEmptyReturnItem = () => ({
  _rowKey: `ret-row-${nextSalesReturnRowCounter++}`,
  product_id: "",
  quantity: 1,
  barcode: "",
  productFallback: null,
});

export default function CreateSalesReturnModal({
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

  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([createEmptyReturnItem()]);
  const [infoNotice, setInfoNotice] = useState("");

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reuse existing Cashier Products endpoint (GET /api/cashier/products) without adding inventory restrictions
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
        console.error("Error loading cashier products for return:", err);
        if (!ignore) {
          setProductsError(
            resolveLocalizedMessage(
              err?.response?.data?.message || err?.message,
              tRef.current("cashierSalesReturnsPage.loadProductsError"),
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

  const returnSummary = useMemo(() => {
    const validIds = new Set();
    let totalQty = 0;
    let totalRefundAmount = 0;

    items.forEach((it) => {
      const pid = it?.product_id ? String(it.product_id) : "";
      const qty = Number(it?.quantity);
      const validQty = Number.isInteger(qty) && qty > 0 ? qty : 0;
      if (pid) validIds.add(pid);
      totalQty += validQty;
      const prod = pid ? productsById[pid] || it?.productFallback : null;
      if (prod && validQty > 0) {
        totalRefundAmount += getCashierProductPrice(prod) * validQty;
      }
    });

    return {
      itemsCount: validIds.size,
      totalReturnedQuantity: totalQty,
      totalRefundAmount,
    };
  }, [items, productsById]);

  const currency = t("orders.currency");

  if (!isOpen) return null;

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const commitItems = (nextItems) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
  };

  const handleAddItem = () => {
    setInfoNotice("");
    commitItems([...itemsRef.current, createEmptyReturnItem()]);
    clearFieldError("items");
  };

  const handleRemoveItem = (index) => {
    if (itemsRef.current.length <= 1) return;
    setInfoNotice("");
    commitItems(itemsRef.current.filter((_, idx) => idx !== index));
    setErrors((prev) => {
      const next = {};
      Object.entries(prev).forEach(([key, val]) => {
        if (!key.startsWith("items.")) next[key] = val;
      });
      return next;
    });
  };

  const handleBarcodeSelectProduct = (product) => {
    const result = applyScannedSalesReturnProduct({
      items: itemsRef.current,
      product,
      createEmptyItemFn: createEmptyReturnItem,
    });
    const { primaryName } = getPurchaseProductLocalizedNames(product, isRTL);

    if (result.status === "added" || result.status === "incremented") {
      setInfoNotice("");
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
          ? t("cashierSalesReturnsPage.productQtyIncrementedNotice")
              .replace("{name}", primaryName)
              .replace("{quantity}", String(result.quantity))
          : t("cashierSalesReturnsPage.productAddedNotice").replace(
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

  const getReturnOptionMeta = (prod) => {
    const existingQty = selectedQtyByProductId[String(prod.id)] || 0;
    const extraParts = [prod.strength, prod.manufacturer].filter(Boolean);
    const actionLabel =
      existingQty > 0
        ? `${t("cashierInvoicesPage.alreadyAddedBadge")} (${existingQty})`
        : t("cashierInvoicesPage.addThisProduct");

    return {
      disabled: false,
      selected: existingQty > 0,
      extraParts,
      badgeText: "",
      badgeClass: "",
      actionLabel,
    };
  };

  const handleItemProductChange = (
    index,
    nextProductId,
    selectedProductObj = null
  ) => {
    setInfoNotice("");
    const currentList = itemsRef.current;
    const pidStr = nextProductId ? String(nextProductId) : "";
    const prod = pidStr
      ? selectedProductObj || productsById[pidStr] || null
      : null;

    // Prevent adding the same product twice: merge quantity into existing row
    const existingIdx = pidStr
      ? currentList.findIndex(
          (it, idx) => idx !== index && String(it.product_id || "") === pidStr
        )
      : -1;

    if (existingIdx !== -1 && prod) {
      const existingQty = Math.max(1, Number(currentList[existingIdx]?.quantity) || 1);
      const currentQty = Math.max(1, Number(currentList[index]?.quantity) || 1);
      const nextMergedQty = existingQty + currentQty;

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
      setInfoNotice(t("cashierSalesReturnsPage.duplicateMergedNotice"));
      return;
    }

    commitItems(
      currentList.map((it, idx) =>
        idx === index
          ? {
              ...it,
              product_id: pidStr,
              barcode: prod?.barcode || "",
              productFallback: prod || null,
            }
          : it
      )
    );
    clearFieldError(`items.${index}.product_id`);
    clearFieldError("items");
  };

  const handleItemQuantityChange = (index, nextQty) => {
    setInfoNotice("");
    commitItems(
      itemsRef.current.map((it, idx) =>
        idx === index ? { ...it, quantity: nextQty } : it
      )
    );

    const rawTrimmed = String(nextQty ?? "").trim();
    const qtyNum = Number(nextQty);
    if (rawTrimmed !== "" && (!Number.isInteger(qtyNum) || qtyNum <= 0)) {
      setErrors((prev) => ({
        ...prev,
        [`items.${index}.quantity`]: t(
          "cashierSalesReturnsPage.validation.quantityPositiveInteger"
        ),
      }));
    } else {
      clearFieldError(`items.${index}.quantity`);
    }
    clearFieldError("items");
  };

  const validate = () => {
    const nextErrors = {};

    if (!Array.isArray(items) || items.length === 0) {
      nextErrors.items = t("cashierSalesReturnsPage.validation.itemsRequired");
    } else {
      items.forEach((item, idx) => {
        const pid = String(item.product_id || "").trim();
        if (!pid) {
          nextErrors[`items.${idx}.product_id`] = t(
            "cashierSalesReturnsPage.validation.productRequired"
          );
        }

        const qty = Number(item.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          nextErrors[`items.${idx}.quantity`] = t(
            "cashierSalesReturnsPage.validation.quantityPositiveInteger"
          );
        }
      });
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || submittingRef.current) return;

    setSubmitError("");
    if (!validate()) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const payload = buildCreateSalesReturnPayload({ notes, items });
      const snapshotItems = buildSalesReturnCreationSnapshotItems({
        items,
        productsById,
      });
      const res = await cashierSalesReturnService.createSalesReturn(
        payload,
        token,
        language
      );
      const createdReturn = res?.data?.data || res?.data || res;
      saveSalesReturnPriceSnapshot(createdReturn, snapshotItems);
      onSuccess(createdReturn);
    } catch (err) {
      console.error("Error creating cashier sales return:", err);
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
          t("cashierSalesReturnsPage.createError"),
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
            <h3>{t("cashierSalesReturnsPage.createTitle")}</h3>
            <span className="admin-modal-subtitle">
              {t("cashierSalesReturnsPage.createSubtitle")}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("salesReturnsPage.close")}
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

            {infoNotice && (
              <div className="cashier-return-info-notice" role="status">
                <FiInfo size={15} />
                <span>{infoNotice}</span>
              </div>
            )}

            {/* 1. Returned Items */}
            <div className="cashier-form-section">
              <CashierBarcodeSearchBar
                heading={
                  <h4 className="cashier-form-section-title">
                    <FiPackage size={16} />
                    <span>
                      {t("cashierSalesReturnsPage.itemsSection")} ({items.length})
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
                    <span>{t("cashierSalesReturnsPage.addProductBtn")}</span>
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
                  "cashierSalesReturnsPage.barcodeNotFound"
                )}
                getOptionMeta={getReturnOptionMeta}
                onSelectProduct={handleBarcodeSelectProduct}
              />

              {errors.items && (
                <span className="form-field-error">{errors.items}</span>
              )}

              <div className="cashier-invoice-items-list">
                {items.map((item, idx) => {
                  const currentPid = item.product_id
                    ? String(item.product_id)
                    : "";
                  const selectedProd = currentPid
                    ? productsById[currentPid] || item.productFallback
                    : null;
                  const numericQty = Number(item.quantity);
                  const validQty =
                    Number.isInteger(numericQty) && numericQty > 0
                      ? numericQty
                      : 0;

                  return (
                    <div
                      key={item._rowKey || `${idx}-${currentPid}`}
                      className="cashier-invoice-item-card"
                    >
                      <div className="cashier-invoice-item-controls">
                        <div className="admin-form-group">
                          <label className="admin-form-label">
                            {t("salesReturnsPage.productName")}{" "}
                            <span className="req">*</span>
                          </label>
                          <CashierProductSelector
                            products={products}
                            selectedProductId={currentPid}
                            selectedProductFallback={item.productFallback}
                            enforceStock={false}
                            disabled={submitting}
                            loading={loadingProducts}
                            hasError={Boolean(
                              errors[`items.${idx}.product_id`]
                            )}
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
                            {t("salesReturnsPage.quantity")}{" "}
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
                              disabled={submitting || validQty <= 1}
                              aria-label={t(
                                "cashierInvoicesPage.decreaseQtyAria"
                              )}
                            >
                              <FiMinus size={14} />
                            </button>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              className={`admin-form-input cashier-qty-stepper-input ${
                                errors[`items.${idx}.quantity`]
                                  ? "has-error"
                                  : ""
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
                              disabled={submitting}
                              aria-label={t(
                                "cashierInvoicesPage.increaseQtyAria"
                              )}
                            >
                              <FiPlus size={14} />
                            </button>
                          </div>
                          {errors[`items.${idx}.quantity`] && (
                            <span className="form-field-error">
                              {errors[`items.${idx}.quantity`]}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          className="cashier-remove-item-btn"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={items.length <= 1 || submitting}
                          title={t("cashierSalesReturnsPage.removeProductBtn")}
                          aria-label={t(
                            "cashierSalesReturnsPage.removeProductBtn"
                          )}
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>

                      {selectedProd && (() => {
                        const unitPrice = getCashierProductPrice(selectedProd);
                        return (
                          <div className="cashier-item-meta-strip">
                            <span>
                              {t("salesReturnsPage.productName")}:{" "}
                              <strong>
                                {getLocalizedCatalogProductName(
                                  selectedProd,
                                  isRTL
                                )}
                              </strong>
                            </span>
                            <span>
                              {t("salesReturnsPage.barcode")}:{" "}
                              <strong dir="ltr">
                                {selectedProd.barcode || item.barcode || "—"}
                              </strong>
                            </span>
                            <span>
                              {t("cashierSalesReturnsPage.unitPriceLabel")}:{" "}
                              <strong>
                                {formatInvoiceMoney(unitPrice, currency)}
                              </strong>
                            </span>
                            <span>
                              {t("salesReturnsPage.quantity")}:{" "}
                              <strong>{validQty}</strong>
                            </span>
                            <span>
                              {t("cashierSalesReturnsPage.lineRefundLabel")}:{" "}
                              <strong>
                                {formatInvoiceMoney(
                                  unitPrice * validQty,
                                  currency
                                )}
                              </strong>
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Notes */}
            <div className="cashier-form-section">
              <h4 className="cashier-form-section-title">
                <FiFileText size={16} />
                <span>{t("cashierSalesReturnsPage.notesSection")}</span>
              </h4>

              <div className="admin-form-group">
                <label
                  className="admin-form-label"
                  htmlFor="cashier-return-notes"
                >
                  {t("cashierSalesReturnsPage.notesLabel")}
                </label>
                <textarea
                  id="cashier-return-notes"
                  className={`admin-form-input ${
                    errors.notes ? "has-error" : ""
                  }`}
                  placeholder={t("cashierSalesReturnsPage.notesPlaceholder")}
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

            {/* 3. Summary */}
            <div className="cashier-summary-box">
              <h4 className="cashier-form-section-title">
                <span>{t("cashierSalesReturnsPage.summaryTitle")}</span>
              </h4>
              <div className="cashier-summary-row">
                <span>{t("salesReturnsPage.itemsCount")}</span>
                <strong>{returnSummary.itemsCount}</strong>
              </div>
              <div className="cashier-summary-row">
                <span>{t("salesReturnsPage.totalReturnedQty")}</span>
                <strong>{returnSummary.totalReturnedQuantity}</strong>
              </div>
              <div className="cashier-summary-row total-row">
                <span>{t("cashierSalesReturnsPage.refundAmountLabel")}</span>
                <strong>
                  {formatInvoiceMoney(returnSummary.totalRefundAmount, currency)}
                </strong>
              </div>
            </div>
          </div>

          <div className="admin-modal-footer">
            <button
              type="button"
              className="form-cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              {t("cashierInvoicesPage.cancel")}
            </button>
            <button
              type="submit"
              className="form-submit-btn"
              disabled={submitting}
            >
              <FiCheck size={16} />
              <span>
                {submitting
                  ? t("cashierSalesReturnsPage.savingReturn")
                  : t("cashierSalesReturnsPage.saveReturnBtn")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
