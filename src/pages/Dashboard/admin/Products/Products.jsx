import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "../../../../context/AuthContext";
import useTranslation from "../../../../hooks/useTranslation";
import { productService } from "../../../../services/productService";
import { batchService } from "../../../../services/batchService";
import { resolveLocalizedMessage } from "../../../../services/categoryService";
import ProductsTable from "./ProductsTable";
import ProductCardMobile from "./ProductCardMobile";
import ProductDetailsModal from "./ProductDetailsModal";
import {
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiPackage,
  FiPercent,
  FiRefreshCw,
  FiSearch,
  FiSlash,
} from "react-icons/fi";
import "./Products.css";

export default function Products() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Statistics States (independent from products table)
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Products & Pagination States
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const allProductsLoadedRef = useRef(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 5,
  });

  // UI & Filter States
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active" | "inactive"
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Details Modal State
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Batch Totals Fallback Map (used when backend does not yet return total_quantity)
  const [batchTotalsMap, setBatchTotalsMap] = useState({});
  const batchTotalsLoadedRef = useRef(false);

  // Toast State
  const [toast, setToast] = useState(null);
  const toastTimeoutRef = useRef(null);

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

  // Fetch Statistics independently (never blocks products list)
  const fetchStatistics = useCallback(async () => {
    if (!token) {
      setStatsLoading(false);
      return;
    }
    setStatsLoading(true);
    try {
      const response = await productService.getAdminProductStatistics(
        token,
        language
      );
      if (response && response.success !== false) {
        const data = response.data?.data || response.data || response;
        setStats(data);
      }
    } catch (err) {
      console.error("Error loading product statistics:", err);
      // Do not break the page if statistics fail
    } finally {
      setStatsLoading(false);
    }
  }, [token, language]);

  useEffect(() => {
    fetchStatistics();
  }, [fetchStatistics]);

  // Fetch batch current_quantity totals per product as fallback if API lacks total_quantity
  const fetchBatchTotals = useCallback(
    async (force = false) => {
      if (!token) return;
      if (batchTotalsLoadedRef.current && !force) return;

      try {
        const firstRes = await batchService.getAdminBatches(1, token, language);
        const firstBatches = Array.isArray(firstRes?.batches)
          ? firstRes.batches
          : [];
        const lastPage = Math.max(
          1,
          Number(firstRes?.pagination?.last_page) || 1
        );

        let allBatchesList = [...firstBatches];
        if (lastPage > 1) {
          const promises = [];
          for (let p = 2; p <= lastPage; p += 1) {
            promises.push(batchService.getAdminBatches(p, token, language));
          }
          const rest = await Promise.all(promises);
          rest.forEach((r) => {
            if (Array.isArray(r?.batches)) {
              allBatchesList = allBatchesList.concat(r.batches);
            }
          });
        }

        const seenBatchIds = new Set();
        const totals = {};
        for (const b of allBatchesList) {
          if (b?.id != null) {
            if (seenBatchIds.has(b.id)) continue;
            seenBatchIds.add(b.id);
          }
          const pid = b?.product_id ?? b?.product?.id;
          if (!pid) continue;
          if (!totals[pid]) {
            totals[pid] = { totalQuantity: 0, batchesCount: 0 };
          }
          totals[pid].totalQuantity += Number(b.current_quantity) || 0;
          totals[pid].batchesCount += 1;
        }

        setBatchTotalsMap(totals);
        batchTotalsLoadedRef.current = true;
      } catch (err) {
        console.error("Error aggregating batch quantities:", err);
      }
    },
    [token, language]
  );

  const trimmedSearch = searchQuery.toLowerCase().trim();
  const hasSearchOrFilter =
    trimmedSearch.length > 0 ||
    statusFilter !== "all" ||
    categoryFilter !== "all";

  // Fetch Products (single page when unfiltered; all pages cached when search/filter active)
  const fetchProducts = useCallback(
    async (isRefresh = false, forceReload = false) => {
      if (!token) {
        setProducts([]);
        setAllProducts([]);
        allProductsLoadedRef.current = false;
        setIsLoading(false);
        setIsRefreshing(false);
        setError(
          language === "ar"
            ? "يرجى تسجيل الدخول أولاً."
            : "Please log in first."
        );
        return;
      }

      if (
        hasSearchOrFilter &&
        allProductsLoadedRef.current &&
        !isRefresh &&
        !forceReload
      ) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
        setError(null);
      }

      try {
        if (hasSearchOrFilter) {
          const firstRes = await productService.getAdminProducts(
            1,
            token,
            language
          );
          const firstList = firstRes.products || [];
          const firstPag = firstRes.pagination;
          const lastPage = firstPag?.last_page || 1;

          let combined = [...firstList];
          if (lastPage > 1) {
            const promises = [];
            for (let p = 2; p <= lastPage; p += 1) {
              promises.push(
                productService.getAdminProducts(p, token, language)
              );
            }
            const rest = await Promise.all(promises);
            rest.forEach((res) => {
              if (res?.products) {
                combined = combined.concat(res.products);
              }
            });
          }

          setAllProducts(combined);
          allProductsLoadedRef.current = true;
          if (firstPag) {
            setPagination((prev) => ({
              ...prev,
              per_page: firstPag.per_page || prev.per_page,
            }));
          }
          setError(null);
        } else {
          const responseData = await productService.getAdminProducts(
            currentPage,
            token,
            language
          );
          const list = responseData.products || [];
          setProducts(list);
          setError(null);

          if (responseData.pagination) {
            setPagination(responseData.pagination);
            if (responseData.pagination.last_page <= 1) {
              setAllProducts(list);
              allProductsLoadedRef.current = true;
            } else if (isRefresh) {
              allProductsLoadedRef.current = false;
            }
          }
        }
      } catch (err) {
        console.error("Error loading admin products:", err);
        let errMsg =
          language === "ar"
            ? "فشل تحميل المنتجات."
            : "Failed to load products.";

        if (err.response) {
          if (err.response.status === 401) {
            errMsg =
              language === "ar"
                ? "جلسة العمل منتهية. يرجى تسجيل الدخول."
                : "Session expired. Please log in.";
          } else if (err.response.status === 403) {
            errMsg =
              language === "ar"
                ? "غير مصرح لك بالوصول لهذه الصفحة."
                : "Access forbidden. Unauthorized role.";
          } else {
            errMsg = resolveLocalizedMessage(
              err.response.data?.message,
              errMsg,
              language
            );
          }
        } else if (err.request) {
          errMsg =
            language === "ar"
              ? "خطأ في الاتصال بالشبكة."
              : "Network connection error.";
        }

        if (isRefresh) {
          showToast(errMsg, "error");
        } else {
          setError(errMsg);
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, currentPage, hasSearchOrFilter, language, showToast]
  );

  useEffect(() => {
    fetchProducts(false);
  }, [fetchProducts]);

  // Refresh both Statistics and Products together
  const handleRefresh = () => {
    if (isLoading || isRefreshing) return;
    allProductsLoadedRef.current = false;
    batchTotalsLoadedRef.current = false;
    fetchStatistics();
    fetchProducts(true, true);
    fetchBatchTotals(true);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleCategoryFilterChange = (e) => {
    setCategoryFilter(e.target.value);
    setCurrentPage(1);
  };

  // Extract unique categories from loaded products for the Category filter select
  const categoryOptions = useMemo(() => {
    const map = new Map();
    const source =
      allProductsLoadedRef.current && allProducts.length > 0
        ? allProducts
        : products;
    source.forEach((p) => {
      if (p.category && p.category.id !== undefined) {
        map.set(String(p.category.id), p.category);
      }
    });
    return Array.from(map.values());
  }, [products, allProducts]);

  const sourceProducts =
    hasSearchOrFilter && allProductsLoadedRef.current ? allProducts : products;

  const filteredProducts = useMemo(() => {
    return sourceProducts.filter((product) => {
      const isActive =
        product.status === "active" || product.is_active === true;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;

      if (
        categoryFilter !== "all" &&
        String(product.category?.id ?? "") !== String(categoryFilter)
      ) {
        return false;
      }

      if (!trimmedSearch) return true;
      return (
        (product.name_ar || "").toLowerCase().includes(trimmedSearch) ||
        (product.name_en || "").toLowerCase().includes(trimmedSearch) ||
        (product.barcode || "").toLowerCase().includes(trimmedSearch) ||
        (product.sku || "").toLowerCase().includes(trimmedSearch) ||
        (product.manufacturer || "").toLowerCase().includes(trimmedSearch)
      );
    });
  }, [sourceProducts, statusFilter, categoryFilter, trimmedSearch]);

  const perPage = pagination.per_page || 5;
  const effectivePagination = useMemo(() => {
    if (!hasSearchOrFilter) return pagination;
    const total = filteredProducts.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safeCurrent = Math.min(currentPage, lastPage);
    return {
      current_page: safeCurrent,
      last_page: lastPage,
      total,
      per_page: perPage,
    };
  }, [hasSearchOrFilter, pagination, filteredProducts.length, perPage, currentPage]);

  const displayedProducts = useMemo(() => {
    if (!hasSearchOrFilter) return filteredProducts;
    const startIdx = (effectivePagination.current_page - 1) * perPage;
    return filteredProducts.slice(startIdx, startIdx + perPage);
  }, [
    hasSearchOrFilter,
    filteredProducts,
    effectivePagination.current_page,
    perPage,
  ]);

  // If backend does not provide total_quantity on products, load batch totals fallback
  useEffect(() => {
    if (
      displayedProducts.length > 0 &&
      displayedProducts.some(
        (p) => p.total_quantity === undefined || p.total_quantity === null
      )
    ) {
      fetchBatchTotals(false);
    }
  }, [displayedProducts, fetchBatchTotals]);

  const enrichedProducts = useMemo(() => {
    return displayedProducts.map((p) => {
      const hasBackendQty =
        p.total_quantity !== undefined && p.total_quantity !== null;
      const fallback = batchTotalsMap[p.id];
      return {
        ...p,
        total_quantity: hasBackendQty
          ? Number(p.total_quantity)
          : fallback?.totalQuantity ?? 0,
        batches_count:
          p.batches_count !== undefined && p.batches_count !== null
            ? Number(p.batches_count)
            : fallback?.batchesCount,
      };
    });
  }, [displayedProducts, batchTotalsMap]);

  const handlePageChange = (newPage) => {
    if (
      newPage < 1 ||
      newPage > effectivePagination.last_page ||
      isLoading ||
      isRefreshing
    ) {
      return;
    }
    setCurrentPage(newPage);
  };

  return (
    <div
      className="products-management-container"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Global Toast Notification */}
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
          <h1 className="dashboard-page-title">{t("dashboard.products")}</h1>
          <p className="dashboard-page-subtitle">
            {t("dashboard.productsSubtitle")}
          </p>
        </div>
      </div>

      {/* 4 Statistics Cards */}
      <div className="products-stats-grid">
        <div className="product-stat-card">
          <div className="product-stat-icon total">
            <FiPackage size={22} />
          </div>
          <div className="product-stat-info">
            <span className="stat-label">{t("productsPage.totalProducts")}</span>
            {statsLoading ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">
                {stats?.total_products ?? "—"}
              </span>
            )}
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon active">
            <FiCheckCircle size={22} />
          </div>
          <div className="product-stat-info">
            <span className="stat-label">
              {t("productsPage.activeProducts")}
            </span>
            {statsLoading ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">
                {stats?.active_products ?? "—"}
              </span>
            )}
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon inactive">
            <FiSlash size={22} />
          </div>
          <div className="product-stat-info">
            <span className="stat-label">
              {t("productsPage.inactiveProducts")}
            </span>
            {statsLoading ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">
                {stats?.inactive_products ?? "—"}
              </span>
            )}
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon discounted">
            <FiPercent size={22} />
          </div>
          <div className="product-stat-info">
            <span className="stat-label">
              {t("productsPage.discountedProducts")}
            </span>
            {statsLoading ? (
              <div className="skeleton-pulse skeleton-stat-val" />
            ) : (
              <span className="stat-value">
                {stats?.discounted_products ?? "—"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Controls Row: Search, Status Filter, Category Filter & Refresh */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={t("productsPage.searchPlaceholder")}
            value={searchQuery}
            onChange={handleSearchChange}
            aria-label={t("productsPage.searchPlaceholder")}
          />
        </div>

        <div className="products-filters-group">
          <select
            className="status-filter-select"
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label={t("productsPage.filterByStatus")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("productsPage.filterAll")}</option>
            <option value="active">{t("productsPage.active")}</option>
            <option value="inactive">{t("productsPage.inactive")}</option>
          </select>

          <select
            className="status-filter-select"
            value={categoryFilter}
            onChange={handleCategoryFilterChange}
            aria-label={t("productsPage.filterByCategory")}
            disabled={isLoading || isRefreshing}
          >
            <option value="all">{t("productsPage.allCategories")}</option>
            {categoryOptions.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {isRTL
                  ? cat.name_ar || cat.name || cat.name_en
                  : cat.name_en || cat.name || cat.name_ar}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            title={t("productsPage.refresh")}
            aria-label={t("productsPage.refresh")}
          >
            <FiRefreshCw
              size={15}
              className={isLoading || isRefreshing ? "animate-spin" : ""}
            />
            <span>{t("productsPage.refresh")}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading || isRefreshing ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon animate-spin" />
          <p>{t("productsPage.loading")}</p>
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
            {t("productsPage.retry")}
          </button>
        </div>
      ) : sourceProducts.length === 0 ? (
        <div className="empty-state-card">
          <FiPackage size={44} className="empty-icon-svg" />
          <h3>{t("productsPage.emptyTitle")}</h3>
          <p>{t("productsPage.emptySubtitle")}</p>
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="empty-state-card">
          <FiSearch size={44} className="empty-icon-svg" />
          <h3>{t("productsPage.noResultsTitle")}</h3>
          <p>{t("productsPage.noResultsSubtitle")}</p>
          <button
            type="button"
            className="retry-action-btn"
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setCategoryFilter("all");
              setCurrentPage(1);
            }}
          >
            {t("productsPage.clearFilters")}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <ProductsTable
            products={enrichedProducts}
            onViewDetails={(prod) => {
              setSelectedProduct(prod);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          {/* Mobile Cards */}
          <ProductCardMobile
            products={enrichedProducts}
            onViewDetails={(prod) => {
              setSelectedProduct(prod);
              setIsDetailsOpen(true);
            }}
            language={language}
          />

          {/* Pagination (matching Purchases) */}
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
                <span>{t("productsPage.prevPage")}</span>
              </button>

              <span className="pagination-info">
                {t("productsPage.paginationInfo")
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
                <span>{t("productsPage.nextPage")}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Product Details Modal */}
      {isDetailsOpen && selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          isOpen={isDetailsOpen}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedProduct(null);
          }}
          token={token}
          language={language}
        />
      )}
    </div>
  );
}
