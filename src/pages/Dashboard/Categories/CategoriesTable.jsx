import React, { useState, useRef } from "react";
import { FiEye, FiMoreVertical, FiEdit2, FiTrash2 } from "react-icons/fi";
import FloatingDropdown from "../../../components/FloatingDropdown/FloatingDropdown";

function TableRow({ category, onViewDetails, onEdit, onDelete, language }) {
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
        {category.image ? (
          <img 
            src={category.image} 
            alt={category.nameEn} 
            className="category-image-preview-circle" 
          />
        ) : (
          <div className="category-image-preview-circle" style={{ display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            {category.nameEn.slice(0, 2).toUpperCase()}
          </div>
        )}
      </td>
      <td>
        <span style={{ fontWeight: 600 }}>{category.nameAr}</span>
      </td>
      <td>
        <span style={{ fontWeight: 600 }}>{category.nameEn}</span>
      </td>
      <td>
        {formatDate(category.createdAt)}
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
                onViewDetails(category);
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
                onEdit(category);
              }}
            >
              <FiEdit2 size={14} />
              <span>{language === "ar" ? "تعديل الفئة" : "Edit Category"}</span>
            </button>

            <button 
              type="button" 
              className="actions-dropdown-item danger"
              onClick={() => {
                setShowDropdown(false);
                onDelete(category, triggerRef);
              }}
            >
              <FiTrash2 size={14} />
              <span>{language === "ar" ? "حذف الفئة" : "Delete Category"}</span>
            </button>
          </FloatingDropdown>
        </div>
      </td>
    </tr>
  );
}

export default function CategoriesTable({ categories, onViewDetails, onEdit, onDelete, language }) {
  return (
    <div className="categories-table-wrapper">
      <table className="dashboard-categories-table">
        <thead>
          <tr>
            <th>{language === "ar" ? "الصورة" : "Category Image"}</th>
            <th>{language === "ar" ? "الاسم بالعربية" : "Arabic Name"}</th>
            <th>{language === "ar" ? "الاسم بالإنجليزية" : "English Name"}</th>
            <th>{language === "ar" ? "تاريخ الإنشاء" : "Created Date"}</th>
            <th>{language === "ar" ? "الخيارات" : "Actions"}</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => (
            <TableRow 
              key={category.id} 
              category={category} 
              onViewDetails={onViewDetails} 
              onEdit={onEdit}
              onDelete={onDelete}
              language={language} 
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
