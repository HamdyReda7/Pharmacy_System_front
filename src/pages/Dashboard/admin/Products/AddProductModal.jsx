import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FiX, FiUploadCloud, FiLoader } from "react-icons/fi";
import { categoryService } from "../../../../services/categoryService";
import { productService } from "../../../../services/productService";

export default function AddProductModal({ isOpen, onClose, onSuccess, triggerRef, token, language, mode = "add", product = null }) {
  const modalRef = useRef(null);
  const fileInputRef = useRef(null);

  // Categories list
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // Form Fields
  const [categoryId, setCategoryId] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [priceBefore, setPriceBefore] = useState("");
  const [priceAfter, setPriceAfter] = useState("");
  const [quantity, setQuantity] = useState("");
  
  // Multiple Images Selection
  const [selectedImages, setSelectedImages] = useState([]); // Array of File objects
  const [imagePreviews, setImagePreviews] = useState([]); // Array of { id, url } objects
  const [existingImages, setExistingImages] = useState([]); // Array of { url, filename, isDeleted }

  // Error States & Submitting
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const wasOpenRef = useRef(isOpen);

  // Load categories
  useEffect(() => {
    if (isOpen && token) {
      const fetchCategoriesList = async () => {
        setLoadingCategories(true);
        try {
          const data = await categoryService.getCategories(1, token);
          setCategories(data.categories || []);
        } catch (err) {
          console.error("Error loading categories for dropdown:", err);
        } finally {
          setLoadingCategories(false);
        }
      };
      fetchCategoriesList();
    }
  }, [isOpen, token]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && product) {
        setCategoryId(product.category?.id || "");
        setTitleAr(product.name?.ar || "");
        setTitleEn(product.name?.en || "");
        setDescriptionAr(product.description?.ar || "");
        setDescriptionEn(product.description?.en || "");
        setPriceBefore(product.old_price !== null && product.old_price !== undefined ? String(product.old_price) : "");
        setPriceAfter(product.price !== null && product.price !== undefined ? String(product.price) : "");
        setQuantity(product.stock !== undefined ? String(product.stock) : "");
        
        const imgs = Array.isArray(product.images) ? product.images : [];
        setExistingImages(imgs.map(url => ({
          url,
          filename: url.substring(url.lastIndexOf("/") + 1),
          isDeleted: false
        })));
      } else {
        setCategoryId("");
        setTitleAr("");
        setTitleEn("");
        setDescriptionAr("");
        setDescriptionEn("");
        setPriceBefore("");
        setPriceAfter("");
        setQuantity("");
        setExistingImages([]);
      }
      setSelectedImages([]);
      setImagePreviews([]);
      setErrors({});
      setSubmitError("");
      setIsSubmitting(false);

      // Focus first input (Category select)
      setTimeout(() => {
        const firstSelect = modalRef.current?.querySelector("select");
        if (firstSelect) firstSelect.focus();
      }, 50);
    } else {
      // Clear files objectURLs to prevent memory leaks
      imagePreviews.forEach(p => URL.revokeObjectURL(p.url));
      setExistingImages([]);
    }
  }, [isOpen, mode, product]);

  const handleRemoveExistingImage = (filename) => {
    setExistingImages(prev => prev.map(img => 
      img.filename === filename ? { ...img, isDeleted: true } : img
    ));
  };

  const handleRestoreExistingImage = (filename) => {
    setExistingImages(prev => prev.map(img => 
      img.filename === filename ? { ...img, isDeleted: false } : img
    ));
  };

  // Focus restoration on close
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      if (triggerRef && triggerRef.current) {
        triggerRef.current.focus();
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, triggerRef]);

  // ESC key and Focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusable = modalRef.current.querySelectorAll("input, select, textarea, button");
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            last.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === last) {
            first.focus();
            e.preventDefault();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Handle Multi-Images Change
  const handleImagesChange = (files) => {
    if (!files || files.length === 0) return;
    
    const newFiles = Array.from(files).filter(file => file.type.startsWith("image/"));
    if (newFiles.length === 0) return;

    setSelectedImages(prev => [...prev, ...newFiles]);

    const newPreviews = newFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9) + Date.now(),
      url: URL.createObjectURL(file)
    }));
    setImagePreviews(prev => [...prev, ...newPreviews]);

    // Clear images validation error
    setErrors(prev => {
      const next = { ...prev };
      delete next.images;
      return next;
    });
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    handleImagesChange(e.dataTransfer.files);
  };

  const handleRemoveImage = (indexToRemove) => {
    // Revoke object URL
    URL.revokeObjectURL(imagePreviews[indexToRemove].url);

    setSelectedImages(prev => prev.filter((_, idx) => idx !== indexToRemove));
    setImagePreviews(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const validate = () => {
    const errs = {};
    if (!categoryId) {
      errs.categoryId = language === "ar" ? "الفئة مطلوبة" : "Category is required";
    }
    if (!titleAr.trim()) {
      errs.titleAr = language === "ar" ? "العنوان بالعربية مطلوب" : "Arabic title is required";
    }
    if (!titleEn.trim()) {
      errs.titleEn = language === "ar" ? "العنوان بالإنجليزية مطلوب" : "English title is required";
    }
    if (!descriptionAr.trim()) {
      errs.descriptionAr = language === "ar" ? "الوصف بالعربية مطلوب" : "Arabic description is required";
    }
    if (!descriptionEn.trim()) {
      errs.descriptionEn = language === "ar" ? "الوصف بالإنجليزية مطلوب" : "English description is required";
    }
    // Quantity validation
    if (quantity === "" || isNaN(quantity) || parseInt(quantity) < 0) {
      errs.quantity = language === "ar" ? "يجب أن تكون الكمية أكبر من أو تساوي 0" : "Quantity must be >= 0";
    }

    // Price After must be <= Price Before (only if both are provided)
    const hasPriceBefore = priceBefore !== undefined && priceBefore !== null && String(priceBefore).trim() !== "";
    const hasPriceAfter = priceAfter !== undefined && priceAfter !== null && String(priceAfter).trim() !== "";
    if (hasPriceBefore && hasPriceAfter) {
      if (parseFloat(priceAfter) > parseFloat(priceBefore)) {
        errs.priceAfter = language === "ar" 
          ? "يجب أن يكون السعر بعد الخصم أقل من أو يساوي السعر قبل الخصم" 
          : "Price after must be less than or equal to Price before";
      }
    }

    // At least one image is required
    const activeExistingImagesCount = existingImages.filter(img => !img.isDeleted).length;
    const totalImagesCount = activeExistingImagesCount + selectedImages.length;
    if (totalImagesCount === 0) {
      errs.images = language === "ar" ? "يجب اختيار صورة واحدة على الأقل للمنتج" : "At least one image is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitError("");

    const formData = new FormData();
    formData.append("category_id", categoryId);
    formData.append("title_ar", titleAr.trim());
    formData.append("title_en", titleEn.trim());
    formData.append("description_ar", descriptionAr.trim());
    formData.append("description_en", descriptionEn.trim());
    formData.append("quantity", quantity);

    if (priceBefore !== undefined && priceBefore !== null && String(priceBefore).trim() !== "") {
      formData.append("price_before", priceBefore);
    }
    if (priceAfter !== undefined && priceAfter !== null && String(priceAfter).trim() !== "") {
      formData.append("price_after", priceAfter);
    }

    // Append images
    for (const image of selectedImages) {
      formData.append("images[]", image);
    }

    // Append delete_images
    if (mode === "edit") {
      const deletedFilenames = existingImages.filter(img => img.isDeleted).map(img => img.filename);
      for (const filename of deletedFilenames) {
        formData.append("delete_images[]", filename);
      }
    }

    try {
      let response;
      if (mode === "edit") {
        response = await productService.updateProduct(product.id, formData, token);
      } else {
        response = await productService.createProduct(formData, token);
      }

      if (response && response.status) {
        onSuccess(
          mode === "edit"
            ? (language === "ar" ? "تم تعديل المنتج بنجاح!" : "Product updated successfully!")
            : (language === "ar" ? "تم إضافة المنتج بنجاح!" : "Product created successfully!")
        );
        onClose();
      } else {
        throw new Error(response.message || (mode === "edit" ? "Failed to update product." : "Failed to create product."));
      }
    } catch (err) {
      console.error("Error submitting product:", err);
      let errMsg = "";
      
      if (err.response && err.response.data) {
        const data = err.response.data;
        if (data.errors && typeof data.errors === "object") {
          const fieldErrors = {};
          if (data.errors.category_id) fieldErrors.categoryId = data.errors.category_id[0];
          if (data.errors.title_ar) fieldErrors.titleAr = data.errors.title_ar[0];
          if (data.errors.title_en) fieldErrors.titleEn = data.errors.title_en[0];
          if (data.errors.description_ar) fieldErrors.descriptionAr = data.errors.description_ar[0];
          if (data.errors.description_en) fieldErrors.descriptionEn = data.errors.description_en[0];
          if (data.errors.price_before) fieldErrors.priceBefore = data.errors.price_before[0];
          if (data.errors.price_after) fieldErrors.priceAfter = data.errors.price_after[0];
          if (data.errors.quantity) fieldErrors.quantity = data.errors.quantity[0];
          if (data.errors.images) fieldErrors.images = data.errors.images[0];
          
          setErrors(fieldErrors);
          errMsg = data.message || (language === "ar" ? "البيانات المدخلة غير صالحة." : "The given data was invalid.");
        } else if (data.message) {
          errMsg = data.message;
        } else {
          errMsg = mode === "edit"
            ? (language === "ar" ? "فشل تعديل المنتج. يرجى المحاولة مرة أخرى." : "Failed to update product. Please try again.")
            : (language === "ar" ? "فشل إضافة المنتج. يرجى المحاولة مرة أخرى." : "Failed to create product. Please try again.");
        }
      } else {
        errMsg = mode === "edit"
          ? (language === "ar" ? "فشل تعديل المنتج. يرجى المحاولة مرة أخرى." : "Failed to update product. Please try again.")
          : (language === "ar" ? "فشل إضافة المنتج. يرجى المحاولة مرة أخرى." : "Failed to create product. Please try again.");
      }
      setSubmitError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div 
      className="admin-modal-overlay" 
      onClick={onClose} 
      role="dialog" 
      aria-modal="true"
      style={{ display: "flex", zIndex: 10500 }}
    >
      <div 
        className="admin-modal-content add-product-modal-content" 
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        style={{ width: "95%" }}
      >
        
        {/* Modal Header */}
        <div className="admin-modal-header">
          <h3>
            {mode === "edit"
              ? (language === "ar" ? "تعديل المنتج" : "Edit Product")
              : (language === "ar" ? "إضافة منتج جديد" : "Add New Product")}
          </h3>
          <button 
            className="admin-modal-close-btn" 
            onClick={onClose} 
            aria-label="Close modal"
            disabled={isSubmitting}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Modal Form Wrapper */}
        <form onSubmit={handleSubmit} className="add-product-modal-form">
          
          {/* Scrollable Form Body */}
          <div className="add-product-modal-body-scroll">
            {submitError && (
              <div style={{ color: "var(--danger)", backgroundColor: "rgba(239, 68, 68, 0.05)", border: "1px solid var(--danger)", borderRadius: "var(--radius-sm)", padding: "0.75rem", fontSize: "0.85rem", marginBottom: "1rem", fontWeight: "600" }}>
                {submitError}
              </div>
            )}

            {/* Form Grid Layout (Two columns on desktop) */}
            <div className="product-form-grid">
              
              {/* Left Column: Basic Fields */}
              <div className="product-form-column">
                
                {/* Category Select */}
                <div className="form-group-wrapper">
                  <label className="form-input-label" htmlFor="product_category">
                    {language === "ar" ? "الفئة" : "Category"}
                  </label>
                  <select
                    id="product_category"
                    className={`form-input-field ${errors.categoryId ? "error" : ""}`}
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setErrors(prev => {
                        const next = { ...prev };
                        delete next.categoryId;
                        return next;
                      });
                    }}
                    disabled={isSubmitting || loadingCategories}
                  >
                    <option value="">
                      {loadingCategories 
                        ? (language === "ar" ? "جاري تحميل الفئات..." : "Loading categories...") 
                        : (language === "ar" ? "-- اختر الفئة --" : "-- Select Category --")}
                    </option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nameAr}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <span className="validation-error-label">{errors.categoryId}</span>
                  )}
                </div>

                {/* Arabic Title */}
                <div className="form-group-wrapper">
                  <label className="form-input-label" htmlFor="title_ar">
                    {language === "ar" ? "العنوان بالعربية" : "Arabic Title"}
                  </label>
                  <input 
                    id="title_ar"
                    type="text" 
                    className={`form-input-field ${errors.titleAr ? "error" : ""}`}
                    placeholder={language === "ar" ? "مثال: بندول اكسترا..." : "Enter Arabic title..."}
                    value={titleAr}
                    onChange={(e) => {
                      setTitleAr(e.target.value);
                      setErrors(prev => {
                        const next = { ...prev };
                        delete next.titleAr;
                        return next;
                      });
                    }}
                    disabled={isSubmitting}
                    dir="rtl"
                  />
                  {errors.titleAr && (
                    <span className="validation-error-label">{errors.titleAr}</span>
                  )}
                </div>

                {/* English Title */}
                <div className="form-group-wrapper">
                  <label className="form-input-label" htmlFor="title_en">
                    {language === "ar" ? "العنوان بالإنجليزية" : "English Title"}
                  </label>
                  <input 
                    id="title_en"
                    type="text" 
                    className={`form-input-field ${errors.titleEn ? "error" : ""}`}
                    placeholder="Enter English title..."
                    value={titleEn}
                    onChange={(e) => {
                      setTitleEn(e.target.value);
                      setErrors(prev => {
                        const next = { ...prev };
                        delete next.titleEn;
                        return next;
                      });
                    }}
                    disabled={isSubmitting}
                    dir="ltr"
                  />
                  {errors.titleEn && (
                    <span className="validation-error-label">{errors.titleEn}</span>
                  )}
                </div>

                {/* Prices and Quantity Row */}
                <div className="form-row-multi">
                  
                  {/* Price Before */}
                  <div className="form-group-wrapper">
                    <label className="form-input-label" htmlFor="price_before">
                      {language === "ar" ? "السعر قبل الخصم" : "Price Before"}
                    </label>
                    <input 
                      id="price_before"
                      type="number" 
                      step="0.01"
                      min="0"
                      className={`form-input-field ${errors.priceBefore ? "error" : ""}`}
                      placeholder="0.00"
                      value={priceBefore}
                      onChange={(e) => {
                        setPriceBefore(e.target.value);
                        setErrors(prev => {
                          const next = { ...prev };
                          delete next.priceBefore;
                          return next;
                        });
                      }}
                      disabled={isSubmitting}
                    />
                    {errors.priceBefore && (
                      <span className="validation-error-label">{errors.priceBefore}</span>
                    )}
                  </div>

                  {/* Price After */}
                  <div className="form-group-wrapper">
                    <label className="form-input-label" htmlFor="price_after">
                      {language === "ar" ? "السعر بعد الخصم" : "Price After"}
                    </label>
                    <input 
                      id="price_after"
                      type="number" 
                      step="0.01"
                      min="0"
                      className={`form-input-field ${errors.priceAfter ? "error" : ""}`}
                      placeholder="0.00"
                      value={priceAfter}
                      onChange={(e) => {
                        setPriceAfter(e.target.value);
                        setErrors(prev => {
                          const next = { ...prev };
                          delete next.priceAfter;
                          return next;
                        });
                      }}
                      disabled={isSubmitting}
                    />
                    {errors.priceAfter && (
                      <span className="validation-error-label">{errors.priceAfter}</span>
                    )}
                  </div>

                  {/* Quantity */}
                  <div className="form-group-wrapper">
                    <label className="form-input-label" htmlFor="quantity">
                      {language === "ar" ? "الكمية المتاحة" : "Quantity"}
                    </label>
                    <input 
                      id="quantity"
                      type="number" 
                      min="0"
                      className={`form-input-field ${errors.quantity ? "error" : ""}`}
                      placeholder="0"
                      value={quantity}
                      onChange={(e) => {
                        setQuantity(e.target.value);
                        setErrors(prev => {
                          const next = { ...prev };
                          delete next.quantity;
                          return next;
                        });
                      }}
                      disabled={isSubmitting}
                    />
                    {errors.quantity && (
                      <span className="validation-error-label">{errors.quantity}</span>
                    )}
                  </div>

                </div>

              </div>

              {/* Right Column: Descriptions and Multi-Image dropzone */}
              <div className="product-form-column">
                
                {/* Arabic Description */}
                <div className="form-group-wrapper">
                  <label className="form-input-label" htmlFor="description_ar">
                    {language === "ar" ? "الوصف بالعربية" : "Arabic Description"}
                  </label>
                  <textarea 
                    id="description_ar"
                    className={`form-input-field ${errors.descriptionAr ? "error" : ""}`}
                    placeholder={language === "ar" ? "أدخل تفاصيل ومميزات المنتج بالعربية..." : "Enter Arabic description..."}
                    value={descriptionAr}
                    onChange={(e) => {
                      setDescriptionAr(e.target.value);
                      setErrors(prev => {
                        const next = { ...prev };
                        delete next.descriptionAr;
                        return next;
                      });
                    }}
                    disabled={isSubmitting}
                    style={{ minHeight: "80px", resize: "vertical" }}
                    dir="rtl"
                  />
                  {errors.descriptionAr && (
                    <span className="validation-error-label">{errors.descriptionAr}</span>
                  )}
                </div>

                {/* English Description */}
                <div className="form-group-wrapper">
                  <label className="form-input-label" htmlFor="description_en">
                    {language === "ar" ? "الوصف بالإنجليزية" : "English Description"}
                  </label>
                  <textarea 
                    id="description_en"
                    className={`form-input-field ${errors.descriptionEn ? "error" : ""}`}
                    placeholder="Enter English description..."
                    value={descriptionEn}
                    onChange={(e) => {
                      setDescriptionEn(e.target.value);
                      setErrors(prev => {
                        const next = { ...prev };
                        delete next.descriptionEn;
                        return next;
                      });
                    }}
                    disabled={isSubmitting}
                    style={{ minHeight: "80px", resize: "vertical" }}
                    dir="ltr"
                  />
                  {errors.descriptionEn && (
                    <span className="validation-error-label">{errors.descriptionEn}</span>
                  )}
                </div>

                {/* Multi-Image upload area */}
                <div className="form-group-wrapper">
                  <label className="form-input-label">
                    {language === "ar" ? "صور المنتج" : "Product Images"}
                  </label>
                  
                  <div 
                    className="category-dropzone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleFileDrop}
                    onClick={() => !isSubmitting && fileInputRef.current?.click()}
                    style={{ padding: "1.5rem" }}
                  >
                    <input 
                      type="file"
                      ref={fileInputRef}
                      style={{ display: "none" }}
                      accept="image/*"
                      multiple
                      onChange={(e) => handleImagesChange(e.target.files)}
                      disabled={isSubmitting}
                    />
                    <div className="category-dropzone-inner">
                      <FiUploadCloud size={24} className="category-dropzone-icon" />
                      <span style={{ fontSize: "0.8rem", fontWeight: "600", color: "var(--text-primary)" }}>
                        {language === "ar" ? "اضغط لرفع الصور أو اسحبها هنا" : "Click to upload images or drag & drop"}
                      </span>
                      <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>
                        PNG, JPG, JPEG (Multiple)
                      </span>
                    </div>
                  </div>

                  {errors.images && (
                    <span className="validation-error-label" style={{ marginTop: "4px" }}>{errors.images}</span>
                  )}

                  {/* Existing Active Images */}
                  {existingImages.filter(img => !img.isDeleted).length > 0 && (
                    <div style={{ marginTop: "1rem" }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-secondary)" }}>
                        {language === "ar" ? "الصور الحالية:" : "Current Images:"}
                      </span>
                      <div className="multi-images-preview-grid" style={{ marginTop: "0.5rem" }}>
                        {existingImages.filter(img => !img.isDeleted).map((img) => (
                          <div key={img.filename} className="multi-image-preview-card">
                            <img src={img.url} alt={img.filename} className="multi-image-preview-thumbnail" />
                            <button 
                              type="button" 
                              className="multi-image-preview-remove"
                              onClick={() => handleRemoveExistingImage(img.filename)}
                              disabled={isSubmitting}
                              title="Remove image"
                            >
                              <FiX size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Removed Existing Images (Undo Delete) */}
                  {existingImages.some(img => img.isDeleted) && (
                    <div style={{ marginTop: "1rem" }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-secondary)" }}>
                        {language === "ar" ? "الصور المحذوفة (انقر للاستعادة):" : "Removed images (click to restore):"}
                      </span>
                      <div className="multi-images-preview-grid" style={{ marginTop: "0.5rem" }}>
                        {existingImages.filter(img => img.isDeleted).map((img) => (
                          <div 
                            key={img.filename} 
                            className="multi-image-preview-card" 
                            style={{ opacity: 0.5, cursor: "pointer", border: "1px dashed var(--danger)" }}
                            onClick={() => !isSubmitting && handleRestoreExistingImage(img.filename)}
                            title="Click to restore"
                          >
                            <img src={img.url} alt="Deleted preview" className="multi-image-preview-thumbnail" />
                            <div style={{
                              position: "absolute",
                              inset: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: "rgba(0,0,0,0.4)",
                              color: "#fff",
                              fontSize: "0.7rem",
                              fontWeight: "bold"
                            }}>
                              {language === "ar" ? "استعادة" : "Restore"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* New Previews Grid */}
                  {imagePreviews.length > 0 && (
                    <div style={{ marginTop: "1rem" }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: "600", color: "var(--text-secondary)" }}>
                        {language === "ar" ? "الصور الجديدة المختارة:" : "Newly selected images:"}
                      </span>
                      <div className="multi-images-preview-grid" style={{ marginTop: "0.5rem" }}>
                        {imagePreviews.map((preview, idx) => (
                          <div key={preview.id} className="multi-image-preview-card">
                            <img src={preview.url} alt={`Preview ${idx + 1}`} className="multi-image-preview-thumbnail" />
                            <button 
                              type="button" 
                              className="multi-image-preview-remove"
                              onClick={() => handleRemoveImage(idx)}
                              disabled={isSubmitting}
                              title="Remove image"
                            >
                              <FiX size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

              </div>

            </div>
          </div>

          {/* Form Actions Footer (Fixed) */}
          <div className="add-product-modal-footer">
            <button 
              type="button" 
              className="form-cancel-btn" 
              onClick={onClose}
              disabled={isSubmitting}
            >
              {language === "ar" ? "إلغاء" : "Cancel"}
            </button>
            
            <button 
              type="submit" 
              className="form-submit-btn" 
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FiLoader className="animate-spin" style={{ marginInlineEnd: "8px" }} />
                  <span>
                    {mode === "edit"
                      ? (language === "ar" ? "جاري التعديل..." : "Updating...")
                      : (language === "ar" ? "جاري الإضافة..." : "Creating...")}
                  </span>
                </>
              ) : (
                <span>
                  {mode === "edit"
                    ? (language === "ar" ? "تعديل المنتج" : "Update Product")
                    : (language === "ar" ? "إضافة المنتج" : "Add Product")}
                </span>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>,
    document.body
  );
}
