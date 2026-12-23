import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCheck, FiChevronDown, FiSearch } from "react-icons/fi";
import {
  filterCashierProducts,
  formatInvoiceMoney,
  getCashierProductAvailability,
  getCashierProductPrice,
  getLocalizedCatalogProductName,
} from "./cashierInvoiceHelpers";

export default function CashierProductSelector({
  products = [],
  selectedProductId = "",
  selectedProductFallback = null,
  currentRowQuantity = 0,
  allocatedByOtherRows = {},
  externalSearch = "",
  enforceStock = true,
  disabled = false,
  loading = false,
  hasError = false,
  currency = "",
  isRTL = true,
  t,
  onSelect,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState("");
  const [menuStyle, setMenuStyle] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);

  const selectedProduct = useMemo(() => {
    const pid = String(selectedProductId || "");
    if (!pid) return null;
    return (
      products.find((p) => String(p.id) === pid) ||
      selectedProductFallback ||
      null
    );
  }, [products, selectedProductId, selectedProductFallback]);

  const computeMenuPosition = useCallback(() => {
    if (!triggerRef.current) return null;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight || 768;
    const viewportWidth = window.innerWidth || 1024;
    const spaceBelow = viewportHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const preferredMaxHeight = 340;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      180,
      Math.min(preferredMaxHeight, openUpward ? spaceAbove : spaceBelow)
    );

    const minWidth = Math.max(rect.width, Math.min(500, viewportWidth - 24));
    let left = isRTL ? rect.right - minWidth : rect.left;
    if (left + minWidth > viewportWidth - 12) {
      left = Math.max(12, viewportWidth - minWidth - 12);
    }
    if (left < 12) {
      left = 12;
    }

    return {
      position: "fixed",
      left: `${left}px`,
      width: `${minWidth}px`,
      top: openUpward ? "auto" : `${rect.bottom + 4}px`,
      bottom: openUpward ? `${viewportHeight - rect.top + 4}px` : "auto",
      maxHeight: `${maxHeight}px`,
      zIndex: 1120,
    };
  }, [isRTL]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    const handleOutsideMouseDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => {
      const next = computeMenuPosition();
      if (next) setMenuStyle(next);
    };

    document.addEventListener("mousedown", handleOutsideMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleOutsideMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen, computeMenuPosition]);

  const handleToggle = () => {
    if (disabled || loading) return;
    if (!isOpen) {
      setLocalQuery("");
      setMenuStyle(computeMenuPosition());
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  // Search across the entire loaded catalog (no pagination / progressive slicing)
  const displayedOptions = useMemo(() => {
    let list = Array.isArray(products) ? products : [];
    if (externalSearch && externalSearch.trim()) {
      list = filterCashierProducts(list, externalSearch);
    }
    if (localQuery && localQuery.trim()) {
      list = filterCashierProducts(list, localQuery);
    }
    return list;
  }, [products, externalSearch, localQuery]);

  const selectedAvailability = useMemo(() => {
    if (!enforceStock || !selectedProduct) return null;
    return getCashierProductAvailability(selectedProduct);
  }, [enforceStock, selectedProduct]);

  const triggerRemainingQty = useMemo(() => {
    if (!enforceStock || !selectedProduct || !selectedAvailability) return null;
    if (!selectedAvailability.isSelectable) return 0;
    if (selectedAvailability.availableQuantity === null) return null;

    const pidKey = String(selectedProduct.id);
    const allocatedOther = Number(allocatedByOtherRows[pidKey]) || 0;
    const ownQty = Math.max(0, Number(currentRowQuantity) || 0);
    return Math.max(
      0,
      selectedAvailability.availableQuantity - allocatedOther - ownQty
    );
  }, [
    enforceStock,
    selectedProduct,
    selectedAvailability,
    allocatedByOtherRows,
    currentRowQuantity,
  ]);

  const triggerText = useMemo(() => {
    if (loading) return t("cashierInvoicesPage.loadingProducts");
    if (!selectedProduct) {
      return products.length === 0
        ? t("cashierInvoicesPage.noProductsAvailable")
        : t("cashierInvoicesPage.selectProductPlaceholder");
    }
    const name = getLocalizedCatalogProductName(selectedProduct, isRTL);
    const barcodeText = selectedProduct.barcode
      ? ` [${selectedProduct.barcode}]`
      : "";
    if (!enforceStock) {
      return `${name}${barcodeText}`;
    }
    return `${name}${barcodeText} — ${formatInvoiceMoney(
      getCashierProductPrice(selectedProduct),
      currency
    )}`;
  }, [loading, selectedProduct, products.length, t, isRTL, currency, enforceStock]);

  return (
    <div className="cashier-product-selector" dir={isRTL ? "rtl" : "ltr"}>
      <button
        ref={triggerRef}
        type="button"
        className={`admin-form-input cashier-product-trigger ${
          hasError ? "has-error" : ""
        } ${!selectedProduct ? "is-placeholder" : ""} ${
          isOpen ? "is-open" : ""
        }`}
        onClick={handleToggle}
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="cashier-product-trigger-label">{triggerText}</span>
        <span className="cashier-product-trigger-end">
          {selectedAvailability &&
            (!selectedAvailability.isSelectable ? (
              <>
                <span className="cashier-stock-pill out-of-stock">
                  {t("cashierInvoicesPage.availableQtyLabel")}: 0
                </span>
                <span className="cashier-stock-pill unavailable">
                  {t("cashierInvoicesPage.unavailableBadge")}
                </span>
              </>
            ) : (
              triggerRemainingQty !== null && (
                <span
                  className={`cashier-stock-pill ${
                    triggerRemainingQty > 0 ? "in-stock" : "out-of-stock"
                  }`}
                >
                  {t("cashierInvoicesPage.remainingLabel")}:{" "}
                  {triggerRemainingQty}
                </span>
              )
            ))}
          <FiChevronDown size={15} className="cashier-product-chevron" />
        </span>
      </button>

      {isOpen &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            className="cashier-product-popover"
            style={menuStyle}
            dir={isRTL ? "rtl" : "ltr"}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="cashier-product-popover-search">
              <FiSearch size={14} className="search-icon" />
              <input
                ref={searchInputRef}
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder={t("cashierInvoicesPage.productsSearchPlaceholder")}
                aria-label={t("cashierInvoicesPage.productsSearchPlaceholder")}
              />
            </div>

            <div className="cashier-product-options-list" role="listbox">
              {displayedOptions.length === 0 ? (
                <div className="cashier-product-empty-options">
                  {products.length === 0
                    ? t("cashierInvoicesPage.noProductsAvailable")
                    : t("cashierInvoicesPage.noMatchingProducts")}
                </div>
              ) : (
                displayedOptions.map((prod) => {
                  const avail = enforceStock
                    ? getCashierProductAvailability(prod)
                    : null;
                  const pidKey = String(prod.id);
                  const isSelected = pidKey === String(selectedProductId);
                  const allocatedOther = Number(allocatedByOtherRows[pidKey]) || 0;

                  const remainingStock =
                    enforceStock &&
                    avail?.hasKnownStock &&
                    avail.availableQuantity !== null
                      ? Math.max(0, avail.availableQuantity - allocatedOther)
                      : null;

                  const isOptionSelectable = enforceStock
                    ? avail.isSelectable &&
                      (remainingStock === null || remainingStock > 0)
                    : true;

                  const name = getLocalizedCatalogProductName(prod, isRTL);

                  return (
                    <button
                      key={prod.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={!isOptionSelectable}
                      disabled={!isOptionSelectable}
                      className={`cashier-product-option ${
                        !isOptionSelectable ? "is-disabled" : ""
                      } ${isSelected ? "is-selected" : ""}`}
                      onClick={() => {
                        if (!isOptionSelectable) return;
                        setIsOpen(false);
                        onSelect(pidKey, prod);
                      }}
                    >
                      <div className="cashier-product-option-main">
                        <span className="cashier-product-option-name">
                          {isSelected && isOptionSelectable && (
                            <FiCheck
                              size={13}
                              className="selected-check-icon"
                            />
                          )}
                          <span>{name}</span>
                        </span>
                        <span className="cashier-product-option-meta">
                          {prod.barcode && (
                            <span dir="ltr">[{prod.barcode}]</span>
                          )}
                          {enforceStock && (
                            <span>
                              {formatInvoiceMoney(
                                getCashierProductPrice(prod),
                                currency
                              )}
                            </span>
                          )}
                        </span>
                      </div>

                      {enforceStock && avail && (
                        <div className="cashier-product-option-badges">
                          {avail.isOutOfStock ? (
                            <>
                              <span className="cashier-stock-pill out-of-stock">
                                {t("cashierInvoicesPage.availableQtyLabel")}: 0
                              </span>
                              <span className="cashier-stock-pill unavailable">
                                {t("cashierInvoicesPage.unavailableBadge")}
                              </span>
                            </>
                          ) : !isOptionSelectable ? (
                            <>
                              <span className="cashier-stock-pill out-of-stock">
                                {t("cashierInvoicesPage.availableQtyLabel")}: 0
                              </span>
                              <span className="cashier-stock-pill unavailable">
                                {t("cashierInvoicesPage.maxStockReachedBadge")}
                              </span>
                            </>
                          ) : (
                            <span className="cashier-stock-pill in-stock">
                              {t("cashierInvoicesPage.availableQtyLabel")}:{" "}
                              {remainingStock !== null
                                ? remainingStock
                                : avail.availableQuantity ?? 0}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
