import React from "react";
import { FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";

export default function CategoryCardMobile({ category, onViewDetails, onEdit, onDelete, language }) {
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
    <div className="category-mobile-card">
      <div className="category-card-top-row">
        <div className="category-card-image-info">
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
          <div className="category-card-names">
            <span className="category-card-title">{language === "ar" ? category.nameAr : category.nameEn}</span>
            <span className="category-card-subtitle">{language === "ar" ? category.nameEn : category.nameAr}</span>
          </div>
        </div>
        
        <div style={{ display: "flex", alignItems: "center" }}>
          <button 
            type="button" 
            className="actions-trigger-btn"
            onClick={() => onViewDetails(category)}
            aria-label="View Details"
          >
            <FiEye size={16} />
          </button>
          <button 
            type="button" 
            className="actions-trigger-btn"
            style={{ marginInlineStart: "8px" }}
            onClick={() => onEdit(category)}
            aria-label="Edit Category"
          >
            <FiEdit2 size={16} />
          </button>
          <button 
            type="button" 
            className="actions-trigger-btn danger"
            style={{ marginInlineStart: "8px" }}
            onClick={(e) => onDelete(category, { current: e.currentTarget })}
            aria-label="Delete Category"
          >
            <FiTrash2 size={16} />
          </button>
        </div>
      </div>

      <div className="category-card-details">
        <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
          {language === "ar" ? "تاريخ الإنشاء" : "Created Date"}:
        </span>
        <span style={{ fontWeight: 600 }}>
          {formatDate(category.createdAt)}
        </span>
      </div>
    </div>
  );
}
