import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FiSearch,
  FiX,
  FiAlertCircle,
  FiCheckCircle,
  FiPackage,
} from "react-icons/fi";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import ProductCard from "../../components/ProductCard/ProductCard";
import QuickViewModal from "../../components/QuickViewModal/QuickViewModal";
import MobileViewToggle from "../../components/MobileViewToggle/MobileViewToggle";
import useTranslation from "../../hooks/useTranslation";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { usePublicCategories } from "../../context/PublicCategoriesContext";
import { productService } from "../../services/productService";
import "../Shop/Shop.css";
import "./CategoryProducts.css";

function safeDecodeSlug(rawSlug) {
  if (!rawSlug) return "";
  try {
    return decodeURIComponent(rawSlug);
  } catch {
    return rawSlug;
  }
}

const FOOTER_CATEGORY_ALIASES = {
  medicine: {
    labelKey: "categories.medicine",
    keywords: ["medicine", "medicines", "therapeutic", "drug", "drugs", "الأدوية", "ادوية", "أدوية", "علاجية"],
  },
  vitamins: {
    labelKey: "categories.vitamins",
    keywords: ["vitamin", "vitamins", "supplement", "supplements", "فيتامين", "فيتامينات", "مكملات"],
  },
  skincare: {
    labelKey: "categories.skincare",
    keywords: ["skincare", "skin care", "skin", "بشرة", "العناية بالبشرة", "تجميل"],
  },
};

function CategoryProductsView({ decodedSlug }) {
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const { addItem } = useCart();
  const { wishlistItems, isFavorite, isPending, toggleWishlist } = useWishlist();
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetchCategories,
    getCategoryName,
  } = usePublicCategories();

  const isRTL = language === "ar";

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [toast, setToast] = useState(null);
  const [toastType, setToastType] = useState("success");

  const loadProducts = useCallback(async ({ force = false } = {}) => {
    setProductsLoading(true);
    setProductsError("");
    try {
      const data = await productService.getProducts({ force });
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading category products:", err);
      setProductsError(err?.message || "Failed to load products");
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    productService
      .getProducts()
      .then((data) => {
        if (active) {
          setProducts(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        if (active) {
          console.error("Error loading category products:", err);
          setProductsError(err?.message || "Failed to load products");
        }
      })
      .finally(() => {
        if (active) {
          setProductsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const normalizedSlug = decodedSlug.trim().toLowerCase();
  const aliasMeta = FOOTER_CATEGORY_ALIASES[normalizedSlug] || null;

  const matchedCategory = useMemo(() => {
    if (!decodedSlug || categories.length === 0) return null;
    const normalized = decodedSlug.trim();
    const exactMatch =
      categories.find(
        (cat) =>
          (cat.slug && String(cat.slug).trim() === normalized) ||
          String(cat.id) === normalized
      ) || null;
    if (exactMatch) return exactMatch;

    // Fallback keyword match only for known storefront footer category aliases
    // so /categories/medicine maps to live backend categories like "therapeutic-medicines".
    if (aliasMeta) {
      return (
        categories.find((cat) => {
          const hay = [cat.slug, cat.name_ar, cat.name_en, cat.name]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return aliasMeta.keywords.some((kw) => hay.includes(kw.toLowerCase()));
        }) || null
      );
    }

    return null;
  }, [categories, decodedSlug, aliasMeta]);

  const categoryDisplayName = matchedCategory
    ? getCategoryName(matchedCategory)
    : aliasMeta
    ? t(aliasMeta.labelKey)
    : "";

  // Client-side filtering strictly by matched category ID (Backend has no category filter param)
  const categoryProducts = useMemo(() => {
    if (!matchedCategory) return [];
    const targetId = String(matchedCategory.id);
    return products.filter(
      (product) =>
        product?.category &&
        product.category.id !== undefined &&
        product.category.id !== null &&
        String(product.category.id) === targetId
    );
  }, [products, matchedCategory]);

  const filteredProducts = useMemo(() => {
    let result = [...categoryProducts];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((p) => {
        const nameEn = (p.name?.en || "").toLowerCase();
        const nameAr = (p.name?.ar || "").toLowerCase();
        const brand = (p.brand || "").toLowerCase();
        const barcode = (p.barcode || "").toLowerCase();
        const descEn = (p.description?.en || "").toLowerCase();
        const descAr = (p.description?.ar || "").toLowerCase();

        return (
          nameEn.includes(q) ||
          nameAr.includes(q) ||
          brand.includes(q) ||
          barcode.includes(q) ||
          descEn.includes(q) ||
          descAr.includes(q)
        );
      });
    }

    switch (sortBy) {
      case "price-asc":
        result.sort(
          (a, b) => (a.final_price ?? a.price) - (b.final_price ?? b.price)
        );
        break;
      case "price-desc":
        result.sort(
          (a, b) => (b.final_price ?? b.price) - (a.final_price ?? a.price)
        );
        break;
      case "offers":
        result.sort(
          (a, b) => (b.has_discount ? 1 : 0) - (a.has_discount ? 1 : 0)
        );
        break;
      case "newest":
      default:
        result.sort((a, b) => Number(b.id) - Number(a.id));
        break;
    }

    return result;
  }, [categoryProducts, searchQuery, sortBy]);

  const showToast = (message, type = "success") => {
    setToast(message);
    setToastType(type);
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const handleToggleWishlist = async (productId, e) => {
    e?.stopPropagation?.();
    const product =
      categoryProducts.find((p) => String(p.id) === String(productId)) ||
      selectedProduct;
    if (!product) return;

    const result = await toggleWishlist(product);
    if (result?.reason === "unauthenticated") {
      navigate("/login", { state: { toastError: t("favorites.loginRequired") } });
      return;
    }
    if (result?.ok) {
      showToast(result.message, result.action === "removed" ? "info" : "success");
    } else if (result?.reason === "error") {
      showToast(result.message || t("favorites.actionError"), "error");
    }
  };

  const handleAddToCart = (product, e, qty = 1) => {
    e?.stopPropagation?.();
    const res = addItem(product, qty);
    if (res && res.ok === false) {
      if (res.reason === "out_of_stock") {
        showToast(t("productStock.unavailableMessage"), "error");
      } else if (res.reason === "max_stock") {
        showToast(t("productStock.maxInCartMessage"), "error");
      } else {
        showToast(t("productStock.exceedsAvailableToast"), "error");
      }
      return;
    }
    showToast(t("categoryPage.addedToCart"), "success");
  };

  const openQuickView = (product, e) => {
    e.stopPropagation();
    const isViewDetailsClick =
      e.target.closest(".btn-view-details") ||
      e.target.closest(".card-title") ||
      (e.target.closest(".card-image-wrapper") &&
        !e.target.closest(".quick-view-hover-btn"));

    if (isViewDetailsClick) {
      navigate(`/product/${product.id}`);
    } else {
      setSelectedProduct(product);
    }
  };

  const resultsLabel =
    filteredProducts.length === 1
      ? t("categoryPage.showingResultsSingular")
      : t("categoryPage.showingResults").replace(
          "{count}",
          String(filteredProducts.length)
        );

  const isLoading = categoriesLoading || productsLoading;

  return (
    <div
      className="shop-page-wrapper category-products-page"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <Navbar />

      {/* HERO SECTION */}
      <section className="shop-hero-section category-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">{t("categoryPage.categories")}</span>
            <h1 className="shop-hero-title">
              {categoriesLoading
                ? t("categories.loading")
                : categoryDisplayName
                ? categoryDisplayName
                : categoriesError
                ? t("categories.errorTitle")
                : t("categoryPage.notFoundTitle")}
            </h1>

            <nav
              className="shop-hero-breadcrumb"
              aria-label="Breadcrumb"
            >
              <Link to="/" className="breadcrumb-link">
                {t("categoryPage.home")}
              </Link>
              <span className="breadcrumb-separator">/</span>
              <Link to="/shop" className="breadcrumb-link">
                {t("categoryPage.backToShop")}
              </Link>
              {matchedCategory && (
                <>
                  <span className="breadcrumb-separator">/</span>
                  <span className="breadcrumb-active">{categoryDisplayName}</span>
                </>
              )}
            </nav>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <main className="shop-main-content category-main-content">
        <div className="shop-container">
          {/* Categories Error State */}
          {!categoriesLoading && categoriesError && (
            <div className="shop-error-state-card category-page-state" role="alert">
              <FiAlertCircle className="error-icon" />
              <h2 className="error-title">{t("categories.errorTitle")}</h2>
              <p className="error-description">{t("categories.errorDesc")}</p>
              <button
                type="button"
                className="error-retry-btn"
                onClick={() => refetchCategories({ force: true })}
              >
                {t("categories.retry")}
              </button>
            </div>
          )}

          {/* Category Not Found State */}
          {!categoriesLoading && !categoriesError && !matchedCategory && (
            <div className="shop-empty-state-card category-page-state">
              <div className="empty-icon-wrapper">
                <FiPackage size={44} />
              </div>
              <h2 className="empty-title">{t("categoryPage.notFoundTitle")}</h2>
              <p className="empty-description">
                {t("categoryPage.notFoundDesc")}
              </p>
              <div className="category-state-actions">
                <Link to="/shop" className="empty-clear-btn category-action-link">
                  {t("categoryPage.backToShop")}
                </Link>
                <Link to="/" className="category-secondary-link">
                  {t("categoryPage.backHome")}
                </Link>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {isLoading && !categoriesError && (
            <div
              className="products-grid"
              aria-busy="true"
              aria-label={t("categoryPage.loadingProducts")}
            >
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="product-card skeleton">
                  <div
                    className="card-image-wrapper skeleton-pulse"
                    style={{ height: "220px" }}
                  />
                  <div className="card-body">
                    <div
                      className="skeleton-line skeleton-pulse"
                      style={{ width: "35%", height: "14px" }}
                    />
                    <div
                      className="skeleton-line skeleton-pulse"
                      style={{ width: "80%", height: "20px", marginTop: "10px" }}
                    />
                    <div
                      className="skeleton-line skeleton-pulse"
                      style={{ width: "50%", height: "15px", marginTop: "12px" }}
                    />
                    <div
                      className="skeleton-buttons"
                      style={{ marginTop: "20px", height: "40px" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Products Error State */}
          {!categoriesLoading &&
            !categoriesError &&
            matchedCategory &&
            !productsLoading &&
            productsError && (
              <div
                className="shop-error-state-card category-page-state"
                role="alert"
              >
                <FiAlertCircle className="error-icon" />
                <h2 className="error-title">{t("categoryPage.errorTitle")}</h2>
                <p className="error-description">
                  {t("categoryPage.errorDesc")}
                </p>
                <button
                  type="button"
                  className="error-retry-btn"
                  onClick={() => loadProducts({ force: true })}
                >
                  {t("categoryPage.retry")}
                </button>
              </div>
            )}

          {/* Empty Category State (0 products in this category) — Centered Static Card */}
          {!isLoading &&
            !categoriesError &&
            !productsError &&
            matchedCategory &&
            categoryProducts.length === 0 && (
              <div className="shop-empty-state-card category-page-state category-empty-card">
                <div className="empty-icon-wrapper category-empty-icon">
                  <FiPackage size={44} />
                </div>
                <h2 className="empty-title category-empty-title">
                  {t("categoryPage.emptyTitle")}
                </h2>
                <p className="empty-description">{t("categoryPage.emptyDesc")}</p>
                <div className="category-state-actions">
                  <Link
                    to="/shop"
                    className="empty-clear-btn category-action-link"
                  >
                    {t("categoryPage.backToShop")}
                  </Link>
                  <Link to="/" className="category-secondary-link">
                    {t("categoryPage.backHome")}
                  </Link>
                </div>
              </div>
            )}

          {/* Category Has Products: Search, Sort, Counter & Grid */}
          {!isLoading &&
            !categoriesError &&
            !productsError &&
            matchedCategory &&
            categoryProducts.length > 0 && (
              <>
                <div className="shop-toolbar-wrapper">
                  <div className="search-bar-box">
                    <FiSearch className="search-icon" />
                    <input
                      type="text"
                      placeholder={t("categoryPage.searchPlaceholder")}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="search-input"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="search-clear-btn"
                        aria-label={t("categoryPage.clearSearch")}
                        onClick={() => setSearchQuery("")}
                      >
                        <FiX size={16} />
                      </button>
                    )}
                  </div>

                  <div className="shop-controls-row">
                    <div className="sort-dropdown-box">
                      <label htmlFor="category-sort-select" className="sort-label">
                        {t("categoryPage.sortLabel")}:
                      </label>
                      <select
                        id="category-sort-select"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="sort-select"
                      >
                        <option value="newest">
                          {t("categoryPage.sortNewest")}
                        </option>
                        <option value="price-asc">
                          {t("categoryPage.sortPriceLowHigh")}
                        </option>
                        <option value="price-desc">
                          {t("categoryPage.sortPriceHighLow")}
                        </option>
                        <option value="offers">
                          {t("categoryPage.sortOffers")}
                        </option>
                      </select>
                    </div>

                    <MobileViewToggle
                      value={viewMode}
                      onChange={setViewMode}
                      language={language}
                    />
                  </div>
                </div>

                <div className="products-counter-row">
                  <div className="counter-info">
                    <p className="results-count">{resultsLabel}</p>
                  </div>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="shop-empty-state-card category-page-state">
                    <div className="empty-icon-wrapper">
                      <FiSearch size={42} />
                    </div>
                    <h2 className="empty-title">
                      {t("categoryPage.noSearchResultsTitle")}
                    </h2>
                    <p className="empty-description">
                      {t("categoryPage.noSearchResultsDesc")}
                    </p>
                    <button
                      type="button"
                      className="empty-clear-btn"
                      onClick={() => setSearchQuery("")}
                    >
                      {t("categoryPage.clearSearch")}
                    </button>
                  </div>
                ) : (
                  <div
                    className={`products-grid ${
                      viewMode === "single"
                        ? "mobile-single-col"
                        : "mobile-grid-col"
                    }`}
                  >
                    {filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        language={language}
                        isWishlisted={isFavorite(product.id)}
                        isWishlistPending={isPending(product.id)}
                        onToggleWishlist={handleToggleWishlist}
                        onQuickView={openQuickView}
                        onAddToCart={handleAddToCart}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
        </div>
      </main>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className={`toast-notification ${toastType} animate-toast-slide`}>
          <div className="toast-content">
            {toastType === "error" ? (
              <FiAlertCircle className="toast-icon" />
            ) : (
              <FiCheckCircle className="toast-icon" />
            )}
            <span>{toast}</span>
          </div>
        </div>
      )}

      {/* QUICK VIEW MODAL */}
      {selectedProduct && (
        <QuickViewModal
          product={selectedProduct}
          language={language}
          wishlist={wishlistItems.map((item) => item.id)}
          isWishlistPending={isPending(selectedProduct.id)}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      <Footer />
    </div>
  );
}

export default function CategoryProducts() {
  const { slug } = useParams();
  const decodedSlug = safeDecodeSlug(slug);
  return <CategoryProductsView key={decodedSlug} decodedSlug={decodedSlug} />;
}
