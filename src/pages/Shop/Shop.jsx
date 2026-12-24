import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Shop.css";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import ProductCard from "../../components/ProductCard/ProductCard";
import QuickViewModal from "../../components/QuickViewModal/QuickViewModal";
import MobileViewToggle from "../../components/MobileViewToggle/MobileViewToggle";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { productService } from "../../services/productService";
import {
  FiSearch,
  FiX,
  FiShoppingBag,
  FiStar,
  FiTrendingUp,
  FiTag,
  FiAlertCircle,
  FiGrid,
  FiCheckCircle
} from "react-icons/fi";

const shopTranslations = {
  en: {
    title: "Pharmacy Shop",
    subtitle: "Find certified medicines, wellness essentials, skincare and medical devices.",
    home: "Home",
    shop: "Shop",
    totalProducts: "Total Products",
    categories: "Categories",
    offers: "Offers Only",
    featured: "Featured Products",
    searchPlaceholder: "Search products...",
    all: "All Products",
    viewMode: "View mode",
    gridView: "Two columns",
    singleView: "Single column",
    filterByCategory: "Categories",
    sortLabel: "Sort By",
    sortNewest: "Newest",
    sortPriceLowHigh: "Price: Low to High",
    sortPriceHighLow: "Price: High to Low",
    sortRating: "Highest Rating",
    sortReviews: "Most Reviewed",
    sortOffers: "Offers Only",
    sortFeatured: "Featured First",
    showingResults: "Showing {count} products",
    outOfStock: "Out of Stock",
    inStock: "In Stock",
    addToCart: "Add to Cart",
    viewDetails: "View Details",
    quickView: "Quick View",
    off: "OFF",
    prev: "Previous",
    next: "Next",
    noProductsFound: "No Products Found",
    noProductsDesc: "We couldn't find any products matching your search criteria. Try modifying your filters or search terms.",
    clearFilters: "Clear Filters",
    errorTitle: "Failed to Load Products",
    errorDesc: "Something went wrong while fetching products. Please check your internet connection and try again.",
    retryBtn: "Retry Now",
    loadingProducts: "Loading products...",
    addedToCart: "Product added to cart successfully",
    addedToWishlist: "Added to wishlist!",
    removedFromWishlist: "Removed from wishlist!",
    currency: "EGP"
  },
  ar: {
    title: "متجر الصيدلية",
    subtitle: "اعثر على الأدوية المعتمدة، مستلزمات العناية، مستحضرات التجميل والأجهزة الطبية.",
    home: "الرئيسية",
    shop: "المتجر",
    totalProducts: "إجمالي المنتجات",
    categories: "الفئات",
    offers: "العروض فقط",
    featured: "المنتجات المميزة",
    searchPlaceholder: "ابحث عن منتج...",
     all: "كل المنتجات",
    viewMode: "طريقة العرض",
    gridView: "عمودين (منتجين)",
    singleView: "عمود واحد (منتج)",
    filterByCategory: "الأقسام",
    sortLabel: "ترتيب حسب",
    sortNewest: "الأحدث",
    sortPriceLowHigh: "السعر: من الأقل إلى الأعلى",
    sortPriceHighLow: "السعر: من الأعلى إلى الأقل",
    sortRating: "الأعلى تقييماً",
    sortReviews: "الأكثر مراجعة",
    sortOffers: "العروض فقط",
    sortFeatured: "المميزة أولاً",
    showingResults: "عرض {count} منتج",
    outOfStock: "نفذت الكمية",
    inStock: "متوفر",
    addToCart: "أضف إلى السلة",
    viewDetails: "عرض التفاصيل",
    quickView: "نظرة سريعة",
    off: "خصم",
    prev: "السابق",
    next: "التالي",
    noProductsFound: "لم يتم العثور على منتجات",
    noProductsDesc: "لم نتمكن من العثور على أي منتجات تطابق معايير البحث. يرجى تعديل خيارات التصفية.",
    clearFilters: "مسح التصفية",
    errorTitle: "فشل تحميل المنتجات",
    errorDesc: "حدث خطأ ما أثناء جلب المنتجات. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.",
    retryBtn: "إعادة المحاولة",
    loadingProducts: "جاري تحميل المنتجات...",
    addedToCart: "تمت إضافة المنتج إلى السلة بنجاح",
    addedToWishlist: "تمت الإضافة للمفضلة!",
    removedFromWishlist: "تمت الإزالة من المفضلة!",
    currency: "ج.م"
  }
};

export default function Shop() {
  const navigate = useNavigate();
  const { language, t: globalT } = useTranslation();
  const { addItem } = useCart();
  const { wishlistItems, isFavorite, isPending, toggleWishlist } = useWishlist();

  const isRTL = useMemo(() => {
    return language === "ar" || document.documentElement.dir === "rtl";
  }, [language]);

  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [mobileViewMode, setMobileViewMode] = useState("grid"); // "grid" (2 cols default) | "single" (1 col)

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartToast, setCartToast] = useState(null);
  const [toastType, setToastType] = useState("success");

  const gridRef = useRef(null);

  const t = (key, params = {}) => {
    let text = shopTranslations[language]?.[key] || shopTranslations["en"][key] || key;
    Object.keys(params).forEach(pKey => {
      text = text.replace(`{${pKey}}`, params[pKey]);
    });
    return text;
  };

  const fetchProducts = async ({ force = false } = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await productService.getProducts({ force });
      setProducts(data);
    } catch (err) {
      console.error("Error loading products:", err);
      setError(err.message || "Failed to load products");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const showToast = (message, type = "success") => {
    setCartToast(message);
    setToastType(type);
    setTimeout(() => {
      setCartToast(null);
    }, 3000);
  };

  const handleToggleWishlist = async (productId, e) => {
    e.stopPropagation();
    const product = products.find(p => String(p.id) === String(productId)) || selectedProduct;
    if (!product) return;
    const result = await toggleWishlist(product);
    if (result?.reason === "unauthenticated") {
      navigate("/login", { state: { toastError: globalT("favorites.loginRequired") } });
      return;
    }
    if (result?.ok) {
      showToast(result.message, result.action === "removed" ? "info" : "success");
    } else if (result?.reason === "error") {
      showToast(result.message || globalT("favorites.actionError"), "error");
    }
  };

  const handleAddToCart = (product, e, qty = 1) => {
    e?.stopPropagation?.();
    const res = addItem(product, qty);
    if (res && res.ok === false) {
      if (res.reason === "out_of_stock") {
        showToast(globalT("productStock.unavailableMessage"), "error");
      } else if (res.reason === "max_stock") {
        showToast(globalT("productStock.maxInCartMessage"), "error");
      } else {
        showToast(globalT("productStock.exceedsAvailableToast"), "error");
      }
      return;
    }
    showToast(t("addedToCart"), "success");
  };

  const categoriesList = useMemo(() => {
    const map = new Map();
    products.forEach(p => {
      if (p.category && p.category.slug) {
        const existing = map.get(p.category.slug);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(p.category.slug, {
            slug: p.category.slug,
            name: p.category.name,
            count: 1,
          });
        }
      }
    });
    return Array.from(map.values());
  }, [products]);

  const stats = useMemo(() => {
    const total = products.length;
    const catCount = categoriesList.length;
    const offers = products.filter(p => p.has_discount).length;
    const featured = products.filter(p => p.is_featured).length;
    return { total, catCount, offers, featured };
  }, [products, categoriesList]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (selectedCategory !== "all") {
      result = result.filter(p => p.category && p.category.slug === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(p => {
        const nameEn = (p.name?.en || "").toLowerCase();
        const nameAr = (p.name?.ar || "").toLowerCase();
        const brand = (p.brand || "").toLowerCase();
        const barcode = (p.barcode || "").toLowerCase();
        const catEn = (p.category?.name?.en || "").toLowerCase();
        const catAr = (p.category?.name?.ar || "").toLowerCase();
        const descEn = (p.description?.en || "").toLowerCase();
        const descAr = (p.description?.ar || "").toLowerCase();

        return nameEn.includes(q) ||
          nameAr.includes(q) ||
          brand.includes(q) ||
          barcode.includes(q) ||
          catEn.includes(q) ||
          catAr.includes(q) ||
          descEn.includes(q) ||
          descAr.includes(q);
      });
    }

    switch (sortBy) {
      case "price-asc":
        result.sort((a, b) => (a.final_price ?? a.price) - (b.final_price ?? b.price));
        break;
      case "price-desc":
        result.sort((a, b) => (b.final_price ?? b.price) - (a.final_price ?? a.price));
        break;
      case "rating":
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "reviews":
        result.sort((a, b) => (b.reviews_count || 0) - (a.reviews_count || 0));
        break;
      case "offers":
        result.sort((a, b) => (b.has_discount ? 1 : 0) - (a.has_discount ? 1 : 0));
        break;
      case "featured":
        result.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
        break;
      case "newest":
      default:
        result.sort((a, b) => b.id - a.id);
        break;
    }

    return result;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const openQuickView = (product, e) => {
    e.stopPropagation();

    // Check if the click target or its parent matches the "View Details" button, the card title, 
    // or the card image wrapper (excluding the hover quick-view button)
    const isViewDetailsClick = e.target.closest(".btn-view-details") ||
      e.target.closest(".card-title") ||
      (e.target.closest(".card-image-wrapper") && !e.target.closest(".quick-view-hover-btn"));

    if (isViewDetailsClick) {
      navigate(`/product/${product.id}`);
    } else {
      setSelectedProduct(product);
    }
  };

  const closeQuickView = () => {
    setSelectedProduct(null);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSortBy("newest");
  };

  return (
    <div className="shop-page-wrapper" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      {/* 1. HERO SECTION */}
      <section className="shop-hero-section">
        <div className="shop-hero-container">
          <div className="shop-hero-content">
            <span className="shop-hero-badge">
              <FiTrendingUp className="badge-icon" />
              {t("title")}
            </span>
            <h1 className="shop-hero-title">{t("title")}</h1>
            <p className="shop-hero-description">{t("subtitle")}</p>

            {/* Breadcrumb */}
            <div className="shop-hero-breadcrumb">
              <Link to="/" className="breadcrumb-link">{t("home")}</Link>
              <span className="breadcrumb-separator">/</span>
              <span className="breadcrumb-active">{t("shop")}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP STATISTICS */}
      <section className="shop-stats-section">
        <div className="shop-stats-container">
          {isLoading ? (
            <div className="stats-skeletons">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="stat-card skeleton-pulse" style={{ height: "100px" }}></div>
              ))}
            </div>
          ) : (
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon-wrapper blue">
                  <FiShoppingBag size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-label">{t("totalProducts")}</span>
                  <h3 className="stat-value">{stats.total}</h3>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon-wrapper teal">
                  <FiGrid size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-label">{t("categories")}</span>
                  <h3 className="stat-value">{stats.catCount}</h3>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon-wrapper orange">
                  <FiTag size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-label">{t("offers").replace(" Only", "")}</span>
                  <h3 className="stat-value">{stats.offers}</h3>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon-wrapper green">
                  <FiStar size={24} />
                </div>
                <div className="stat-info">
                  <span className="stat-label">{t("featured").replace(" Products", "")}</span>
                  <h3 className="stat-value">{stats.featured}</h3>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Grid Wrapper for scrolling */}
      <div ref={gridRef} className="shop-main-content">
        <div className="shop-container">

          {/* 3. SEARCH + SORT BAR */}
          <div className="shop-toolbar-wrapper">
            <div className="search-bar-box">
              <FiSearch className="search-icon" />
              <input
                type="text"
                placeholder={t("searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
              {searchQuery && (
                <button className="search-clear-btn" onClick={() => setSearchQuery("")}>
                  <FiX size={16} />
                </button>
              )}
            </div>

            {/* 5. SORT DROPDOWN + MOBILE VIEW TOGGLE */}
            <div className="shop-controls-row">
              <div className="sort-dropdown-box">
                <label htmlFor="shop-sort-select" className="sort-label">
                  {t("sortLabel")}:
                </label>
                <select
                  id="shop-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="sort-select"
                >
                  <option value="newest">{t("sortNewest")}</option>
                  <option value="price-asc">{t("sortPriceLowHigh")}</option>
                  <option value="price-desc">{t("sortPriceHighLow")}</option>
                  <option value="rating">{t("sortRating")}</option>
                  <option value="reviews">{t("sortReviews")}</option>
                  <option value="offers">{t("sortOffers")}</option>
                  <option value="featured">{t("sortFeatured")}</option>
                </select>
              </div>

              <MobileViewToggle
                value={mobileViewMode}
                onChange={setMobileViewMode}
                language={language}
              />
            </div>
          </div>

          {/* 4. REDESIGNED CATEGORIES FILTER */}
          <div className="categories-filter-card" role="region" aria-label={t("filterByCategory")}>
            <div className="categories-filter-wrapper">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                aria-pressed={selectedCategory === "all"}
                className={`category-filter-btn ${selectedCategory === "all" ? "active" : ""}`}
              >
                <span className="category-filter-label">{t("all")}</span>
                {!isLoading && products.length > 0 && (
                  <span className="category-filter-count">{products.length}</span>
                )}
              </button>
              {categoriesList.map((cat) => (
                <button
                  type="button"
                  key={cat.slug}
                  onClick={() => setSelectedCategory(cat.slug)}
                  aria-pressed={selectedCategory === cat.slug}
                  className={`category-filter-btn ${selectedCategory === cat.slug ? "active" : ""}`}
                >
                  <span className="category-filter-label">
                    {cat.name?.[language] || cat.name?.en || cat.name?.ar}
                  </span>
                  <span className="category-filter-count">{cat.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 6. PRODUCTS COUNTER */}
          <div className="products-counter-row">
            <div className="counter-info">
              {!isLoading && !error && (
                <p className="results-count">
                  {t("showingResults", { count: filteredProducts.length })}
                </p>
              )}
            </div>
          </div>

          {/* 7. PRODUCTS GRID */}
          <div className="shop-grid-area">
            {isLoading && (
              <div className="products-grid">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <div key={n} className="product-card skeleton">
                    <div className="card-image-wrapper skeleton-pulse" style={{ height: "220px" }}></div>
                    <div className="card-body">
                      <div className="skeleton-line skeleton-pulse" style={{ width: "35%", height: "14px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "80%", height: "20px", marginTop: "10px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "95%", height: "12px", marginTop: "8px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "50%", height: "15px", marginTop: "12px" }}></div>
                      <div className="skeleton-line skeleton-pulse" style={{ width: "40%", height: "22px", marginTop: "15px" }}></div>
                      <div className="skeleton-buttons" style={{ marginTop: "20px", height: "40px" }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="shop-error-state-card">
                <FiAlertCircle className="error-icon" />
                <h3 className="error-title">{t("errorTitle")}</h3>
                <p className="error-description">{error}</p>
                <button className="error-retry-btn" onClick={() => fetchProducts({ force: true })}>
                  {t("retryBtn")}
                </button>
              </div>
            )}

            {!isLoading && !error && filteredProducts.length === 0 && (
              <div className="shop-empty-state-card">
                <div className="empty-icon-wrapper">
                  <FiSearch size={48} />
                </div>
                <h3 className="empty-title">{t("noProductsFound")}</h3>
                <p className="empty-description">{t("noProductsDesc")}</p>
                <button className="empty-clear-btn" onClick={handleClearFilters}>
                  {t("clearFilters")}
                </button>
              </div>
            )}

            {!isLoading && !error && filteredProducts.length > 0 && (
              <div
                className={`products-grid ${mobileViewMode === "single" ? "mobile-single-col" : "mobile-grid-col"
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
          </div>
        </div>
      </div>

      {/* TOAST NOTIFICATION */}
      {cartToast && (
        <div className={`toast-notification ${toastType} animate-toast-slide`}>
          <div className="toast-content">
            {toastType === "error" ? (
              <FiAlertCircle className="toast-icon" />
            ) : (
              <FiCheckCircle className="toast-icon" />
            )}
            <span>{cartToast}</span>
          </div>
        </div>
      )}

      {/* 9. QUICK VIEW MODAL */}
      {selectedProduct && (
        <QuickViewModal
          product={selectedProduct}
          language={language}
          wishlist={wishlistItems.map(item => item.id)}
          isWishlistPending={isPending(selectedProduct.id)}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onClose={closeQuickView}
        />
      )}

      <Footer />
    </div>
  );
}
