import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "../../../context/AuthContext";
import useTranslation from "../../../hooks/useTranslation";
import { categoryService } from "../../../services/categoryService";
import CategoriesTable from "./CategoriesTable";
import CategoryCardMobile from "./CategoryCardMobile";
import AddCategoryModal from "./AddCategoryModal";
import DeleteCategoryConfirmModal from "./DeleteCategoryConfirmModal";
import { 
  FiActivity, 
  FiAlertCircle, 
  FiSearch, 
  FiChevronLeft, 
  FiChevronRight,
  FiPlus,
  FiX,
  FiCheckCircle
} from "react-icons/fi";
import "./Categories.css";

export default function Categories() {
  const { token } = useAuth();
  const { t, language } = useTranslation();
  const isRTL = language === "ar";

  // Data States
  const [categories, setCategories] = useState([]);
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

  // Modal Mode States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [categoryToEdit, setCategoryToEdit] = useState(null);

  // Delete Confirmation States
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteTriggerRef = useRef(null);

  // Refs & Details
  const addCategoryBtnRef = useRef(null);
  const [toast, setToast] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const showToastMessage = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const fetchCategories = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const responseData = await categoryService.getCategories(currentPage, token);
      setCategories(responseData.categories || []);
      setPagination(responseData.pagination || {
        current_page: currentPage,
        last_page: 1,
        total: (responseData.categories || []).length,
        per_page: 10
      });
    } catch (err) {
      console.error("Error loading categories:", err);
      let errMsg = language === "ar" ? "فشل تحميل الفئات." : "Failed to load categories.";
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
    fetchCategories();
  }, [currentPage, token]);

  const handleOpenDetails = (category) => {
    setSelectedCategory(category);
    setIsDetailsOpen(true);
  };

  const handleOpenCreate = () => {
    setCategoryToEdit(null);
    setModalMode("create");
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (category) => {
    setCategoryToEdit(category);
    setModalMode("edit");
    setIsAddModalOpen(true);
  };

  const handleOpenDelete = (category, triggerRef) => {
    setCategoryToDelete(category);
    setDeleteError("");
    setIsDeleting(false);
    deleteTriggerRef.current = triggerRef.current;
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete || isDeleting) return;

    setIsDeleting(true);
    setDeleteError("");

    try {
      const response = await categoryService.deleteCategory(categoryToDelete.id, token);
      if (response && response.status) {
        // Optimistic UI updates
        setCategories((prev) => prev.filter((c) => c.id !== categoryToDelete.id));

        showToastMessage(
          language === "ar"
            ? "تم حذف الفئة بنجاح!"
            : "Category deleted successfully!",
          "success"
        );

        setIsDeleteOpen(false);

        // Adjust page redirection if last item deleted
        if (categories.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => prev - 1);
        } else {
          fetchCategories();
        }
      } else {
        throw new Error(response.message || "Failed to delete category.");
      }
    } catch (err) {
      console.error("API error deleting category:", err);
      let errMsg = language === "ar" ? "فشل حذف الفئة." : "Failed to delete category.";
      if (err.response && err.response.data && err.response.data.message) {
        errMsg = err.response.data.message;
      }
      setDeleteError(errMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Memoized filter search
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const query = searchQuery.toLowerCase().trim();
    return categories.filter((cat) => {
      return (
        cat.nameAr?.toLowerCase().includes(query) ||
        cat.nameEn?.toLowerCase().includes(query)
      );
    });
  }, [categories, searchQuery]);

  return (
    <div className="categories-management-container" dir={isRTL ? "rtl" : "ltr"}>
      
      {/* Header row */}
      <div className="categories-header-row">
        <div>
          <h1 className="dashboard-page-title">{t("dashboard.categories")}</h1>
          <p className="dashboard-page-subtitle">
            {language === "ar" 
              ? "إدارة وتصنيف المنتجات في متجرك" 
              : "Manage and classify store inventory and products"}
          </p>
        </div>
        <button 
          ref={addCategoryBtnRef}
          className="add-primary-btn" 
          onClick={handleOpenCreate}
        >
          <FiPlus size={16} style={{ marginInlineEnd: "8px" }} />
          {language === "ar" ? "إضافة فئة" : "Add Category"}
        </button>
      </div>

      {/* Search Input Controls */}
      <div className="controls-row">
        <div className="search-box-wrapper">
          <FiSearch className="search-icon-inside" size={18} />
          <input
            type="text"
            className="search-input-field"
            placeholder={language === "ar" ? "البحث باسم الفئة..." : "Search by category name..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Main Content View */}
      {isLoading ? (
        <div className="dashboard-loading-overlay">
          <FiActivity size={48} className="loading-icon" />
          <p>{language === "ar" ? "جاري تحميل الفئات..." : "Loading categories data..."}</p>
        </div>
      ) : error ? (
        <div className="dashboard-error-overlay">
          <FiAlertCircle size={48} className="error-icon" />
          <p>{error}</p>
          <button className="retry-action-btn" onClick={fetchCategories}>
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">📦</span>
          <h3>{language === "ar" ? "لا توجد فئات" : "No categories found."}</h3>
          <p>{language === "ar" ? "لم يتم إنشاء أي فئات في المتجر بعد." : "No categories have been registered in the shop yet."}</p>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon" role="img" aria-label="empty-box">📦</span>
          <h3>{language === "ar" ? "لا توجد نتائج متطابقة" : "No matching categories found"}</h3>
          <p>{language === "ar" ? "جرب تعديل خيارات البحث." : "Try adjusting your search query."}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <CategoriesTable 
            categories={filteredCategories}
            onViewDetails={handleOpenDetails}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
            language={language}
          />

          {/* Mobile Cards View */}
          <div className="categories-mobile-list">
            {filteredCategories.map((category) => (
              <CategoryCardMobile 
                key={category.id}
                category={category}
                onViewDetails={handleOpenDetails}
                onEdit={handleOpenEdit}
                onDelete={handleOpenDelete}
                language={language}
              />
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

      {/* Add / Edit Category Modal popup */}
      <AddCategoryModal 
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(msg) => {
          showToastMessage(msg, "success");
          fetchCategories(); // Refresh preserving page & search query
        }}
        triggerRef={addCategoryBtnRef}
        token={token}
        language={language}
        mode={modalMode}
        category={categoryToEdit}
      />

      {/* Delete Confirmation Modal Dialog */}
      <DeleteCategoryConfirmModal 
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        category={categoryToDelete}
        isDeleting={isDeleting}
        error={deleteError}
        language={language}
        triggerRef={deleteTriggerRef}
      />

      {/* View Details Dialog */}
      {isDetailsOpen && selectedCategory && (
        <div 
          className="admin-modal-overlay" 
          onClick={() => setIsDetailsOpen(false)} 
          role="dialog" 
          aria-modal="true" 
          style={{ display: "flex", zIndex: 10500 }}
        >
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "450px" }}>
            <div className="admin-modal-header">
              <h3>{language === "ar" ? "تفاصيل الفئة" : "Category Details"}</h3>
              <button className="admin-modal-close-btn" onClick={() => setIsDetailsOpen(false)} aria-label="Close modal">
                <FiX size={20} />
              </button>
            </div>
            <div className="admin-modal-body" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              <div className="modal-avatar-wrapper">
                {selectedCategory.image ? (
                  <img src={selectedCategory.image} alt={selectedCategory.nameEn} className="modal-avatar" style={{ borderRadius: "8px", width: "120px", height: "120px" }} />
                ) : (
                  <div className="modal-avatar-placeholder" style={{ borderRadius: "8px", width: "120px", height: "120px", fontSize: "2rem" }}>
                    {selectedCategory.nameEn.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="modal-details-grid" style={{ width: "100%" }}>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "الاسم بالعربية" : "Arabic Name"}</span>
                  <span className="modal-detail-value">{selectedCategory.nameAr}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "الاسم بالإنجليزية" : "English Name"}</span>
                  <span className="modal-detail-value">{selectedCategory.nameEn}</span>
                </div>
                <div className="modal-detail-item">
                  <span className="modal-detail-label">{language === "ar" ? "تاريخ الإنشاء" : "Created Date"}</span>
                  <span className="modal-detail-value">
                    {selectedCategory.createdAt 
                      ? new Date(selectedCategory.createdAt).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", { year: "numeric", month: "long", day: "numeric" }) 
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div 
          className={`toast-notification ${toast.type} animate-toast-slide`}
          style={toast.type === "error" ? { borderInlineStartColor: "var(--danger)" } : {}}
        >
          <div className="toast-content">
            {toast.type === "success" ? (
              <FiCheckCircle className="toast-icon" style={{ color: "var(--success)" }} />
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
