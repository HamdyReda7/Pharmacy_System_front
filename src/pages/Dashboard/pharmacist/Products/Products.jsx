import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { pharmacistProductService } from "../../../../services/pharmacistProductService";
import { pharmacistBatchesService } from "../../../../services/pharmacistBatchesService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import {
  enrichProductsWithBatchStock,
  getProductTotalQuantity,
  indexBatchesByProduct,
} from "./pharmacistInventoryHelpers";
import ProductsTable from "./ProductsTable";
import ProductCardMobile from "./ProductCardMobile";
import ProductDetailsModal from "./ProductDetailsModal";
import AddProductModal from "./AddProductModal";
import EditProductModal from "./EditProductModal";
import StatusConfirmModal from "./StatusConfirmModal";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiPackage,
  FiPlus,
  FiRefreshCw,
  FiSearch,
} from "react-icons/fi";
import "./Products.css";

export default function PharmacistProducts() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [allProductsLoaded, setAllProductsLoaded] = useState(false);
  const allProductsLoadedRef = useRef(false);
  const [batchesIndex, setBatchesIndex] = useState(() =>
    indexBatchesByProduct([])
  );
  const [batchesLoaded, setBatchesLoaded] = useState(false);
  const batchesLoadedRef = useRef(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 5,
    total: 0,
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  // Modals
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [detailsRefreshKey, setDetailsRefreshKey] = useState(0);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [statusTarget, setStatusTarget] = useState(null);
  const [statusTriggerRef, setStatusTriggerRef] = useState(null);
  const [isStatusConfirmOpen, setIsStatusConfirmOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState("");

  // Toast & Request sequencing
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);
  const requestSeqRef = useRef(0);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimeoutRef.current);
  }, []);

  const trimmedSearch = searchQuery.toLowerCase().trim();
  const hasSearchOrFilter =
    trimmedSearch.length > 0 ||
    statusFilter !== "all" ||
    stockFilter !== "all";

  // Fetch products: single page when unfiltered; all pages cached when search/filter active
  const fetchProducts = useCallback(
    async (isManualRefresh = false, forceReload = false) => {
      if (!token) {
        setProducts([]);
        setAllProducts([]);
        setAllProductsLoaded(false);
        allProductsLoadedRef.current = false;
        setBatchesIndex(indexBatchesByProduct([]));
        setBatchesLoaded(false);
        batchesLoadedRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const shouldFetchBatches =
        !batchesLoadedRef.current || isManualRefresh || forceReload;

      if (
        hasSearchOrFilter &&
        allProductsLoadedRef.current &&
        !shouldFetchBatches
      ) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const seq = ++requestSeqRef.current;

      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const batchesPromise = shouldFetchBatches
        ? pharmacistBatchesService.getAllBatches(token, language).catch((err) => {
            console.warn("Error fetching pharmacist batches for inventory:", err);
            return null;
          })
        : Promise.resolve(null);

      try {
        if (hasSearchOrFilter) {
          const [firstRes, allBatchesResult] = await Promise.all([
            pharmacistProductService.getProducts(1, token, language),
            batchesPromise,
          ]);
          if (seq !== requestSeqRef.current) return;

          if (Array.isArray(allBatchesResult)) {
            setBatchesIndex(indexBatchesByProduct(allBatchesResult));
            setBatchesLoaded(true);
            batchesLoadedRef.current = true;
          }

          const firstList = firstRes.products || [];
          const firstPag = firstRes.pagination;
          const lastPage = Math.max(1, Number(firstPag?.last_page) || 1);

          let combined = [...firstList];
          if (lastPage > 1) {
            const promises = [];
            for (let p = 2; p <= lastPage; p += 1) {
              promises.push(
                pharmacistProductService.getProducts(p, token, language)
              );
            }
            const rest = await Promise.all(promises);
            if (seq !== requestSeqRef.current) return;

            rest.forEach((r) => {
              if (Array.isArray(r?.products)) {
                combined = combined.concat(r.products);
              }
            });
          }

          setAllProducts(combined);
          setAllProductsLoaded(true);
          allProductsLoadedRef.current = true;
          if (firstPag) {
            setPagination((prev) => ({
              ...prev,
              per_page: firstPag.per_page || prev.per_page,
            }));
          }
          setError(null);
        } else {
          const [res, allBatchesResult] = await Promise.all([
            pharmacistProductService.getProducts(currentPage, token, language),
            batchesPromise,
          ]);
          if (seq !== requestSeqRef.current) return;

          if (Array.isArray(allBatchesResult)) {
            setBatchesIndex(indexBatchesByProduct(allBatchesResult));
            setBatchesLoaded(true);
            batchesLoadedRef.current = true;
          }

          const list = res.products || [];
          setProducts(list);
          setError(null);

          if (res.pagination) {
            setPagination(res.pagination);
            if (res.pagination.last_page <= 1) {
              setAllProducts(list);
              setAllProductsLoaded(true);
              allProductsLoadedRef.current = true;
            } else if (isManualRefresh) {
              setAllProductsLoaded(false);
              allProductsLoadedRef.current = false;
            }
          }
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        console.error("Error fetching pharmacist products:", err);
        setError(
          resolveLocalizedMessage(
            err?.response?.data?.message || err?.message,
            language === "ar"
              ? "تعذر تحميل قائمة المنتجات."
              : "Failed to load products list.",
            language
          )
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [token, currentPage, hasSearchOrFilter, language]
  );

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchProducts(false, false);
    });
  }, [fetchProducts]);

  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    setAllProductsLoaded(false);
    allProductsLoadedRef.current = false;
    batchesLoadedRef.current = false;
    fetchProducts(true, true);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleStockFilterChange = (e) => {
    setStockFilter(e.target.value);
    setCurrentPage(1);
  };

  // Derive known categories from loaded products
  const knownCategories = useMemo(() => {
    const map = new Map();
    const source =
      allProductsLoaded && allProducts.length > 0 ? allProducts : products;
    source.forEach((p) => {
      if (p?.category?.id) {
        map.set(p.category.id, p.category);
      }
    });
    return Array.from(map.values());
  }, [products, allProducts, allProductsLoaded]);

  const sourceProducts =
    hasSearchOrFilter && allProductsLoaded ? allProducts : products;

  const filteredProducts = useMemo(() => {
    return sourceProducts.filter((item) => {
      const isActive = item.status === "active" || item.is_active === true;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;

      if (stockFilter === "out_of_stock") {
        if (!batchesLoaded) return false;
        const totalQty = getProductTotalQuantity({
          product: item,
          batchesIndex,
          batchesLoaded,
        });
        if (totalQty !== 0) return false;
      }

      if (!trimmedSearch) return true;
      const nameAr = String(item.name_ar || "").toLowerCase();
      const nameEn = String(item.name_en || "").toLowerCase();
      const name = String(item.name || "").toLowerCase();
      const barcode = String(item.barcode || "").toLowerCase();
      const sku = String(item.sku || "").toLowerCase();
      const manufacturer = String(item.manufacturer || "").toLowerCase();
      return (
        nameAr.includes(trimmedSearch) ||
        nameEn.includes(trimmedSearch) ||
        name.includes(trimmedSearch) ||
        barcode.includes(trimmedSearch) ||
        sku.includes(trimmedSearch) ||
        manufacturer.includes(trimmedSearch)
      );
    });
  }, [sourceProducts, statusFilter, stockFilter, batchesIndex, batchesLoaded, trimmedSearch]);

  const perPage = pagination.per_page || 5;
  const effectivePagination = useMemo(() => {
    if (!hasSearchOrFilter) return pagination;
    const total = filteredProducts.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(Math.max(1, currentPage), lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      total,
      per_page: perPage,
    };
  }, [hasSearchOrFilter, pagination, filteredProducts.length, perPage, currentPage]);

  const displayedProducts = useMemo(() => {
    const paged = !hasSearchOrFilter
      ? filteredProducts
      : filteredProducts.slice(
          (effectivePagination.current_page - 1) * perPage,
          (effectivePagination.current_page - 1) * perPage + perPage
        );
    return enrichProductsWithBatchStock(paged, batchesIndex, batchesLoaded);
  }, [
    hasSearchOrFilter,
    filteredProducts,
    effectivePagination.current_page,
    perPage,
    batchesIndex,
    batchesLoaded,
  ]);

  const handlePageChange = (newPage) => {
    if (
      newPage < 1 ||
      newPage > (effectivePagination.last_page || 1) ||
      newPage === effectivePagination.current_page ||
      isLoading ||
      isRefreshing
    ) {
      return;
    }
    setCurrentPage(newPage);
  };

  const handleAddSuccess = (msg) => {
    setIsAddOpen(false);
    setAllProductsLoaded(false);
    allProductsLoadedRef.current = false;
    batchesLoadedRef.current = false;
    showToast(msg, "success");
    if (currentPage !== 1) {
      setCurrentPage(1);
    } else {
      fetchProducts(true, true);
    }
  };

  const handleEditSuccess = (msg) => {
    setIsEditOpen(false);
    setEditingProduct(null);
    setAllProductsLoaded(false);
    allProductsLoadedRef.current = false;
    batchesLoadedRef.current = false;
    showToast(msg, "success");
    fetchProducts(true, true);
    if (isDetailsOpen) {
      setDetailsRefreshKey((k) => k + 1);
    }
  };

  const openStatusConfirm = (product, triggerRef = null) => {
    setStatusTarget(product);
    setStatusTriggerRef(triggerRef);
    setStatusUpdateError("");
    setIsStatusConfirmOpen(true);
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget || !token) return;
    setIsUpdatingStatus(true);
    setStatusUpdateError("");

    const currentlyActive =
      statusTarget.status === "active" || statusTarget.is_active === true;
    const nextStatus = currentlyActive ? "inactive" : "active";

    try {
      const fd = new FormData();
      fd.append("name_ar", statusTarget.name_ar || statusTarget.name || "");
      fd.append("name_en", statusTarget.name_en || statusTarget.name || "");
      fd.append(
        "selling_price",
        statusTarget.selling_price !== undefined &&
          statusTarget.selling_price !== null
          ? String(statusTarget.selling_price)
          : "0"
      );
      fd.append(
        "discount_percentage",
        statusTarget.discount_percentage !== undefined &&
          statusTarget.discount_percentage !== null
          ? String(statusTarget.discount_percentage)
          : "0"
      );
      fd.append("status", nextStatus);

      const res = await pharmacistProductService.updateProduct(
        statusTarget.id,
        fd,
        token,
        language
      );

      setIsStatusConfirmOpen(false);
      setStatusTarget(null);
      setAllProductsLoaded(false);
      allProductsLoadedRef.current = false;
      batchesLoadedRef.current = false;
      showToast(
        resolveLocalizedMessage(
          res?.message,
          t("pharmacistProductsPage.statusUpdateSuccess"),
          language
        ),
        "success"
      );
      fetchProducts(true, true);
      if (isDetailsOpen && selectedProduct?.id === statusTarget.id) {
        setDetailsRefreshKey((k) => k + 1);
      }
    } catch (err) {
      console.error("Error updating product status:", err);
      setStatusUpdateError(
        resolveLocalizedMessage(
          err?.response?.data?.message || err?.message,
          t("pharmacistProductsPage.saveError"),
          language
        )
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="products-management-container" dir={isRTL ? "rtl" : "ltr"}>
      {/* Global Toast Notification (matching Admin Products) */}
      {toast && (
        <div
          className={`toast-notification ${toast.type} animate-toast-slide`}
          role="status"
          aria-live="polite"
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" />
            ) : (
              <FiAlertCircle className="toast-icon" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="products-header-row">
        <div>
          <h1 className="dashboard-page-title">
            {t("pharmacistProductsPage.title")}
          </h1>
          <p className="dashboard-page-subtitle">
            {t("pharmacistProductsPage.subtitle")}
          </p>
        </div>

        <button
          type="button"
          className="add-employee-primary-btn"
          onClick={() => setIsAddOpen(true)}
        >
          <FiPlus size={18} />
          <span>{t("pharmacistProductsPage.addProduct")}</span>
        </button>
      </div>

      {/* Controls Row */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("pharmacistProductsPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("pharmacistProductsPage.searchPlaceholder")}
          />
        </div>

        <div className="products-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("pharmacistProductsPage.filterByStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("pharmacistProductsPage.filterAll")}</option>
            <option value="active">{t("pharmacistProductsPage.active")}</option>
            <option value="inactive">{t("pharmacistProductsPage.inactive")}</option>
          </select>

          <select
            className="status-filter-select"
            value={stockFilter}
            onChange={handleStockFilterChange}
            aria-label={t("pharmacistProductsPage.filterByStock")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("pharmacistProductsPage.filterAll")}</option>
            <option value="out_of_stock">
              {t("pharmacistProductsPage.outOfStock")}
            </option>
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("pharmacistProductsPage.refresh")}
            aria-label={t("pharmacistProductsPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("pharmacistProductsPage.refresh")}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("pharmacistProductsPage.loading")}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => fetchProducts(false, true)}
          >
            {t("pharmacistProductsPage.retry")}
          </button>
        </div>
      ) : sourceProducts.length === 0 ? (
        <div className="empty-state-card">
          <FiPackage size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistProductsPage.emptyTitle")}</h3>
          <p>{t("pharmacistProductsPage.emptySubtitle")}</p>
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("pharmacistProductsPage.noResultsTitle")}</h3>
          <p>{t("pharmacistProductsPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setStockFilter("all");
              setCurrentPage(1);
            }}
          >
            {t("pharmacistProductsPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          <ProductsTable
            products={displayedProducts}
            batchesIndex={batchesIndex}
            batchesLoaded={batchesLoaded}
            onViewDetails={(prod) => {
              setSelectedProduct(prod);
              setIsDetailsOpen(true);
            }}
            onEdit={(prod) => {
              setEditingProduct(prod);
              setIsEditOpen(true);
            }}
            onToggleStatus={openStatusConfirm}
            language={language}
          />

          <ProductCardMobile
            products={displayedProducts}
            batchesIndex={batchesIndex}
            batchesLoaded={batchesLoaded}
            onViewDetails={(prod) => {
              setSelectedProduct(prod);
              setIsDetailsOpen(true);
            }}
            onEdit={(prod) => {
              setEditingProduct(prod);
              setIsEditOpen(true);
            }}
            onToggleStatus={openStatusConfirm}
            language={language}
          />

          {/* Pagination */}
          {effectivePagination.last_page > 1 && (
            <div className="pagination-row">
              <button
                type="button"
                className="pagination-btn"
                disabled={effectivePagination.current_page <= 1}
                onClick={() =>
                  handlePageChange(effectivePagination.current_page - 1)
                }
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{t("pharmacistProductsPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("pharmacistProductsPage.paginationInfo")
                  .replace("{current}", effectivePagination.current_page)
                  .replace("{last}", effectivePagination.last_page)
                  .replace("{total}", effectivePagination.total)}
              </span>

              <button
                type="button"
                className="pagination-btn"
                disabled={
                  effectivePagination.current_page >=
                  effectivePagination.last_page
                }
                onClick={() =>
                  handlePageChange(effectivePagination.current_page + 1)
                }
              >
                <span>{t("pharmacistProductsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Details Modal */}
      {isDetailsOpen && selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          batchesIndex={batchesIndex}
          batchesLoaded={batchesLoaded}
          onBatchesUpdated={(nextIndex) => {
            setBatchesIndex(nextIndex);
            setBatchesLoaded(true);
            batchesLoadedRef.current = true;
          }}
          isOpen={isDetailsOpen}
          refreshKey={detailsRefreshKey}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedProduct(null);
          }}
          onEdit={(prod) => {
            setEditingProduct(prod);
            setIsEditOpen(true);
          }}
          token={token}
          language={language}
        />
      )}

      {/* Add Modal */}
      <AddProductModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSuccess={handleAddSuccess}
        categories={knownCategories}
        token={token}
        language={language}
      />

      {/* Edit Modal */}
      <EditProductModal
        isOpen={isEditOpen}
        product={editingProduct}
        onClose={() => {
          setIsEditOpen(false);
          setEditingProduct(null);
        }}
        onSuccess={handleEditSuccess}
        token={token}
        language={language}
      />

      {/* Activate / Deactivate Confirmation Modal */}
      <StatusConfirmModal
        isOpen={isStatusConfirmOpen}
        onClose={() => {
          if (!isUpdatingStatus) {
            setIsStatusConfirmOpen(false);
            setStatusTarget(null);
          }
        }}
        onConfirm={handleConfirmStatusChange}
        product={statusTarget}
        isUpdating={isUpdatingStatus}
        error={statusUpdateError}
        language={language}
        triggerRef={statusTriggerRef}
      />
    </div>
  );
}
