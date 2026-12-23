import { useEffect, useMemo, useRef, useState } from "react";
import { FiPlus, FiSearch, FiX } from "react-icons/fi";
import {
  filterPurchaseProducts,
  findPurchaseProductByExactBarcode,
  getPurchaseProductLocalizedNames,
  hasLongerBarcodePrefixMatch,
  isBarcodeLookupCandidate,
} from "../../pharmacist/Purchases/pharmacistPurchaseHelpers";
import CashierToast from "./CashierToast";

/**
 * Shared Barcode Scanner & Instant Product Search Bar for Cashier modals
 * (Create Sales Invoice & Create Sales Return).
 *
 * Visual design, dimensions, colors, icons, toast placement, and scanner
 * burst handling match Pharmacist CreatePurchaseModal exactly.
 */
export default function CashierBarcodeSearchBar({
  heading,
  addButton,
  products = [],
  loading = false,
  disabled = false,
  isRTL = true,
  placeholder,
  searchBtnLabel,
  clearSearchLabel,
  noMatchingText,
  barcodeNotFoundTemplate,
  getOptionMeta,
  onSelectProduct,
}) {
  const searchInputRef = useRef(null);
  const searchWrapperRef = useRef(null);
  const latestSearchRef = useRef("");
  const barcodeTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);
  const scanBurstRef = useRef({ count: 0, lastAt: 0 });
  const productsRef = useRef(products);

  const [productSearch, setProductSearch] = useState("");
  const [isSearchResultsOpen, setIsSearchResultsOpen] = useState(false);
  const [barcodeFeedback, setBarcodeFeedback] = useState(null);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    return () => {
      if (barcodeTimerRef.current) {
        clearTimeout(barcodeTimerRef.current);
        barcodeTimerRef.current = null;
      }
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isSearchResultsOpen) return undefined;

    const handleOutsideClick = (e) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target)
      ) {
        setIsSearchResultsOpen(false);
      }
    };

    const handleKeyDownCapture = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsSearchResultsOpen(false);
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDownCapture, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDownCapture, true);
    };
  }, [isSearchResultsOpen]);

  const filteredProducts = useMemo(
    () => filterPurchaseProducts(products, productSearch),
    [products, productSearch]
  );

  const showTimedFeedback = (type, message) => {
    if (!message) return;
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

  const resetSearchState = () => {
    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }
    latestSearchRef.current = "";
    scanBurstRef.current = { count: 0, lastAt: 0 };
    setProductSearch("");
    setIsSearchResultsOpen(false);
  };

  const handleProductSelection = (product) => {
    if (!product || product.id === undefined || product.id === null) return;
    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }
    scanBurstRef.current = { count: 0, lastAt: 0 };

    const outcome = onSelectProduct?.(product);
    if (!outcome) {
      resetSearchState();
      focusSearchInput();
      return;
    }

    if (outcome.clearInput) {
      resetSearchState();
    }
    if (outcome.message) {
      showTimedFeedback(outcome.type === "error" ? "error" : "success", outcome.message);
    }
    if (outcome.selectInput) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select?.();
      });
    } else if (outcome.focusInput !== false) {
      focusSearchInput();
    }
  };

  const reportBarcodeNotFound = (rawCode) => {
    if (barcodeTimerRef.current) {
      clearTimeout(barcodeTimerRef.current);
      barcodeTimerRef.current = null;
    }
    scanBurstRef.current = { count: 0, lastAt: 0 };
    setIsSearchResultsOpen(true);
    const cleaned = String(rawCode || "").trim();
    const msg = String(barcodeNotFoundTemplate || "{barcode}").replace(
      "{barcode}",
      cleaned
    );
    showTimedFeedback("error", msg);
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select?.();
    });
  };

  const handleSearchInputChange = (e) => {
    const nextVal = e.target.value;
    const now = typeof e.timeStamp === "number" ? e.timeStamp : 0;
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
      delta >= 0 &&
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
        handleProductSelection(exactMatch);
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
    // Always prevent Enter from submitting parent invoice/return form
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
      handleProductSelection(exactMatch);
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
      handleProductSelection(exactMatch);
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
    resetSearchState();
    setBarcodeFeedback(null);
    focusSearchInput();
  };

  return (
    <>
      <div className="purchase-create-items-top-bar">
        <div className="purchase-create-items-heading-group">
          {heading}
          {addButton}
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
              placeholder={placeholder}
              aria-label={placeholder}
              autoComplete="off"
              disabled={loading || disabled}
            />

            {productSearch.length > 0 && !disabled && (
              <button
                type="button"
                className="purchase-product-clear-btn"
                onClick={handleClearSearch}
                aria-label={clearSearchLabel}
                title={clearSearchLabel}
              >
                <FiX size={14} />
              </button>
            )}

            <button
              type="button"
              className="purchase-product-search-btn"
              onClick={handleSearchButtonClick}
              disabled={loading || disabled}
              aria-label={searchBtnLabel}
              title={searchBtnLabel}
            >
              <FiSearch size={15} />
            </button>
          </div>

          {isSearchResultsOpen &&
            productSearch.trim().length > 0 &&
            !loading && (
              <div
                className="purchase-product-search-dropdown"
                role="listbox"
                aria-label={placeholder}
              >
                {filteredProducts.length === 0 ? (
                  <div className="purchase-product-search-empty">
                    {noMatchingText}
                  </div>
                ) : (
                  filteredProducts.map((prod) => {
                    const { primaryName, secondaryName } =
                      getPurchaseProductLocalizedNames(prod, isRTL);
                    const meta = getOptionMeta
                      ? getOptionMeta(prod)
                      : {
                          disabled: false,
                          selected: false,
                          extraParts: [],
                          badgeText: "",
                          badgeClass: "",
                          actionLabel: "",
                        };

                    const metaParts = (meta.extraParts || []).filter(Boolean);

                    return (
                      <button
                        key={prod.id}
                        type="button"
                        role="option"
                        aria-selected={Boolean(meta.selected)}
                        aria-disabled={Boolean(meta.disabled)}
                        disabled={Boolean(meta.disabled)}
                        className={`purchase-product-search-option ${
                          meta.disabled ? "is-disabled" : ""
                        }`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          if (meta.disabled) return;
                          handleProductSelection(prod);
                        }}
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
                        <div className="purchase-search-option-end">
                          {meta.badgeText && (
                            <span
                              className={`cashier-stock-pill ${
                                meta.badgeClass || ""
                              }`}
                            >
                              {meta.badgeText}
                            </span>
                          )}
                          <span
                            className={`purchase-search-option-add ${
                              meta.disabled ? "is-disabled" : ""
                            }`}
                          >
                            {!meta.disabled && <FiPlus size={13} />}
                            <span>{meta.actionLabel}</span>
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
        </div>
      </div>
    </>
  );
}
