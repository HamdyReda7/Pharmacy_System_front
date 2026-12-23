import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiDollarSign,
  FiPackage,
  FiPlus,
  FiSearch,
  FiTrash2,
  FiUser,
  FiX,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import { pharmacistDeliveryOrderService } from "../../../../services/pharmacistDeliveryOrderService";
import { formatDeliveryOrderMoney } from "../../admin/DeliveryOrders/deliveryOrderHelpers";
import CashierToast from "../../cashier/components/CashierToast";
import DeliveryProductSelector from "./DeliveryProductSelector";
import {
  filterPurchaseProducts,
  findPurchaseProductByExactBarcode,
  getPurchaseProductLocalizedNames,
  hasLongerBarcodePrefixMatch,
  isBarcodeLookupCandidate,
} from "../Purchases/pharmacistPurchaseHelpers";
import {
  getDeliveryProductAvailability,
  indexBatchesByProduct,
} from "../Products/pharmacistInventoryHelpers";
import {
  applyScannedDeliveryProduct,
  buildDeliveryOrderRequestPayload,
  calculateDeliveryOrderPreviewSummary,
  canEditDeliveryOrder,
  getProductDisplayPrice,
  getProductLocalizedName,
  normalizeDiscountType,
} from "./deliveryOrderFormHelpers";

let nextDeliveryRowCounter = 1;
const createEmptyItem = () => ({
  _rowKey: `del-row-${nextDeliveryRowCounter++}`,
  product_id: "",
  quantity: 1,
  unit_price: 0,
  barcode: "",
  productFallback: null,
});

export default function DeliveryOrderFormModal({
  isOpen,
  mode = "create",
  order = null,
  onClose,
  onSuccess,
  token,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const modalRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchWrapperRef = useRef(null);
  const latestSearchRef = useRef("");
  const barcodeTimerRef = useRef(null);
  const feedbackTimerRef = useRef(null);
  const scanBurstRef = useRef({ count: 0, lastAt: 0 });
  const productsRef = useRef([]);
  const batchesIndexRef = useRef(null);
  const batchesLoadedRef = useRef(false);
  const itemsRef = useRef([]);
  const languageRef = useRef(language);
  const tRef = useRef(t);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const isEditMode = mode === "edit" && Boolean(order?.id);

  const [products, setProducts] = useState([]);
  const [batchesIndex, setBatchesIndex] = useState(() =>
    indexBatchesByProduct([])
  );
  const [batchesLoaded, setBatchesLoaded] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [isSearchResultsOpen, setIsSearchResultsOpen] = useState(false);
  const [barcodeFeedback, setBarcodeFeedback] = useState(null);

  const [loadingOrder, setLoadingOrder] = useState(isEditMode);
  const [orderLoadError, setOrderLoadError] = useState("");

  const [customerName, setCustomerName] = useState(
    () => (isEditMode ? order?.customer_name || "" : "")
  );
  const [customerPhone, setCustomerPhone] = useState(
    () => (isEditMode ? order?.customer_phone || "" : "")
  );
  const [deliveryAddress, setDeliveryAddress] = useState(
    () => (isEditMode ? order?.delivery_address || "" : "")
  );
  const [discountType, setDiscountType] = useState(() =>
    isEditMode ? normalizeDiscountType(order?.discount_type) : "fixed"
  );
  const [discountValue, setDiscountValue] = useState(() =>
    isEditMode && order?.discount_value !== undefined && order?.discount_value !== null
      ? String(order.discount_value)
      : "0"
  );
  const [shippingFee, setShippingFee] = useState(() =>
    isEditMode && order?.shipping_fee !== undefined && order?.shipping_fee !== null
      ? String(order.shipping_fee)
      : "0"
  );
  const [customerNotes, setCustomerNotes] = useState(
    () => (isEditMode ? order?.customer_notes || "" : "")
  );
  const [items, setItems] = useState(() =>
    isEditMode && Array.isArray(order?.items) && order.items.length > 0
      ? order.items.map((it) => ({
          product_id: it.product_id ? String(it.product_id) : "",
          quantity: it.quantity ?? 1,
          unit_price: Number(it.unit_price) || 0,
          barcode: it.barcode || it.product?.barcode || "",
          productFallback: {
            id: it.product_id,
            name_ar: it.product?.name_ar || it.product_name,
            name_en: it.product?.name_en || it.product_name,
            name: it.product_name,
            barcode: it.barcode || it.product?.barcode,
            selling_price: it.unit_price,
            final_price: it.unit_price,
          },
        }))
      : [createEmptyItem()]
  );

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editBlocked, setEditBlocked] = useState(false);

  useEffect(() => {
    if (!isOpen || !token) return undefined;
    let ignore = false;

    Promise.resolve().then(async () => {
      if (ignore) return;
      setLoadingProducts(true);
      setProductsError("");
      setBatchesLoaded(false);

      try {
        const [list, allBatches] = await Promise.all([
          pharmacistBatchesService.getAllProducts(token, languageRef.current),
          pharmacistBatchesService.getAllBatches(token, languageRef.current),
        ]);
        if (!ignore) {
          setProducts(Array.isArray(list) ? list : []);
          setBatchesIndex(
            indexBatchesByProduct(Array.isArray(allBatches) ? allBatches : [])
          );
          setBatchesLoaded(true);
        }
      } catch (err) {
        console.error("Error loading pharmacist products and batches:", err);
        if (!ignore) {
          setProductsError(tRef.current("pharmacistOrdersPage.loadProductsError"));
          setBatchesLoaded(false);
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
    if (!isOpen || !isEditMode || !order?.id || !token) return undefined;
    let ignore = false;

    Promise.resolve().then(async () => {
      if (ignore) return;
      setLoadingOrder(true);
      setOrderLoadError("");
      setEditBlocked(false);

      try {
        const res =
          await pharmacistDeliveryOrderService.getDeliveryOrderById(
            order.id,
            token,
            languageRef.current
          );
        if (ignore) return;

        const data = res?.data?.data || res?.data || res;
        if (!canEditDeliveryOrder(data)) {
          setEditBlocked(true);
          setOrderLoadError(tRef.current("pharmacistOrdersPage.cannotEditNonPending"));
          return;
        }

        setCustomerName(data.customer_name || data.customer?.name || "");
        setCustomerPhone(data.customer_phone || data.customer?.phone || "");
        setDeliveryAddress(data.delivery_address || "");
        const nextType = normalizeDiscountType(data.discount_type);
        setDiscountType(nextType);
        setDiscountValue(
          data.discount_value !== undefined && data.discount_value !== null
            ? String(data.discount_value)
            : "0"
        );
        setShippingFee(
          data.shipping_fee !== undefined && data.shipping_fee !== null
            ? String(data.shipping_fee)
            : "0"
        );
        setCustomerNotes(data.customer_notes || "");

        const loadedItems =
          Array.isArray(data.items) && data.items.length > 0
            ? data.items.map((it) => ({
                _rowKey: `del-row-${nextDeliveryRowCounter++}`,
                product_id: it.product_id ? String(it.product_id) : "",
                quantity: it.quantity ?? 1,
                unit_price: Number(it.unit_price) || 0,
                barcode: it.barcode || it.product?.barcode || "",
                productFallback: {
                  id: it.product_id,
                  name_ar: it.product?.name_ar || it.product_name,
                  name_en: it.product?.name_en || it.product_name,
                  name: it.product_name,
                  barcode: it.barcode || it.product?.barcode,
                  selling_price: it.unit_price,
                  final_price: it.unit_price,
                },
              }))
            : [createEmptyItem()];
        itemsRef.current = loadedItems;
        setItems(loadedItems);
      } catch (err) {
        if (!ignore) {
          console.error("Error loading delivery order for edit:", err);
          setOrderLoadError(
            err.response?.data?.message ||
              tRef.current("pharmacistOrdersPage.detailsError")
          );
        }
      } finally {
        if (!ignore) {
          setLoadingOrder(false);
        }
      }
    });

    return () => {
      ignore = true;
    };
  }, [isOpen, isEditMode, order?.id, token]);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    batchesIndexRef.current = batchesIndex;
  }, [batchesIndex]);

  useEffect(() => {
    batchesLoadedRef.current = batchesLoaded;
  }, [batchesLoaded]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    if (!isOpen) return undefined;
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
  }, [isOpen]);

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

  const productsById = useMemo(() => {
    const map = {};
    products.forEach((prod) => {
      if (prod?.id !== undefined && prod?.id !== null) {
        map[String(prod.id)] = prod;
      }
    });
    return map;
  }, [products]);

  const previewSummary = useMemo(
    () =>
      calculateDeliveryOrderPreviewSummary({
        items,
        productsById,
        discountType,
        discountValue,
        shippingFee,
      }),
    [items, productsById, discountType, discountValue, shippingFee]
  );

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

  const commitItems = (nextItems) => {
    itemsRef.current = nextItems;
    setItems(nextItems);
  };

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

  const addProductAndResetSearch = (product) => {
    if (!product || product.id === undefined || product.id === null) return;

    const result = applyScannedDeliveryProduct({
      items: itemsRef.current,
      product,
      batchesIndex: batchesIndexRef.current,
      batchesLoaded: batchesLoadedRef.current,
      createEmptyItemFn: createEmptyItem,
    });

    const { primaryName } = getPurchaseProductLocalizedNames(product, isRTL);

    if (result.status === "stock_not_loaded") {
      showTimedFeedback(
        "error",
        t("pharmacistOrdersPage.validation.stockCheckFailed")
      );
      return;
    }

    if (result.status === "out_of_stock") {
      if (barcodeTimerRef.current) {
        clearTimeout(barcodeTimerRef.current);
        barcodeTimerRef.current = null;
      }
      scanBurstRef.current = { count: 0, lastAt: 0 };
      showTimedFeedback(
        "error",
        t("pharmacistOrdersPage.validation.productOutOfStock")
      );
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select?.();
      });
      return;
    }

    if (result.status === "max_stock_reached") {
      resetSearchState();
      showTimedFeedback(
        "error",
        t("pharmacistOrdersPage.validation.maxStockAlreadyAllocated")
      );
      focusSearchInput();
      return;
    }

    if (result.status === "added" || result.status === "incremented") {
      resetSearchState();
      commitItems(result.items);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.items;
        delete next[`items.${result.itemIndex}.product_id`];
        delete next[`items.${result.itemIndex}.quantity`];
        return next;
      });

      const successMsg =
        result.status === "incremented"
          ? t("pharmacistOrdersPage.productQtyIncrementedNotice")
              .replace("{name}", primaryName)
              .replace("{quantity}", String(result.quantity))
          : t("pharmacistOrdersPage.productAddedNotice").replace(
              "{name}",
              primaryName
            );

      showTimedFeedback("success", successMsg);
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
    showTimedFeedback(
      "error",
      t("pharmacistOrdersPage.barcodeNotFound").replace(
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
    resetSearchState();
    setBarcodeFeedback(null);
    focusSearchInput();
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

  const handleItemProductChange = (index, nextProductId) => {
    const prod = nextProductId ? productsById[String(nextProductId)] : null;
    if (prod && batchesLoaded) {
      const avail = getDeliveryProductAvailability({
        product: prod,
        batchesIndex,
        batchesLoaded,
      });
      if (!avail.isSelectable) {
        setErrors((prev) => ({
          ...prev,
          [`items.${index}.product_id`]: t(
            "pharmacistOrdersPage.validation.productOutOfStock"
          ),
        }));
        return;
      }
    }

    commitItems(
      itemsRef.current.map((it, idx) =>
        idx === index
          ? {
              ...it,
              product_id: nextProductId,
              unit_price: prod ? getProductDisplayPrice(prod) : 0,
              barcode: prod?.barcode || "",
              productFallback: prod || null,
            }
          : it
      )
    );
    clearFieldError(`items.${index}.product_id`);
    clearFieldError(`items.${index}.quantity`);
    clearFieldError("items");
  };

  const handleItemQuantityChange = (index, nextQty) => {
    const currentItem = itemsRef.current[index];
    commitItems(
      itemsRef.current.map((it, idx) =>
        idx === index ? { ...it, quantity: nextQty } : it
      )
    );
    const currentPid = currentItem?.product_id
      ? String(currentItem.product_id)
      : "";
    const prod = currentPid
      ? productsById[currentPid] || currentItem?.productFallback
      : null;
    const avail = prod
      ? getDeliveryProductAvailability({
          product: prod,
          productId: currentPid,
          batchesIndex,
          batchesLoaded,
        })
      : null;

    const rawTrimmed = String(nextQty ?? "").trim();
    const qtyNum = Number(nextQty);

    if (rawTrimmed !== "" && (!Number.isInteger(qtyNum) || qtyNum <= 0)) {
      setErrors((prev) => ({
        ...prev,
        [`items.${index}.quantity`]: t(
          "pharmacistOrdersPage.validation.quantityPositiveInteger"
        ),
      }));
    } else if (
      rawTrimmed !== "" &&
      batchesLoaded &&
      avail &&
      (!avail.isSelectable || qtyNum > avail.maxOrderableQuantity)
    ) {
      setErrors((prev) => ({
        ...prev,
        [`items.${index}.quantity`]: !avail.isSelectable
          ? t("pharmacistOrdersPage.validation.productOutOfStock")
          : t("pharmacistOrdersPage.validation.quantityExceedsStock")
              .replace("{requested}", String(qtyNum))
              .replace("{available}", String(avail.maxOrderableQuantity)),
      }));
    } else {
      clearFieldError(`items.${index}.quantity`);
    }
    clearFieldError("items");
  };

  const validate = (
    targetBatchesIndex = batchesIndex,
    targetBatchesLoaded = batchesLoaded
  ) => {
    const nextErrors = {};

    if (!customerName.trim()) {
      nextErrors.customer_name = t(
        "pharmacistOrdersPage.validation.customerNameRequired"
      );
    }
    if (!customerPhone.trim()) {
      nextErrors.customer_phone = t(
        "pharmacistOrdersPage.validation.customerPhoneRequired"
      );
    }
    if (!deliveryAddress.trim()) {
      nextErrors.delivery_address = t(
        "pharmacistOrdersPage.validation.deliveryAddressRequired"
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      nextErrors.items = t("pharmacistOrdersPage.validation.itemsRequired");
    } else if (!targetBatchesLoaded) {
      nextErrors.items = t("pharmacistOrdersPage.validation.stockCheckFailed");
    } else {
      const seenProductIds = new Set();
      items.forEach((item, idx) => {
        const pid = String(item.product_id || "").trim();
        const prod = pid ? productsById[pid] || item.productFallback : null;
        const avail = pid
          ? getDeliveryProductAvailability({
              product: prod,
              productId: pid,
              batchesIndex: targetBatchesIndex,
              batchesLoaded: targetBatchesLoaded,
            })
          : null;

        if (!pid) {
          nextErrors[`items.${idx}.product_id`] = t(
            "pharmacistOrdersPage.validation.productRequired"
          );
        } else if (seenProductIds.has(pid)) {
          nextErrors[`items.${idx}.product_id`] = t(
            "pharmacistOrdersPage.validation.duplicateProduct"
          );
        } else if (avail && !avail.isSelectable) {
          nextErrors[`items.${idx}.product_id`] = t(
            "pharmacistOrdersPage.validation.productOutOfStock"
          );
        } else {
          seenProductIds.add(pid);
        }

        const qty = Number(item.quantity);
        if (!Number.isInteger(qty) || qty <= 0) {
          nextErrors[`items.${idx}.quantity`] = t(
            "pharmacistOrdersPage.validation.quantityPositiveInteger"
          );
        } else if (
          avail &&
          avail.isSelectable &&
          qty > avail.maxOrderableQuantity
        ) {
          nextErrors[`items.${idx}.quantity`] = t(
            "pharmacistOrdersPage.validation.quantityExceedsStock"
          )
            .replace("{requested}", String(qty))
            .replace("{available}", String(avail.maxOrderableQuantity));
        }
      });
    }

    const normalizedDiscountType = normalizeDiscountType(discountType);
    if (normalizedDiscountType !== "none") {
      const discVal = Number(discountValue === "" ? 0 : discountValue);
      if (Number.isNaN(discVal) || discVal < 0) {
        nextErrors.discount_value = t(
          "pharmacistOrdersPage.validation.discountValueInvalid"
        );
      } else if (normalizedDiscountType === "percentage" && discVal > 100) {
        nextErrors.discount_value = t(
          "pharmacistOrdersPage.validation.discountPercentageRange"
        );
      }
    }

    const shipVal = Number(shippingFee === "" ? 0 : shippingFee);
    if (Number.isNaN(shipVal) || shipVal < 0) {
      nextErrors.shipping_fee = t(
        "pharmacistOrdersPage.validation.shippingFeeInvalid"
      );
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || loadingOrder || editBlocked) return;

    setSubmitError("");
    if (!validate(batchesIndex, batchesLoaded)) return;

    setSubmitting(true);
    try {
      let freshBatches;
      try {
        freshBatches = await pharmacistBatchesService.getAllBatches(
          token,
          language
        );
      } catch (stockErr) {
        console.error("Failed to re-verify batch stock before submit:", stockErr);
        setSubmitError(t("pharmacistOrdersPage.validation.stockCheckFailed"));
        setSubmitting(false);
        return;
      }

      const freshIndex = indexBatchesByProduct(
        Array.isArray(freshBatches) ? freshBatches : []
      );
      setBatchesIndex(freshIndex);
      setBatchesLoaded(true);

      if (!validate(freshIndex, true)) {
        setSubmitError(t("pharmacistOrdersPage.validation.stockChangedNotice"));
        setSubmitting(false);
        return;
      }

      const payload = buildDeliveryOrderRequestPayload({
        customerName,
        customerPhone,
        deliveryAddress,
        discountType,
        discountValue,
        shippingFee,
        customerNotes,
        items,
      });

      const res = isEditMode
        ? await pharmacistDeliveryOrderService.updateDeliveryOrder(
            order.id,
            payload,
            token,
            language
          )
        : await pharmacistDeliveryOrderService.createDeliveryOrder(
            payload,
            token,
            language
          );

      const savedOrder = res?.data?.data || res?.data || res;
      onSuccess(savedOrder, isEditMode ? "edit" : "create");
    } catch (err) {
      console.error(
        `Error ${isEditMode ? "updating" : "creating"} pharmacist delivery order:`,
        err
      );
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
          (isEditMode
            ? t("pharmacistOrdersPage.deliveryUpdateError")
            : t("pharmacistOrdersPage.deliveryCreateError"))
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
      style={{ zIndex: 1055 }}
    >
      <div
        className="admin-modal-content delivery-order-form-modal-content"
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        dir={isRTL ? "rtl" : "ltr"}
      >
        <div className="admin-modal-header">
          <div>
            <h3>
              {isEditMode
                ? t("pharmacistOrdersPage.editDeliveryTitle")
                : t("pharmacistOrdersPage.createDeliveryTitle")}
            </h3>
            <span className="admin-modal-subtitle">
              {isEditMode
                ? `${order?.order_number || `#${order?.id}`} — ${t(
                    "pharmacistOrdersPage.editDeliverySubtitle"
                  )}`
                : t("pharmacistOrdersPage.createDeliverySubtitle")}
            </span>
          </div>
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t("pharmacistOrdersPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="admin-modal-body">
            {loadingOrder ? (
              <div className="delivery-modal-loading">
                <div className="delivery-spinner" />
                <p>{t("pharmacistOrdersPage.loadingOrderForEdit")}</p>
              </div>
            ) : (
              <>
                {submitError && (
                  <div className="form-alert-container error" role="alert">
                    {submitError}
                  </div>
                )}

                {orderLoadError && (
                  <div className="form-alert-container error" role="alert">
                    {orderLoadError}
                  </div>
                )}

                {productsError && (
                  <div className="form-alert-container error" role="alert">
                    {productsError}
                  </div>
                )}

                {/* 1. Customer Information */}
                <div className="delivery-form-section first-section">
                  <h4 className="delivery-form-section-title">
                    <FiUser size={16} />
                    <span>
                      {t("pharmacistOrdersPage.deliveryCustomerInfoSection")}
                    </span>
                  </h4>

                  <div className="form-grid-two-columns">
                    <div className="admin-form-group">
                      <label
                        className="admin-form-label"
                        htmlFor="delivery-customer-name"
                      >
                        {t("pharmacistOrdersPage.customerNameLabel")}{" "}
                        <span className="req">*</span>
                      </label>
                      <input
                        id="delivery-customer-name"
                        type="text"
                        className={`admin-form-input ${
                          errors.customer_name ? "has-error" : ""
                        }`}
                        placeholder={t(
                          "pharmacistOrdersPage.customerNamePlaceholder"
                        )}
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          clearFieldError("customer_name");
                        }}
                        disabled={submitting || editBlocked}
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
                        htmlFor="delivery-customer-phone"
                      >
                        {t("pharmacistOrdersPage.customerPhoneLabel")}{" "}
                        <span className="req">*</span>
                      </label>
                      <input
                        id="delivery-customer-phone"
                        type="text"
                        dir="ltr"
                        className={`admin-form-input ${
                          errors.customer_phone ? "has-error" : ""
                        }`}
                        placeholder={t(
                          "pharmacistOrdersPage.customerPhonePlaceholder"
                        )}
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(e.target.value);
                          clearFieldError("customer_phone");
                        }}
                        disabled={submitting || editBlocked}
                      />
                      {errors.customer_phone && (
                        <span className="form-field-error">
                          {errors.customer_phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="admin-form-group">
                    <label
                      className="admin-form-label"
                      htmlFor="delivery-customer-address"
                    >
                      {t("pharmacistOrdersPage.deliveryAddressLabel")}{" "}
                      <span className="req">*</span>
                    </label>
                    <input
                      id="delivery-customer-address"
                      type="text"
                      className={`admin-form-input ${
                        errors.delivery_address ? "has-error" : ""
                      }`}
                      placeholder={t(
                        "pharmacistOrdersPage.deliveryAddressPlaceholder"
                      )}
                      value={deliveryAddress}
                      onChange={(e) => {
                        setDeliveryAddress(e.target.value);
                        clearFieldError("delivery_address");
                      }}
                      disabled={submitting || editBlocked}
                    />
                    {errors.delivery_address && (
                      <span className="form-field-error">
                        {errors.delivery_address}
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Order Products */}
                <div className="delivery-form-section">
                  <div className="purchase-create-items-top-bar">
                    <div className="purchase-create-items-heading-group">
                      <h4 className="delivery-form-section-title">
                        <FiPackage size={16} />
                        <span>
                          {t("pharmacistOrdersPage.itemsSection")} ({items.length})
                        </span>
                      </h4>

                      <button
                        type="button"
                        className="delivery-add-product-btn"
                        onClick={handleAddItem}
                        disabled={submitting || editBlocked}
                      >
                        <FiPlus size={14} />
                        <span>{t("pharmacistOrdersPage.addProductBtn")}</span>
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
                            "pharmacistOrdersPage.productsSearchPlaceholder"
                          )}
                          aria-label={t(
                            "pharmacistOrdersPage.productsSearchPlaceholder"
                          )}
                          autoComplete="off"
                          disabled={
                            loadingProducts ||
                            !batchesLoaded ||
                            submitting ||
                            editBlocked
                          }
                        />

                        {productSearch.length > 0 &&
                          !submitting &&
                          !editBlocked && (
                            <button
                              type="button"
                              className="purchase-product-clear-btn"
                              onClick={handleClearSearch}
                              aria-label={t(
                                "pharmacistOrdersPage.clearSearchLabel"
                              )}
                              title={t("pharmacistOrdersPage.clearSearchLabel")}
                            >
                              <FiX size={14} />
                            </button>
                          )}

                        <button
                          type="button"
                          className="purchase-product-search-btn"
                          onClick={handleSearchButtonClick}
                          disabled={
                            loadingProducts ||
                            !batchesLoaded ||
                            submitting ||
                            editBlocked
                          }
                          aria-label={t("pharmacistOrdersPage.searchBtnLabel")}
                          title={t("pharmacistOrdersPage.searchBtnLabel")}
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
                              "pharmacistOrdersPage.productsSearchPlaceholder"
                            )}
                          >
                            {filteredProducts.length === 0 ? (
                              <div className="purchase-product-search-empty">
                                {t("pharmacistOrdersPage.noMatchingProducts")}
                              </div>
                            ) : (
                              filteredProducts.map((prod) => {
                                const { primaryName, secondaryName } =
                                  getPurchaseProductLocalizedNames(prod, isRTL);
                                const avail = getDeliveryProductAvailability({
                                  product: prod,
                                  batchesIndex,
                                  batchesLoaded,
                                });
                                const existingQty =
                                  selectedQtyByProductId[String(prod.id)] || 0;
                                const isMaxReached =
                                  avail.isSelectable &&
                                  existingQty >= avail.maxOrderableQuantity;
                                const isOptionDisabled =
                                  !avail.isSelectable || isMaxReached;

                                const badgeClass = !avail.isActive
                                  ? "unavailable"
                                  : avail.isOutOfStock
                                  ? "out-of-stock"
                                  : "in-stock";

                                const badgeText = !avail.isActive
                                  ? t("pharmacistOrdersPage.unavailableBadge")
                                  : avail.isOutOfStock
                                  ? t("pharmacistOrdersPage.outOfStockBadge")
                                  : `${t(
                                      "pharmacistOrdersPage.availableQtyLabel"
                                    )}: ${avail.maxOrderableQuantity}`;

                                const price = getProductDisplayPrice(prod);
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
                                  formatDeliveryOrderMoney(price, currency),
                                  prod.strength,
                                  prod.manufacturer,
                                  categoryName,
                                ].filter(Boolean);

                                const actionLabel = isMaxReached
                                  ? t("pharmacistOrdersPage.maxStockReachedBadge")
                                  : existingQty > 0
                                  ? t(
                                      "pharmacistOrdersPage.alreadyInOrderBadge"
                                    ).replace("{quantity}", String(existingQty))
                                  : t("pharmacistOrdersPage.addThisProduct");

                                return (
                                  <button
                                    key={prod.id}
                                    type="button"
                                    role="option"
                                    aria-selected={existingQty > 0}
                                    aria-disabled={isOptionDisabled}
                                    disabled={isOptionDisabled}
                                    className={`purchase-product-search-option ${
                                      isOptionDisabled ? "is-disabled" : ""
                                    }`}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                      if (isOptionDisabled) return;
                                      addProductAndResetSearch(prod);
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
                                      <span
                                        className={`delivery-product-option-badge ${badgeClass}`}
                                      >
                                        {badgeText}
                                      </span>
                                      <span
                                        className={`purchase-search-option-add ${
                                          isOptionDisabled ? "is-disabled" : ""
                                        }`}
                                      >
                                        {!isOptionDisabled && (
                                          <FiPlus size={13} />
                                        )}
                                        <span>{actionLabel}</span>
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

                  {errors.items && (
                    <span className="form-field-error">{errors.items}</span>
                  )}

                  <div className="delivery-order-items-list">
                    {items.map((item, idx) => {
                      const summaryRow = previewSummary.lineSummaries[idx] || {};
                      const currentPid = item.product_id
                        ? String(item.product_id)
                        : "";
                      const selectedProd = currentPid
                        ? productsById[currentPid] || item.productFallback
                        : null;
                      const selectedAvail = selectedProd
                        ? getDeliveryProductAvailability({
                            product: selectedProd,
                            productId: currentPid,
                            batchesIndex,
                            batchesLoaded,
                          })
                        : null;

                      return (
                        <div
                          key={item._rowKey || `${idx}-${currentPid}`}
                          className="delivery-order-item-card"
                        >
                          <div className="delivery-order-item-controls">
                            <div
                              className="admin-form-group"
                              style={{ margin: 0 }}
                            >
                              <label className="admin-form-label">
                                {t("pharmacistOrdersPage.productName")}{" "}
                                <span className="req">*</span>
                              </label>
                              <DeliveryProductSelector
                                products={products}
                                batchesIndex={batchesIndex}
                                batchesLoaded={batchesLoaded}
                                selectedProductId={currentPid}
                                selectedProductFallback={item.productFallback}
                                disabled={
                                  submitting || editBlocked || !batchesLoaded
                                }
                                loading={loadingProducts}
                                hasError={Boolean(
                                  errors[`items.${idx}.product_id`]
                                )}
                                currency={currency}
                                isRTL={isRTL}
                                t={t}
                                onSelect={(nextPid) =>
                                  handleItemProductChange(idx, nextPid)
                                }
                              />
                              {errors[`items.${idx}.product_id`] && (
                                <span className="form-field-error">
                                  {errors[`items.${idx}.product_id`]}
                                </span>
                              )}
                            </div>

                            <div
                              className="admin-form-group"
                              style={{ margin: 0 }}
                            >
                              <label className="admin-form-label">
                                {t("pharmacistOrdersPage.quantity")}{" "}
                                <span className="req">*</span>
                              </label>
                              <input
                                type="number"
                                min="1"
                                max={
                                  selectedAvail?.maxOrderableQuantity > 0
                                    ? selectedAvail.maxOrderableQuantity
                                    : undefined
                                }
                                step="1"
                                className={`admin-form-input ${
                                  errors[`items.${idx}.quantity`]
                                    ? "has-error"
                                    : ""
                                }`}
                                value={item.quantity}
                                onChange={(e) =>
                                  handleItemQuantityChange(idx, e.target.value)
                                }
                                disabled={submitting || editBlocked}
                              />
                              {errors[`items.${idx}.quantity`] && (
                                <span className="form-field-error">
                                  {errors[`items.${idx}.quantity`]}
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              className="delivery-remove-item-btn"
                              onClick={() => handleRemoveItem(idx)}
                              disabled={
                                items.length <= 1 || submitting || editBlocked
                              }
                              title={t("pharmacistOrdersPage.removeProductBtn")}
                              aria-label={t(
                                "pharmacistOrdersPage.removeProductBtn"
                              )}
                            >
                              <FiTrash2 size={15} />
                            </button>
                          </div>

                          {selectedProd && (
                            <div className="delivery-item-meta-strip">
                              <span>
                                {t("pharmacistOrdersPage.productName")}:{" "}
                                <strong>
                                  {getProductLocalizedName(selectedProd, isRTL)}
                                </strong>
                              </span>
                              <span>
                                {t("pharmacistOrdersPage.barcode")}:{" "}
                                <strong dir="ltr">
                                  {summaryRow.barcode || "—"}
                                </strong>
                              </span>
                              {selectedAvail && (
                                <span className="delivery-available-qty-inline">
                                  {t("pharmacistOrdersPage.availableQtyLabel")}:{" "}
                                  <span
                                    className={`delivery-product-option-badge ${
                                      !selectedAvail.isActive
                                        ? "unavailable"
                                        : selectedAvail.isOutOfStock
                                        ? "out-of-stock"
                                        : "in-stock"
                                    }`}
                                  >
                                    {selectedAvail.isActive
                                      ? selectedAvail.maxOrderableQuantity
                                      : t("pharmacistOrdersPage.unavailableBadge")}
                                  </span>
                                </span>
                              )}
                              <span>
                                {t("pharmacistOrdersPage.unitPrice")}:{" "}
                                <strong>
                                  {formatDeliveryOrderMoney(
                                    summaryRow.unitPrice,
                                    currency
                                  )}
                                </strong>
                              </span>
                              <span>
                                {t("pharmacistOrdersPage.quantity")}:{" "}
                                <strong>{summaryRow.quantity || 0}</strong>
                              </span>
                              <span>
                                {t("pharmacistOrdersPage.lineTotal")}:{" "}
                                <strong>
                                  {formatDeliveryOrderMoney(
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

                {/* 3. Discount & Shipping */}
                <div className="delivery-form-section">
                  <h4 className="delivery-form-section-title">
                    <FiDollarSign size={16} />
                    <span>
                      {t("pharmacistOrdersPage.discountAndShippingSection")}
                    </span>
                  </h4>

                  <div className="form-grid-three-columns">
                    <div className="admin-form-group">
                      <label
                        className="admin-form-label"
                        htmlFor="delivery-discount-type"
                      >
                        {t("pharmacistOrdersPage.discountType")}
                      </label>
                      <select
                        id="delivery-discount-type"
                        className={`admin-form-input ${
                          errors.discount_type ? "has-error" : ""
                        }`}
                        value={discountType}
                        onChange={(e) => {
                          const next = e.target.value;
                          setDiscountType(next);
                          if (next === "none") {
                            setDiscountValue("0");
                          }
                          clearFieldError("discount_type");
                          clearFieldError("discount_value");
                        }}
                        disabled={submitting || editBlocked}
                      >
                        <option value="fixed">
                          {t("pharmacistOrdersPage.discountFixed")}
                        </option>
                        <option value="percentage">
                          {t("pharmacistOrdersPage.discountPercentage")}
                        </option>
                        <option value="none">
                          {t("pharmacistOrdersPage.discountNone")}
                        </option>
                      </select>
                      {errors.discount_type && (
                        <span className="form-field-error">
                          {errors.discount_type}
                        </span>
                      )}
                    </div>

                    <div className="admin-form-group">
                      <label
                        className="admin-form-label"
                        htmlFor="delivery-discount-value"
                      >
                        {t("pharmacistOrdersPage.discountValue")}
                      </label>
                      <input
                        id="delivery-discount-value"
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
                          submitting ||
                          editBlocked ||
                          normalizeDiscountType(discountType) === "none"
                        }
                      />
                      {errors.discount_value && (
                        <span className="form-field-error">
                          {errors.discount_value}
                        </span>
                      )}
                    </div>

                    <div className="admin-form-group">
                      <label
                        className="admin-form-label"
                        htmlFor="delivery-shipping-fee"
                      >
                        {t("pharmacistOrdersPage.shippingFee")}
                      </label>
                      <input
                        id="delivery-shipping-fee"
                        type="number"
                        min="0"
                        step="0.01"
                        className={`admin-form-input ${
                          errors.shipping_fee ? "has-error" : ""
                        }`}
                        value={shippingFee}
                        onChange={(e) => {
                          setShippingFee(e.target.value);
                          clearFieldError("shipping_fee");
                        }}
                        disabled={submitting || editBlocked}
                      />
                      {errors.shipping_fee && (
                        <span className="form-field-error">
                          {errors.shipping_fee}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4. Customer Notes */}
                <div className="delivery-form-section">
                  <div className="admin-form-group">
                    <label
                      className="admin-form-label"
                      htmlFor="delivery-customer-notes"
                    >
                      {t("pharmacistOrdersPage.customerNotes")}
                    </label>
                    <textarea
                      id="delivery-customer-notes"
                      className={`admin-form-input ${
                        errors.customer_notes ? "has-error" : ""
                      }`}
                      placeholder={t(
                        "pharmacistOrdersPage.customerNotesPlaceholder"
                      )}
                      value={customerNotes}
                      onChange={(e) => {
                        setCustomerNotes(e.target.value);
                        clearFieldError("customer_notes");
                      }}
                      disabled={submitting || editBlocked}
                    />
                    {errors.customer_notes && (
                      <span className="form-field-error">
                        {errors.customer_notes}
                      </span>
                    )}
                  </div>
                </div>

                {/* Live Estimated Order Summary */}
                <div className="delivery-order-summary-box">
                  <h4 className="delivery-summary-title">
                    <FiDollarSign size={16} />
                    <span>{t("pharmacistOrdersPage.liveSummaryTitle")}</span>
                  </h4>
                  <div className="delivery-summary-rows">
                    <div className="delivery-summary-row">
                      <span>{t("pharmacistOrdersPage.subtotal")}</span>
                      <strong>
                        {formatDeliveryOrderMoney(
                          previewSummary.subtotal,
                          currency
                        )}
                      </strong>
                    </div>

                    <div className="delivery-summary-row">
                      <span>{t("pharmacistOrdersPage.discountAmountLabel")}</span>
                      <strong>
                        {formatDeliveryOrderMoney(
                          previewSummary.discountAmount,
                          currency
                        )}
                      </strong>
                    </div>

                    <div className="delivery-summary-row">
                      <span>{t("pharmacistOrdersPage.shippingFee")}</span>
                      <strong>
                        {formatDeliveryOrderMoney(
                          previewSummary.shippingFee,
                          currency
                        )}
                      </strong>
                    </div>

                    <div className="delivery-summary-row total-row">
                      <span>{t("pharmacistOrdersPage.totalAmount")}</span>
                      <strong>
                        {formatDeliveryOrderMoney(
                          previewSummary.totalAmount,
                          currency
                        )}
                      </strong>
                    </div>
                  </div>
                  <p className="delivery-summary-note">
                    {t("pharmacistOrdersPage.liveSummaryNote")}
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
              disabled={submitting}
            >
              {t("pharmacistOrdersPage.cancel")}
            </button>
            <button
              type="submit"
              className="form-submit-btn"
              disabled={submitting || loadingOrder || editBlocked}
            >
              {submitting
                ? t("pharmacistOrdersPage.savingDeliveryOrder")
                : isEditMode
                ? t("pharmacistOrdersPage.updateDeliveryOrderBtn")
                : t("pharmacistOrdersPage.saveDeliveryOrder")}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
