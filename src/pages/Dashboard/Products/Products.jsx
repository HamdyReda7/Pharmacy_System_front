import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { productService } from "../../../services/productService";
import FloatingDropdown from "../../../components/FloatingDropdown/FloatingDropdown";
import { 
  FiActivity, 
  FiAlertCircle, 
  FiSearch, 
  FiChevronLeft, 
  FiChevronRight,
  FiPlus,
  FiEye,
  FiEdit2,
  FiTrash2,
  FiMoreVertical,
  FiX
} from "react-icons/fi";
import AddProductModal from "./AddProductModal";
import DeleteProductConfirmModal from "./DeleteProductConfirmModal";
import "./Products.css";

// Separate Table Row component for handling individual row states (like FloatingDropdown)
function ProductRow({ product, onViewDetails, onEdit, onDelete, language }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const triggerRef = useRef(null);

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    try {
      const options = { year: "numeric", month: "short", day: "numeric" };
      return new Date(dateString).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", options);
    } catch {
      return dateString;
    }
  };

  return (
    <tr>
      <td>
        <img 
          src={product.thumbnail} 
          alt={product.name[language] || product.name.en} 
          className="product-image-preview-circle" 
        />
      </td>
      <td>
        <div style={{ fontWeight: 600 }}>{product.name[language] || product.name.en}</div>
        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "2px" }}>{product.sku}</div>
      </td>
      <td>
        {product.category?.name?.[language] || product.category?.name?.en || "—"}
      </td>
      <td>
        {product.old_price ? (
          <span className="price-before-text">{product.old_price} {language === "ar" ? "ج.م" : "EGP"}</span>
        ) : "—"}
      </td>
      <td>
        <span className="price-after-text">{product.price} {language === "ar" ? "ج.م" : "EGP"}</span>
      </td>
      <td>
        {product.stock}
      </td>
      <td>
        <span className={`product-status-badge ${product.in_stock ? "instock" : "outofstock"}`}>
          {product.in_stock 
            ? (language === "ar" ? "متوفر" : "In Stock") 
            : (language === "ar" ? "نفذت الكمية" : "Out of Stock")}
        </span>
      </td>
      <td>
        {formatDate(product.created_at)}
      </td>
      <td>
        <div style={{ position: "relative" }}>
          <button 
            ref={triggerRef}
            type="button" 
            className="actions-trigger-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown(!showDropdown);
            }}
            aria-label="Actions"
          >
            <FiMoreVertical />
          </button>
          
          <FloatingDropdown
            triggerRef={triggerRef}
            isOpen={showDropdown}
            onClose={() => setShowDropdown(false)}
            dir={language === "ar" ? "rtl" : "ltr"}
          >
            <button 
              type="button" 
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onViewDetails(product);
              }}
            >
              <FiEye size={14} />
              <span>{language === "ar" ? "عرض التفاصيل" : "View Details"}</span>
            </button>

            <button 
              type="button" 
              className="actions-dropdown-item"
              onClick={() => {
                setShowDropdown(false);
                onEdit(product);
              }}
            >
              <FiEdit2 size={14} />
              <span>{language === "ar" ? "تعديل المنتج" : "Edit Product"}</span>
            </button>
            
            <button 
              type="button" 
              className="actions-dropdown-item danger"
              onClick={() => {
                setShowDropdown(false);
                onDelete(product, triggerRef);
              }}
            >
              <FiTrash2 size={14} />
              <span>{language === "ar" ? "حذف المنتج" : "Delete Product"}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function Products() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10
  });

  // UI States
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Add/Edit Product State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState(null);

  // Delete Product State
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteTriggerRef = useRef(null);

  // Add Product Button Ref & Toast
  const addProductBtnRef = useRef(null);
  const [toast, setToast] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const showToastMessage = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const fetchProducts = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const responseData = await productService.getAdminProducts(currentPage, token);
      setProducts(responseData.products || []);
      setPagination(responseData.pagination || {
        current_page: currentPage,
        last_page: 1,
        total: (responseData.products || []).length,
        per_page: 10
      });
    } catch (err) {
      console.error("Error loading products:", err);
      let errMsg = language === "ar" ? "فشل تحميل المنتجات." : "Failed to load products.";
      if (err.response) {
        if (err.response.status === 401) {
          errMsg = language === "ar" ? "جلسة العمل منتهية. يرجى تسجيل الدخول." : "Session expired. Please log in.";
        } else if (err.response.status === 403) {
          errMsg = language === "ar" ? "غير مصرح لك بالوصول لهذه الصفحة." : "Access forbidden. Unauthorized role.";
        } else {
          errMsg = err.response.data?.message || errMsg;
        }
      } else if (err.request) {
        errMsg = language === "ar" ? "خطأ في الاتصال بالشبكة." : "Network connection error.";
      }
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [currentPage, token]);

  const handleOpenDelete = (product, triggerRef) => {
    setProductToDelete(product);
    setDeleteError("");
    setIsDeleting(false);
    deleteTriggerRef.current = triggerRef?.current || null;
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete || isDeleting) return;

    setIsDeleting(true);
    setDeleteError("");

    try {
      const response = await productService.deleteProduct(productToDelete.id, token);
      if (response && response.status) {
        // Optimistic UI updates
        setProducts((prev) => prev.filter((p) => p.id !== productToDelete.id));

        showToastMessage(
          language === "ar"
            ? "تم حذف المنتج بنجاح!"
            : "Product deleted successfully!",
          "success"
        );

        setIsDeleteOpen(false);

        // Adjust page redirection if last item deleted
        if (products.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => prev - 1);
        } else {
          fetchProducts();
        }
      } else {
        throw new Error(response.message || "Failed to delete product.");
      }
    } catch (err) {
      console.error("API error deleting product:", err);
      let errMsg = language === "ar" ? "فشل حذف المنتج." : "Failed to delete product.";
      if (err.response && err.response.data && err.response.data.message) {
        errMsg = err.response.data.message;
      }
      setDeleteError(errMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenDetails = (product) => {
    setSelectedProduct(product);
    setIsDetailsOpen(true);
  };

  const handleOpenCreateProduct = () => {
    setProductToEdit(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditProduct = (product) => {
    setProductToEdit(product);
    setIsAddModalOpen(true);
  };

  // Memoized categories list from products
  const categoriesList = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (p.category && p.category.slug) {
        map.set(p.category.slug, p.category.name);
      }
    });
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [products]);

  // Filtering based on search and filters
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q ||
        (p.name?.en || "").toLowerCase().includes(q) ||
        (p.name?.ar || "").includes(q) ||
        (p.sku || "").toLowerCase().includes(q);

      const matchesCategory = categoryFilter === "all" || p.category?.slug === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, categoryFilter]);

  return (
    <div className="products-management-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Header action row */}
      <div className="products-header-row">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.products")}</h1>
          <p className="dashboard-page-subtitle">{t("dashboard.productsSubtitle")}</p>
        </div>
        <button 
          ref={addProductBtnRef}
          className="add-primary-btn" 
          onClick={handleOpenCreateProduct}
        >
          <FiPlus size={16} style={{ marginInlineEnd: "8px" }} />
          {language === "ar" ? "إضافة منتج" : "Add Product"}
        </button>
      </div>

      {/* Search and Filters Controls */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={language === "ar" ? "بحث باسم المنتج أو الرمز..." : "Search by product name or SKU..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-tabs-wrapper">
          <select 
            className="search-input-field" 
            style={{ width: "200px", padding: "0.5rem" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">{language === "ar" ? "كل الفئات" : "All Categories"}</option>
            {categoriesList.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name[language] || cat.name.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon" />
          <p>{language === "ar" ? "جاري تحميل المنتجات..." : "Loading products data..."}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button className="retry-action-btn" onClick={fetchProducts}>
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">📦</span>
          <h3>{language === "ar" ? "لا توجد منتجات" : "No products found."}</h3>
          <p>{language === "ar" ? "لم يتم تسجيل أي منتجات في المتجر بعد." : "No products have been registered in the shop yet."}</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">📦</span>
          <h3>{language === "ar" ? "لا توجد نتائج متطابقة" : "No matching products found"}</h3>
          <p>{language === "ar" ? "جرب تعديل خيارات البحث أو التصفية." : "Try adjusting your search query or category filter."}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="products-table-wrapper">
            <table className="dashboard-products-table">
              <thead>
                <tr>
                  <th>{language === "ar" ? "صورة المنتج" : "Product Image"}</th>
                  <th>{language === "ar" ? "اسم المنتج" : "Product Name"}</th>
                  <th>{language === "ar" ? "الفئة" : "Category"}</th>
                  <th>{language === "ar" ? "السعر قبل" : "Price Before"}</th>
                  <th>{language === "ar" ? "السعر بعد" : "Price After"}</th>
                  <th>{language === "ar" ? "الكمية" : "Stock Quantity"}</th>
                  <th>{language === "ar" ? "الحالة" : "Status"}</th>
                  <th>{language === "ar" ? "تاريخ الإنشاء" : "Created Date"}</th>
                  <th>{language === "ar" ? "الخيارات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <ProductRow 
                    key={product.id}
                    product={product}
                    onViewDetails={handleOpenDetails}
                    onEdit={handleOpenEditProduct}
                    onDelete={handleOpenDelete}
                    language={language}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards View */}
          <div className="products-mobile-list">
            {filteredProducts.map((product) => (
              <div className="product-mobile-card" key={product.id}>
                <div className="product-card-top-row">
                  <div className="product-card-image-info">
                    <img 
                      src={product.thumbnail} 
                      alt={product.name[language] || product.name.en} 
                      className="product-image-preview-circle" 
                    />
                    <div className="product-card-name-cat">
                      <span className="product-card-title">{product.name[language] || product.name.en}</span>
                      <span className="product-card-category">{product.category?.name?.[language] || product.category?.name?.en}</span>
                    </div>
                  </div>
                  
                  {/* Actions Dropdown wrapper */}
                  <div style={{ position: "relative" }}>
                    <button 
                      type="button" 
                      className="actions-trigger-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetails(product);
                      }}
                    >
                      <FiEye size={16} />
                    </button>
                    <button 
                      type="button" 
                      className="actions-trigger-btn"
                      style={{ marginInlineStart: "8px" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditProduct(product);
                      }}
                    >
                      <FiEdit2 size={16} />
                    </button>
                    <button 
                      type="button" 
                      className="actions-trigger-btn danger"
                      style={{ marginInlineStart: "8px" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDelete(product, null);
                      }}
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="product-card-grid-details">
                  <div className="product-card-detail-item">
                    <span className="product-card-detail-label">{language === "ar" ? "الرمز" : "SKU"}</span>
                    <span className="product-card-detail-value">{product.sku}</span>
                  </div>
                  <div className="product-card-detail-item">
                    <span className="product-card-detail-label">{language === "ar" ? "السعر بعد الخصم" : "Price After"}</span>
                    <span className="product-card-detail-value">{product.price} EGP</span>
                  </div>
                  <div className="product-card-detail-item">
                    <span className="product-card-detail-label">{language === "ar" ? "الكمية المتوفرة" : "Stock Quantity"}</span>
                    <span className="product-card-detail-value">{product.stock}</span>
                  </div>
                  <div className="product-card-detail-item">
                    <span className="product-card-detail-label">{language === "ar" ? "حالة التوفر" : "Status"}</span>
                    <span className={`product-status-badge ${product.in_stock ? "instock" : "outofstock"}`}>
                      {product.in_stock 
                        ? (language === "ar" ? "متوفر" : "In Stock") 
                        : (language === "ar" ? "نفذت الكمية" : "Out of Stock")}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {pagination.last_page > 1 && (
            <div className="pagination-row">
              <button
                className="pagination-btn"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              >
                {isRTL ? <FiChevronRight /> : <FiChevronLeft />}
                <span>{language === "ar" ? "السابق" : "Previous"}</span>
              </button>
              <span className="pagination-info">
                {language === "ar" 
                  ? `صفحة ${currentPage} من ${pagination.last_page}` 
                  : `Page ${currentPage} of ${pagination.last_page}`}
              </span>
              <button
                className="pagination-btn"
                disabled={currentPage >= pagination.last_page}
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, pagination.last_page))}
              >
                <span>{language === "ar" ? "التالي" : "Next"}</span>
                {isRTL ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            </div>
          )}
        </>
      )}

      {/* Details Dialog */}
      {isDetailsOpen && selectedProduct && (
        <div className="admin-modal-overlay" onClick={() => setIsDetailsOpen(false)} role="dialog" aria-modal="true" style={{ display: "flex", zIndex: 10500 }}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "500px" }}>
            <div className="admin-modal-header">
              <h3>{language === "ar" ? "تفاصيل المنتج" : "Product Details"}</h3>
              <button className="admin-modal-close-btn" onClick={() => setIsDetailsOpen(false)} aria-label="Close modal">
                <FiX size={20} />
              </button>
            </div>
            <div className="admin-modal-body">
              <div className="modal-avatar-wrapper">
                <img src={selectedProduct.thumbnail} alt={selectedProduct.name[language] || selectedProduct.name.en} className="modal-avatar" style={{ borderRadius: "8px", width: "120px", height: "120px" }} />
              </div>
              <div className="modal-details-grid">
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "اسم المنتج" : "Product Name"}</span>
                  <span className="modal-detail-value">{selectedProduct.name[language] || selectedProduct.name.en}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "الرمز (SKU)" : "SKU"}</span>
                  <span className="modal-detail-value">{selectedProduct.sku}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "الباركود" : "Barcode"}</span>
                  <span className="modal-detail-value">{selectedProduct.barcode}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "الفئة" : "Category"}</span>
                  <span className="modal-detail-value">{selectedProduct.category?.name?.[language] || selectedProduct.category?.name?.en}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "العلامة التجارية" : "Brand"}</span>
                  <span className="modal-detail-value">{selectedProduct.brand}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "السعر الحالي" : "Price"}</span>
                  <span className="modal-detail-value">{selectedProduct.price} EGP</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "الكمية في المخزن" : "Stock Quantity"}</span>
                  <span className="modal-detail-value">{selectedProduct.stock}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "حالة التوفر" : "Status"}</span>
                  <span className={`product-status-badge ${selectedProduct.in_stock ? "instock" : "outofstock"}`}>
                    {selectedProduct.in_stock ? (language === "ar" ? "متوفر" : "In Stock") : (language === "ar" ? "نفذت الكمية" : "Out of Stock")}
                  </span>
                </div>
              </div>
              <div style={{ marginTop: "1rem", fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                <strong>{language === "ar" ? "الوصف:" : "Description:"}</strong>
                <p style={{ marginTop: "0.25rem" }}>{selectedProduct.description?.[language] || selectedProduct.description?.en || "—"}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <AddProductModal 
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setProductToEdit(null);
        }}
        onSuccess={(msg) => {
          showToastMessage(msg, "success");
          fetchProducts();
        }}
        triggerRef={productToEdit ? null : addProductBtnRef}
        token={token}
        language={language}
        mode={productToEdit ? "edit" : "add"}
        product={productToEdit}
      />

      <DeleteProductConfirmModal 
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        product={productToDelete}
        isDeleting={isDeleting}
        error={deleteError}
        language={language}
        triggerRef={deleteTriggerRef}
      />

      {/* Toast Notification */}
      {toast && (
        <div 
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={toast.type === "error" ? { borderInlineStartColor: "var(--danger)" } : {}}
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiChevronRight className="toast-icon" style={{ color: "var(--success)", transform: isRTL ? "rotate(180deg)" : "none" }} />
            ) : (
              <FiAlertCircle className="toast-icon" style={{ color: "var(--danger)" }} />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
