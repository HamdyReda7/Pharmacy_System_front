import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCheck, FiChevronDown, FiSearch } from "react-icons/fi";
import { formatDeliveryOrderMoney } from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import {
  getProductDisplayPrice,
  getProductLocalizedName,
} from "./deliveryOrderFormHelpers";
import {
  filterDeliveryProducts,
  getDeliveryProductAvailability,
} from "../Products/pharmacistInventoryHelpers";

export default function DeliveryProductSelector({
  products = [],
  batchesIndex = null,
  batchesLoaded = true,
  selectedProductId = "",
  selectedProductFallback = null,
  externalSearch = "",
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
    const preferredMaxHeight = 320;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      160,
      Math.min(preferredMaxHeight, openUpward ? spaceAbove : spaceBelow)
    );

    const minWidth = Math.max(rect.width, Math.min(460, viewportWidth - 24));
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
      zIndex: 1095,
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

  const displayedOptions = useMemo(() => {
    let list = products;
    if (externalSearch && externalSearch.trim()) {
      list = filterDeliveryProducts(list, externalSearch);
    }
    if (localQuery && localQuery.trim()) {
      list = filterDeliveryProducts(list, localQuery);
    }
    return list;
  }, [products, externalSearch, localQuery]);

  const triggerText = useMemo(() => {
    if (loading) return t("pharmacistOrdersPage.loadingProducts");
    if (!selectedProduct) {
      return products.length === 0
        ? t("pharmacistOrdersPage.noProductsAvailable")
        : t("pharmacistOrdersPage.selectProductPlaceholder");
    }
    const name = getProductLocalizedName(selectedProduct, isRTL);
    const barcodeText = selectedProduct.barcode
      ? ` [${selectedProduct.barcode}]`
      : "";
    const price = getProductDisplayPrice(selectedProduct);
    return `${name}${barcodeText} — ${formatDeliveryOrderMoney(price, currency)}`;
  }, [
    loading,
    selectedProduct,
    products.length,
    t,
    isRTL,
    currency,
  ]);

  const selectedAvailability = useMemo(() => {
    if (!selectedProduct) return null;
    return getDeliveryProductAvailability({
      product: selectedProduct,
      batchesIndex,
      batchesLoaded,
    });
  }, [selectedProduct, batchesIndex, batchesLoaded]);

  return (
    <div className="delivery-product-selector" dir={isRTL ? "rtl" : "ltr"}>
      <button
        ref={triggerRef}
        type="button"
        className={`admin-form-input delivery-product-trigger ${
          hasError ? "has-error" : ""
        } ${!selectedProduct ? "is-placeholder" : ""} ${
          isOpen ? "is-open" : ""
        }`}
        onClick={handleToggle}
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="delivery-product-trigger-label">{triggerText}</span>
        <span className="delivery-product-trigger-end">
          {selectedAvailability && !selectedAvailability.isSelectable && (
            <span
              className={`delivery-product-option-badge ${
                selectedAvailability.isActive ? "out-of-stock" : "unavailable"
              }`}
            >
              {selectedAvailability.isActive
                ? t("pharmacistOrdersPage.outOfStockBadge")
                : t("pharmacistOrdersPage.unavailableBadge")}
            </span>
          )}
          <FiChevronDown size={15} className="delivery-product-chevron" />
        </span>
      </button>

      {isOpen &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            className="delivery-product-popover"
            style={menuStyle}
            dir={isRTL ? "rtl" : "ltr"}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="delivery-product-popover-search">
              <FiSearch size={14} className="search-icon" />
              <input
                ref={searchInputRef}
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder={t("pharmacistOrdersPage.productsSearchPlaceholder")}
                aria-label={t("pharmacistOrdersPage.productsSearchPlaceholder")}
              />
            </div>

            <div className="delivery-product-options-list" role="listbox">
              {displayedOptions.length === 0 ? (
                <div className="delivery-product-empty-options">
                  {products.length === 0
                    ? t("pharmacistOrdersPage.noProductsAvailable")
                    : t("pharmacistOrdersPage.noMatchingProducts")}
                </div>
              ) : (
                displayedOptions.map((prod) => {
                  const avail = getDeliveryProductAvailability({
                    product: prod,
                    batchesIndex,
                    batchesLoaded,
                  });
                  const isSelected = String(prod.id) === String(selectedProductId);
                  const name = getProductLocalizedName(prod, isRTL);
                  const price = getProductDisplayPrice(prod);

                  const badgeClass = !avail.isActive
                    ? "unavailable"
                    : avail.isOutOfStock
                    ? "out-of-stock"
                    : "in-stock";

                  const badgeText = !avail.isActive
                    ? t("pharmacistOrdersPage.unavailableBadge")
                    : avail.isOutOfStock
                    ? t("pharmacistOrdersPage.outOfStockBadge")
                    : `${t("pharmacistOrdersPage.availableQtyLabel")}: ${
                        avail.maxOrderableQuantity
                      }`;

                  return (
                    <button
                      key={prod.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={!avail.isSelectable}
                      disabled={!avail.isSelectable}
                      className={`delivery-product-option ${
                        !avail.isSelectable ? "is-disabled" : ""
                      } ${isSelected ? "is-selected" : ""}`}
                      onClick={() => {
                        if (!avail.isSelectable) return;
                        setIsOpen(false);
                        onSelect(String(prod.id));
                      }}
                    >
                      <div className="delivery-product-option-main">
                        <span className="delivery-product-option-name">
                          {isSelected && avail.isSelectable && (
                            <FiCheck size={13} className="selected-check-icon" />
                          )}
                          <span>{name}</span>
                        </span>
                        <span className="delivery-product-option-meta">
                          {prod.barcode && (
                            <span dir="ltr">[{prod.barcode}]</span>
                          )}
                          <span>
                            {formatDeliveryOrderMoney(price, currency)}
                          </span>
                        </span>
                      </div>
                      <span className={`delivery-product-option-badge ${badgeClass}`}>
                        {badgeText}
                      </span>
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
