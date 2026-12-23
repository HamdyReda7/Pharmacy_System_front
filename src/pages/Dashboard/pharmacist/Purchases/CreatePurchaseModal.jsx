import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiPackage, FiPlus, FiSearch, FiTrash2, FiX } from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import { pharmacistPurchaseService } from "../../../../services/pharmacistPurchaseService";
import CashierToast from "../../cashier/components/CashierToast";
import {
  appendPurchaseProductRow,
  buildPharmacistPurchasePayload,
  filterActivePurchaseProducts,
  filterPurchaseProducts,
  findPurchaseProductByExactBarcode,
  getPurchaseProductLocalizedNames,
  getPurchaseProductOptionLabel,
  getTodayDateStr,
  getTomorrowDateStr,
  hasLongerBarcodePrefixMatch,
  isBarcodeLookupCandidate,
  validatePharmacistPurchaseDraft,
} from "./pharmacistPurchaseHelpers";

let nextRowCounter = 1;
const createEmptyItem = () => ({
  _rowKey: `pur-row-${nextRowCounter++}`,
  product_id: "",
  quantity: 1,
  batch_number: "",
  expiry_date: "",
});

export default function CreatePurchaseModal({
  isOpen,
  onClose,
  onSuccess,
  token,
  language,
}) {
  const { t } = useTranslation();
  const modalRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchWrapperRef = useRef(null);
  const latestSearchRef = useRef("");
  const barcodeTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);
  const scanBurstRef = useRef({ count: 0, lastAt: 0 });
  const productsRef = useRef([]);
  const tRef = useRef(t);
  const isRTL = language === "ar";

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [suppliersError, setSuppliersError] = useState("");

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [isSearchResultsOpen, setIsSearchResultsOpen] = useState(false);
  const [barcodeFeedback, setBarcodeFeedback] = useState(null);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  const [supplierId, setSupplierId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(getTodayDateStr());
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([createEmptyItem()]);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !token) return undefined;

    let ignore = false;
    Promise.resolve().then(() => {
      if (ignore) return;
      setSupplierId("");
      setPurchaseDate(getTodayDateStr());
      setSupplierInvoiceNumber("");
      setNotes("");
      setItems([createEmptyItem()]);
      latestSearchRef.current = "";
      scanBurstRef.current = { count: 0, lastAt: 0 };
      if (barcodeTimerRef.current) {
        clearTimeout(barcodeTimerRef.current);
        barcodeTimerRef.current = null;
      }
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
      setProductSearch("");
      setIsSearchResultsOpen(false);
      setBarcodeFeedback(null);
      setErrors({});
      setSubmitError("");
      setSuppliersError("");
      setProductsError("");
      setLoadingSuppliers(true);
      setLoadingProducts(true);

      pharmacistPurchaseService
        .getAllSuppliers(token, language)
        .then((list) => {
          if (!ignore) {
            setSuppliers(Array.isArray(list) ? list : []);
          }
        })
        .catch((err) => {
          console.error("Error loading suppliers for purchase creation:", err);
          if (!ignore) {
            setSuppliersError(
              tRef.current("pharmacistPurchasesPage.loadSuppliersError")
            );
          }
        })
        .finally(() => {
          if (!ignore) {
            setLoadingSuppliers(false);
          }
        });

      pharmacistBatchesService
        .getAllProducts(token, language)
        .then((list) => {
          if (!ignore) {
            setProducts(filterActivePurchaseProducts(list));
          }
        })
        .catch((err) => {
          console.error("Error loading products for purchase creation:", err);
          if (!ignore) {
            setProductsError(
              tRef.current("pharmacistPurchasesPage.loadProductsError")
            );
          }
        })
        .finally(() => {
          if (!ignore) {
            setLoadingProducts(false);
          }
        });
    });

    return () => {
      ignore = true;
      if (barcodeTimerRef.current) {
        clearTimeout(barcodeTimerRef.current);
        barcodeTimerRef.current = null;
      }
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
    };
  }, [isOpen, token, language]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => {
      modalRef.current?.querySelector(".admin-modal-close-btn")?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (isSearchResultsOpen) {
          e.stopPropagation();
          setIsSearchResultsOpen(false);
          searchInputRef.current?.focus();
          return;
        }
        if (!submitting) {
          onClose();
        }
      }
    };

    const handleOutsideClick = (e) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target)
      ) {
        setIsSearchResultsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen, onClose, submitting, isSearchResultsOpen]);

  const filteredProducts = useMemo(
    () => filterPurchaseProducts(products, productSearch),
    [products, productSearch]
  );

  const productsById = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      if (p?.id !== undefined && p?.id !== null) {
        map[String(p.id)] = p;
      }
    });
    return map;
  }, [products]);

  if (!isOpen) return null;

  const tomorrowDate = getTomorrowDateStr();

  const showTimedFeedback = (type, message) => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    setBarcodeFeedback({ type, message });
    feedbackTimerRef.current = setTimeout(() => {
      feedbackTimerRef.current = null;
      setBarcodeFeedback(null);
    }, 3500);
  };

  const focusSearchInput = () => {
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  };

  const addProductAndResetSearch = (product) => {
    if (!product || product.id === undefined || product.id === null) return;

    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }

    latestSearchRef.current = "";
    scanBurstRef.current = { count: 0, lastAt: 0 };
    setProductSearch("");
    setIsSearchResultsOpen(false);

    setItems((prev) =>
      appendPurchaseProductRow(prev, product.id, createEmptyItem)
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next.items;
      delete next["items.0.product_id"];
      return next;
    });

    const { primaryName } = getPurchaseProductLocalizedNames(product, isRTL);
    showTimedFeedback(
      "success",
      t("pharmacistPurchasesPage.productAddedNotice").replace(
        "{name}",
        primaryName
      )
    );
    focusSearchInput();
  };

  const reportBarcodeNotFound = (rawCode) => {
    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }
    scanBurstRef.current = { count: 0, lastAt: 0 };
    setIsSearchResultsOpen(true);
    showTimedFeedback(
      "error",
      t("pharmacistPurchasesPage.barcodeNotFound").replace(
        "{barcode}",
        String(rawCode || "").trim()
      )
    );
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select?.();
    });
  };

  const handleSearchInputChange = (e) => {
    const nextVal = e.target.value;
    const now = Date.now();
    const isPaste = e.nativeEvent?.inputType === "insertFromPaste";
    const prevLen = latestSearchRef.current.length;

    latestSearchRef.current = nextVal;
    setProductSearch(nextVal);
    if (barcodeFeedback) {
      setBarcodeFeedback(null);
    }

    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }

    const trimmed = nextVal.trim();
    if (!trimmed) {
      scanBurstRef.current = { count: 0, lastAt: 0 };
      setIsSearchResultsOpen(false);
      return;
    }

    setIsSearchResultsOpen(true);

    const delta = now - scanBurstRef.current.lastAt;
    if (
      nextVal.length > prevLen &&
      scanBurstRef.current.lastAt > 0 &&
      delta < 65
    ) {
      scanBurstRef.current = {
        count: scanBurstRef.current.count + 1,
        lastAt: now,
      };
    } else {
      scanBurstRef.current = {
        count: isPaste ? trimmed.length : 1,
        lastAt: now,
      };
    }

    const isScannerBurst = scanBurstRef.current.count >= 3 || isPaste;
    const settleDelay = isScannerBurst ? 90 : 180;

    barcodeTimerRef.current = setTimeout(() => {
      barcodeTimerRef.current = null;
      const activeValue = latestSearchRef.current;
      if (!activeValue || !activeValue.trim()) return;

      const exactMatch = findPurchaseProductByExactBarcode(
        productsRef.current,
        activeValue
      );
      if (exactMatch) {
        addProductAndResetSearch(exactMatch);
        return;
      }

      if (
        isScannerBurst &&
        activeValue.trim().length >= 4 &&
        !hasLongerBarcodePrefixMatch(productsRef.current, activeValue)
      ) {
        reportBarcodeNotFound(activeValue);
      }
    }, settleDelay);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;

    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }

    const rawCode = latestSearchRef.current;
    if (!rawCode || !rawCode.trim()) return;

    const exactMatch = findPurchaseProductByExactBarcode(
      productsRef.current,
      rawCode
    );
    if (exactMatch) {
      addProductAndResetSearch(exactMatch);
      return;
    }

    const matchingCount = filterPurchaseProducts(
      productsRef.current,
      rawCode
    ).length;
    if (isBarcodeLookupCandidate(rawCode, matchingCount)) {
      reportBarcodeNotFound(rawCode);
    } else {
      setIsSearchResultsOpen(true);
    }
  };

  const handleSearchButtonClick = () => {
    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }

    const rawCode = latestSearchRef.current;
    if (!rawCode || !rawCode.trim()) {
      setIsSearchResultsOpen(false);
      focusSearchInput();
      return;
    }

    const exactMatch = findPurchaseProductByExactBarcode(
      productsRef.current,
      rawCode
    );
    if (exactMatch) {
      addProductAndResetSearch(exactMatch);
      return;
    }

    const matchingCount = filterPurchaseProducts(
      productsRef.current,
      rawCode
    ).length;
    if (isBarcodeLookupCandidate(rawCode, matchingCount)) {
      reportBarcodeNotFound(rawCode);
    } else {
      setIsSearchResultsOpen(true);
      focusSearchInput();
    }
  };

  const handleClearSearch = () => {
    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }
    latestSearchRef.current = "";
    scanBurstRef.current = { count: 0, lastAt: 0 };
    setProductSearch("");
    setIsSearchResultsOpen(false);
    setBarcodeFeedback(null);
    focusSearchInput();
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
    setErrors((prev) => {
      if (!prev.items) return prev;
      const next = { ...prev };
      delete next.items;
      return next;
    });
  };

  const handleRemoveItem = (index) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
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

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`items.${index}.${field}`];
      delete next.items;
      return next;
    });
  };

  const validate = () => {
    const errorCodes = validatePharmacistPurchaseDraft({
      supplierId,
      purchaseDate,
      items,
      todayStr: getTodayDateStr(),
    });
    const nextErrors = {};
    Object.entries(errorCodes).forEach(([field, code]) => {
      nextErrors[field] = t(`pharmacistPurchasesPage.validation.${code}`);
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError("");
    if (!validate()) return;

    const payload = buildPharmacistPurchasePayload({
      supplierId,
      purchaseDate,
      supplierInvoiceNumber,
      notes,
      items,
    });

    setSubmitting(true);
    try {
      await pharmacistPurchaseService.createPurchase(payload, token, language);
      onSuccess();
    } catch (err) {
      console.error("Error creating purchase invoice:", err);
      const apiErrors = err.response?.data?.errors;
      if (apiErrors && typeof apiErrors === "object") {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
        });
        setErrors(mapped);
      }
      setSubmitError(
        err.response?.data?.message ||
          t("pharmacistPurchasesPage.createError")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="admin-modal-content purchase-create-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="admin-modal-header">
          <div className="admin-modal-header-info">
            <h3>{t("pharmacistPurchasesPage.createTitle")}</h3>
            <span className="admin-modal-subtitle">
              {t("pharmacistPurchasesPage.createSubtitle")}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("pharmacistPurchasesPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="admin-modal-body">
            {submitError && (
              <div className="form-general-error" role="alert">
                {submitError}
              </div>
            )}

            {suppliersError && (
              <div className="form-general-error" role="alert">
                {suppliersError}
              </div>
            )}

            {productsError && (
              <div className="form-general-error" role="alert">
                {productsError}
              </div>
            )}

            <div className="form-grid-two-columns">
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="purchase-supplier">
                  {t("pharmacistPurchasesPage.supplierLabel")} *
                </label>
                <select
                  id="purchase-supplier"
                  className={`admin-form-input ${
                    errors.supplier_id ? "has-error" : ""
                  }`}
                  value={supplierId}
                  onChange={(e) => {
                    setSupplierId(e.target.value);
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.supplier_id;
                      return next;
                    });
                  }}
                  disabled={loadingSuppliers || submitting}
                >
                  <option value="">
                    {loadingSuppliers
                      ? t("pharmacistPurchasesPage.loadingSuppliers")
                      : suppliers.length === 0
                      ? t("pharmacistPurchasesPage.noSuppliersAvailable")
                      : t("pharmacistPurchasesPage.selectSupplier")}
                  </option>
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.name}
                      {sup.phone ? ` — ${sup.phone}` : ""}
                    </option>
                  ))}
                </select>
                {errors.supplier_id && (
                  <span className="form-field-error">{errors.supplier_id}</span>
                )}
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="purchase-date">
                  {t("pharmacistPurchasesPage.purchaseDateLabel")} *
                </label>
                <input
                  id="purchase-date"
                  type="date"
                  className={`admin-form-input ${
                    errors.purchase_date ? "has-error" : ""
                  }`}
                  value={purchaseDate}
                  onChange={(e) => {
                    setPurchaseDate(e.target.value);
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.purchase_date;
                      return next;
                    });
                  }}
                  disabled={submitting}
                />
                {errors.purchase_date && (
                  <span className="form-field-error">
                    {errors.purchase_date}
                  </span>
                )}
              </div>

              <div className="admin-form-group">
                <label
                  className="admin-form-label"
                  htmlFor="supplier-invoice-number"
                >
                  {t("pharmacistPurchasesPage.supplierInvoiceLabel")}
                </label>
                <input
                  id="supplier-invoice-number"
                  type="text"
                  className={`admin-form-input ${
                    errors.supplier_invoice_number ? "has-error" : ""
                  }`}
                  placeholder={t(
                    "pharmacistPurchasesPage.supplierInvoicePlaceholder"
                  )}
                  value={supplierInvoiceNumber}
                  onChange={(e) => {
                    setSupplierInvoiceNumber(e.target.value);
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.supplier_invoice_number;
                      return next;
                    });
                  }}
                  disabled={submitting}
                />
                {errors.supplier_invoice_number && (
                  <span className="form-field-error">
                    {errors.supplier_invoice_number}
                  </span>
                )}
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="purchase-notes">
                  {t("pharmacistPurchasesPage.notesLabel")}
                </label>
                <input
                  id="purchase-notes"
                  type="text"
                  className="admin-form-input"
                  placeholder={t("pharmacistPurchasesPage.notesPlaceholder")}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="purchase-create-items-section">
              <div className="purchase-create-items-top-bar">
                <div className="purchase-create-items-heading-group">
                  <h4 className="purchase-create-items-title">
                    <FiPackage size={16} />
                    <span>
                      {t("pharmacistPurchasesPage.itemsHeader")} ({items.length})
                    </span>
                  </h4>

                  <button
                    type="button"
                    className="purchase-add-item-btn"
                    onClick={handleAddItem}
                    disabled={submitting}
                  >
                    <FiPlus size={14} />
                    <span>{t("pharmacistPurchasesPage.addItemBtn")}</span>
                  </button>
                </div>

                <div className="purchase-create-items-toast-slot">
                  <CashierToast toast={barcodeFeedback} isRTL={isRTL} />
                </div>
              </div>

              <div className="purchase-create-items-search-row">
                <div
                  className="purchase-product-search-wrapper"
                  ref={searchWrapperRef}
                >
                    <div className="purchase-product-filter-box">
                      <input
                        ref={searchInputRef}
                        type="text"
                        className="purchase-product-search-input"
                        value={productSearch}
                        onChange={handleSearchInputChange}
                        onKeyDown={handleSearchKeyDown}
                        onFocus={() => {
                          if (productSearch.trim()) {
                            setIsSearchResultsOpen(true);
                          }
                        }}
                        placeholder={t(
                          "pharmacistPurchasesPage.productsSearchPlaceholder"
                        )}
                        aria-label={t(
                          "pharmacistPurchasesPage.productsSearchPlaceholder"
                        )}
                        autoComplete="off"
                        disabled={loadingProducts || submitting}
                      />

                      {productSearch.length > 0 && !submitting && (
                        <button
                          type="button"
                          className="purchase-product-clear-btn"
                          onClick={handleClearSearch}
                          aria-label={t(
                            "pharmacistPurchasesPage.clearSearchLabel"
                          )}
                          title={t("pharmacistPurchasesPage.clearSearchLabel")}
                        >
                          <FiX size={14} />
                        </button>
                      )}

                      <button
                        type="button"
                        className="purchase-product-search-btn"
                        onClick={handleSearchButtonClick}
                        disabled={loadingProducts || submitting}
                        aria-label={t(
                          "pharmacistPurchasesPage.searchBtnLabel"
                        )}
                        title={t("pharmacistPurchasesPage.searchBtnLabel")}
                      >
                        <FiSearch size={15} />
                      </button>
                    </div>

                    {isSearchResultsOpen &&
                      productSearch.trim().length > 0 &&
                      !loadingProducts && (
                        <div
                          className="purchase-product-search-dropdown"
                          role="listbox"
                          aria-label={t(
                            "pharmacistPurchasesPage.productsSearchPlaceholder"
                          )}
                        >
                          {filteredProducts.length === 0 ? (
                            <div className="purchase-product-search-empty">
                              {t("pharmacistPurchasesPage.noMatchingProducts")}
                            </div>
                          ) : (
                            filteredProducts.map((prod) => {
                              const { primaryName, secondaryName } =
                                getPurchaseProductLocalizedNames(prod, isRTL);
                              const categoryName = prod.category
                                ? isRTL
                                  ? prod.category.name_ar ||
                                    prod.category.name_en ||
                                    prod.category.name
                                  : prod.category.name_en ||
                                    prod.category.name_ar ||
                                    prod.category.name
                                : "";
                              const metaParts = [
                                prod.strength,
                                prod.manufacturer,
                                categoryName,
                              ].filter(Boolean);

                              return (
                                <button
                                  key={prod.id}
                                  type="button"
                                  role="option"
                                  aria-selected={false}
                                  className="purchase-product-search-option"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => addProductAndResetSearch(prod)}
                                >
                                  <div className="purchase-search-option-main">
                                    <span className="purchase-search-option-name">
                                      {primaryName}
                                    </span>
                                    {secondaryName && (
                                      <span className="purchase-search-option-subname">
                                        {secondaryName}
                                      </span>
                                    )}
                                    {(prod.barcode || metaParts.length > 0) && (
                                      <div className="purchase-search-option-meta">
                                        {prod.barcode && (
                                          <span
                                            className="purchase-search-option-barcode"
                                            dir="ltr"
                                          >
                                            {prod.barcode}
                                          </span>
                                        )}
                                        {metaParts.length > 0 && (
                                          <span className="purchase-search-option-extra">
                                            {metaParts.join(" · ")}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  <span className="purchase-search-option-add">
                                    <FiPlus size={13} />
                                    <span>
                                      {t(
                                        "pharmacistPurchasesPage.addThisProduct"
                                      )}
                                    </span>
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                  </div>
              </div>

              {errors.items && (
                <span className="form-field-error">{errors.items}</span>
              )}

              <div className="purchase-create-items-list">
                {items.map((item, idx) => {
                  const selectedProd = item.product_id
                    ? productsById[String(item.product_id)] || null
                    : null;
                  const rowOptions =
                    selectedProd &&
                    !products.some(
                      (p) => String(p.id) === String(selectedProd.id)
                    )
                      ? [selectedProd, ...products]
                      : products;

                  return (
                    <div
                      key={item._rowKey}
                      className="purchase-create-item-row"
                    >
                      <div className="admin-form-group" style={{ margin: 0 }}>
                        <label className="admin-form-label">
                          {t("pharmacistPurchasesPage.productName")} *
                        </label>
                        <select
                          className={`admin-form-input ${
                            errors[`items.${idx}.product_id`] ? "has-error" : ""
                          }`}
                          value={item.product_id}
                          onChange={(e) =>
                            handleItemChange(idx, "product_id", e.target.value)
                          }
                          disabled={loadingProducts || submitting}
                        >
                          <option value="">
                            {loadingProducts
                              ? t("pharmacistPurchasesPage.loadingProducts")
                              : products.length === 0
                              ? t("pharmacistPurchasesPage.noProductsAvailable")
                              : t(
                                  "pharmacistPurchasesPage.productSelectPlaceholder"
                                )}
                          </option>
                          {rowOptions.map((prod) => (
                            <option key={prod.id} value={prod.id}>
                              {getPurchaseProductOptionLabel(prod, isRTL)}
                            </option>
                          ))}
                        </select>
                        {errors[`items.${idx}.product_id`] && (
                          <span className="form-field-error">
                            {errors[`items.${idx}.product_id`]}
                          </span>
                        )}
                      </div>

                      <div className="admin-form-group" style={{ margin: 0 }}>
                        <label className="admin-form-label">
                          {t("pharmacistPurchasesPage.quantity")} *
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          className={`admin-form-input ${
                            errors[`items.${idx}.quantity`] ? "has-error" : ""
                          }`}
                          placeholder={t(
                            "pharmacistPurchasesPage.quantityPlaceholder"
                          )}
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(idx, "quantity", e.target.value)
                          }
                          disabled={submitting}
                        />
                        {errors[`items.${idx}.quantity`] && (
                          <span className="form-field-error">
                            {errors[`items.${idx}.quantity`]}
                          </span>
                        )}
                      </div>

                      <div className="admin-form-group" style={{ margin: 0 }}>
                        <label className="admin-form-label">
                          {t("pharmacistPurchasesPage.batchNumber")}
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          dir="ltr"
                          className={`admin-form-input ${
                            errors[`items.${idx}.batch_number`]
                              ? "has-error"
                              : ""
                          }`}
                          placeholder={t(
                            "pharmacistPurchasesPage.batchNumberPlaceholder"
                          )}
                          value={item.batch_number}
                          onChange={(e) =>
                            handleItemChange(
                              idx,
                              "batch_number",
                              e.target.value
                            )
                          }
                          disabled={submitting}
                        />
                        {errors[`items.${idx}.batch_number`] && (
                          <span className="form-field-error">
                            {errors[`items.${idx}.batch_number`]}
                          </span>
                        )}
                      </div>

                      <div className="admin-form-group" style={{ margin: 0 }}>
                        <label className="admin-form-label">
                          {t("pharmacistPurchasesPage.expiryDate")}
                        </label>
                        <input
                          type="date"
                          min={tomorrowDate}
                          className={`admin-form-input ${
                            errors[`items.${idx}.expiry_date`]
                              ? "has-error"
                              : ""
                          }`}
                          value={item.expiry_date}
                          onChange={(e) =>
                            handleItemChange(idx, "expiry_date", e.target.value)
                          }
                          disabled={submitting}
                        />
                        {errors[`items.${idx}.expiry_date`] && (
                          <span className="form-field-error">
                            {errors[`items.${idx}.expiry_date`]}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        className="purchase-remove-item-btn"
                        onClick={() => handleRemoveItem(idx)}
                        disabled={items.length <= 1 || submitting}
                        title={t("pharmacistPurchasesPage.removeItemBtn")}
                        aria-label={t("pharmacistPurchasesPage.removeItemBtn")}
                      >
                        <FiTrash2 size={15} />
                      </button>
                    </div>
                  );
                })}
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
              {t("pharmacistPurchasesPage.cancel")}
            </button>
            <button
              type="submit"
              className="form-submit-btn"
              disabled={submitting}
            >
              {submitting
                ? t("pharmacistPurchasesPage.savingPurchase")
                : t("pharmacistPurchasesPage.savePurchase")}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
