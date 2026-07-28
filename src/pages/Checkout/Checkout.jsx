import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCart } from "react-use-cart";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import useTranslation from "../../hooks/useTranslation";
import { orderService } from "../../services/orderService";
import {
  FiArrowLeft,
  FiArrowRight,
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiMapPin,
  FiPhone,
  FiUser,
  FiMessageSquare
} from "react-icons/fi";
import "./Checkout.css";

const localTranslations = {
  en: {
    heroTitle: "Checkout Page",
    heroSubtitle: "Review your items and complete delivery details to confirm your order.",
    fullName: "Full Name",
    phoneNumber: "Phone Number",
    governorate: "Governorate",
    address: "Address",
    notes: "Order Notes (Optional)",
    placeholderName: "Enter your full name",
    placeholderPhone: "e.g., 01012345678",
    placeholderGov: "Select governorate",
    placeholderAddress: "Street name, building, apartment",
    placeholderNotes: "Special instructions for the courier...",
    orderSummary: "Order Summary",
    subtotal: "Subtotal",
    shipping: "Shipping",
    grandTotal: "Grand Total",
    placeOrder: "Place Order",
    submitting: "Processing Order...",
    backToCart: "Back to Cart",
    errorTitle: "Order Placement Failed",
    requiredField: "This field is required",
    free: "Free",
    currency: "EGP",
    checkoutBtn: "Place Order",
    totalProducts: "Total Products",
    totalQuantity: "Total Quantity"
  },
  ar: {
    heroTitle: "صفحة الدفع",
    heroSubtitle: "راجع منتجاتك وأدخل تفاصيل التوصيل لتأكيد طلبك.",
    fullName: "الاسم الكامل",
    phoneNumber: "رقم الهاتف",
    governorate: "المحافظة",
    address: "العنوان بالتفصيل",
    notes: "ملاحظات إضافية (اختياري)",
    placeholderName: "أدخل اسمك الكامل",
    placeholderPhone: "مثال: 01012345678",
    placeholderGov: "اختر المحافظة",
    placeholderAddress: "اسم الشارع، رقم المبنى، رقم الشقة",
    placeholderNotes: "تعليمات خاصة للتوصيل...",
    orderSummary: "ملخص الطلب",
    subtotal: "المجموع الفرعي",
    shipping: "الشحن",
    grandTotal: "المجموع الكلي",
    placeOrder: "تأكيد الطلب",
    submitting: "جاري تأكيد الطلب...",
    backToCart: "العودة للسلة",
    errorTitle: "فشل في تأكيد الطلب",
    requiredField: "هذا الحقل مطلوب",
    free: "مجاني",
    currency: "ج.م",
    checkoutBtn: "تأكيد الطلب",
    totalProducts: "إجمالي المنتجات",
    totalQuantity: "إجمالي الكمية"
  }
};

const governoratesList = {
  en: [
    "Cairo", "Giza", "Alexandria", "Qalyubia", "Dakahlia", "Gharbia", "Monufia", 
    "Sharqia", "Beheira", "Fayoum", "Beni Suef", "Minya", "Assiut", "Sohag", 
    "Qena", "Luxor", "Aswan", "Red Sea", "Suez", "Ismailia", "Port Said", 
    "Damietta", "Matrouh", "North Sinai", "South Sinai", "New Valley"
  ],
  ar: [
    "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الدقهلية", "الغربية", "المنوفية", 
    "الشرقية", "البحيرة", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", 
    "قنا", "الأقصر", "أسوان", "البحر الأحمر", "السويس", "الإسماعيلية", "بورسعيد", 
    "دمياط", "مطروح", "شمال سيناء", "جنوب سيناء", "الوادي الجديد"
  ]
};

export default function Checkout() {
  const { language } = useTranslation();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { items, cartTotal, totalUniqueItems, emptyCart } = useCart();

  const isRTL = useMemo(() => {
    return language === "ar" || document.documentElement.dir === "rtl";
  }, [language]);

  const t = (key) => {
    return localTranslations[language]?.[key] || localTranslations["en"][key] || key;
  };

  const totalItemsCount = useMemo(() => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items]);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    governorate: "",
    address: "",
    notes: ""
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Authenticate user check
  useEffect(() => {
    if (!token) {
      navigate("/login");
    }
  }, [token, navigate]);

  // Empty cart redirect
  useEffect(() => {
    if (items.length === 0 && !isSubmitting) {
      navigate("/cart");
    }
  }, [items, navigate, isSubmitting]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = t("requiredField");
    if (!formData.phone.trim()) newErrors.phone = t("requiredField");
    if (!formData.governorate) newErrors.governorate = t("requiredField");
    if (!formData.address.trim()) newErrors.address = t("requiredField");

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    // Build the dynamic items list with strictly product_id and quantity keys
    const orderItems = items.map((item) => ({
      product_id: Number(item.id),
      quantity: Number(item.quantity)
    }));

    const payload = {
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      governorate: formData.governorate,
      address: formData.address.trim(),
      notes: formData.notes.trim(),
      items: orderItems
    };

    try {
      await orderService.createOrder(payload, token);
      emptyCart();
      navigate("/order-success");
    } catch (err) {
      console.error("Error creating order:", err);
      if (err.response && err.response.data && err.response.data.message) {
        setSubmitError(err.response.data.message);
      } else {
        setSubmitError(err.message || "Failed to process order. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Pricing summary matching the Cart page
  const shippingCost = 0; // standard free delivery as specified in design
  const grandTotal = cartTotal + shippingCost;

  return (
    <div className="checkout-page" dir={isRTL ? "rtl" : "ltr"}>
      <Navbar />

      <section className="checkout-hero-section">
        <div className="checkout-hero-container">
          <div className="checkout-hero-content">
            <h1 className="checkout-hero-title">{t("heroTitle")}</h1>
            <p className="checkout-hero-description">{t("heroSubtitle")}</p>
          </div>
        </div>
      </section>

      <main className="checkout-main-content">
        <div className="checkout-container">
          <div className="checkout-grid">
            
            {/* Left Column: Delivery Details Form */}
            <div className="checkout-form-column">
              <div className="checkout-form-card">
                <form onSubmit={handleSubmit} noValidate>
                  
                  {/* Name field */}
                  <div className="form-group-box">
                    <label htmlFor="name-input" className="form-input-label">
                      <FiUser className="input-icon" />
                      <span>{t("fullName")}</span>
                    </label>
                    <input
                      type="text"
                      id="name-input"
                      name="name"
                      placeholder={t("placeholderName")}
                      value={formData.name}
                      onChange={handleChange}
                      className={`form-input-field ${errors.name ? "has-error" : ""}`}
                      disabled={isSubmitting}
                    />
                    {errors.name && <span className="input-error-msg">{errors.name}</span>}
                  </div>

                  {/* Phone field */}
                  <div className="form-group-box">
                    <label htmlFor="phone-input" className="form-input-label">
                      <FiPhone className="input-icon" />
                      <span>{t("phoneNumber")}</span>
                    </label>
                    <input
                      type="tel"
                      id="phone-input"
                      name="phone"
                      placeholder={t("placeholderPhone")}
                      value={formData.phone}
                      onChange={handleChange}
                      className={`form-input-field ${errors.phone ? "has-error" : ""}`}
                      disabled={isSubmitting}
                    />
                    {errors.phone && <span className="input-error-msg">{errors.phone}</span>}
                  </div>

                  {/* Governorate selection */}
                  <div className="form-group-box">
                    <label htmlFor="gov-select" className="form-input-label">
                      <FiMapPin className="input-icon" />
                      <span>{t("governorate")}</span>
                    </label>
                    <select
                      id="gov-select"
                      name="governorate"
                      value={formData.governorate}
                      onChange={handleChange}
                      className={`form-input-field select-field ${errors.governorate ? "has-error" : ""}`}
                      disabled={isSubmitting}
                    >
                      <option value="">{t("placeholderGov")}</option>
                      {governoratesList[language]?.map((gov) => (
                        <option key={gov} value={gov}>
                          {gov}
                        </option>
                      ))}
                    </select>
                    {errors.governorate && <span className="input-error-msg">{errors.governorate}</span>}
                  </div>

                  {/* Address field */}
                  <div className="form-group-box">
                    <label htmlFor="address-input" className="form-input-label">
                      <FiMapPin className="input-icon" />
                      <span>{t("address")}</span>
                    </label>
                    <input
                      type="text"
                      id="address-input"
                      name="address"
                      placeholder={t("placeholderAddress")}
                      value={formData.address}
                      onChange={handleChange}
                      className={`form-input-field ${errors.address ? "has-error" : ""}`}
                      disabled={isSubmitting}
                    />
                    {errors.address && <span className="input-error-msg">{errors.address}</span>}
                  </div>

                  {/* Notes field */}
                  <div className="form-group-box">
                    <label htmlFor="notes-input" className="form-input-label">
                      <FiMessageSquare className="input-icon" />
                      <span>{t("notes")}</span>
                    </label>
                    <textarea
                      id="notes-input"
                      name="notes"
                      placeholder={t("placeholderNotes")}
                      value={formData.notes}
                      onChange={handleChange}
                      className="form-input-field textarea-field"
                      disabled={isSubmitting}
                      rows={4}
                    />
                  </div>

                  {/* Server/API submit error UI */}
                  {submitError && (
                    <div className="checkout-submit-error-card">
                      <FiAlertCircle className="error-icon" />
                      <div className="error-text-box">
                        <h4>{t("errorTitle")}</h4>
                        <p>{submitError}</p>
                      </div>
                    </div>
                  )}

                  {/* Submit buttons */}
                  <div className="form-submit-actions-box">
                    <button
                      type="submit"
                      className="checkout-place-order-btn primary-action-btn"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <FiActivity className="animate-spin" />
                          <span>{t("submitting")}</span>
                        </>
                      ) : (
                        <>
                          <FiCheckCircle />
                          <span>{t("placeOrder")}</span>
                        </>
                      )}
                    </button>

                    <Link to="/cart" className="checkout-back-cart-btn secondary-action-btn">
                      {isRTL ? <FiArrowRight /> : <FiArrowLeft />}
                      <span>{t("backToCart")}</span>
                    </Link>
                  </div>

                </form>
              </div>
            </div>

            {/* Right Column: Order Summary Info */}
            <div className="checkout-summary-column">
              <div className="checkout-summary-sticky-card">
                <h3 className="summary-title">{t("orderSummary")}</h3>

                {/* Items listing */}
                <div className="checkout-items-list-container">
                  {items.map((item) => (
                    <div key={item.id} className="checkout-item-line">
                      <div className="checkout-item-img-box">
                        <img src={item.thumbnail} alt={item.name[language] || item.name.en} className="checkout-item-thumb" />
                      </div>
                      <div className="checkout-item-details-box">
                        <h4 className="checkout-item-name">{item.name[language] || item.name.en}</h4>
                        <span className="checkout-item-meta">
                          {item.quantity} x {item.price} {t("currency")}
                        </span>
                      </div>
                      <div className="checkout-item-total-price">
                        {item.quantity * item.price} {t("currency")}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals box */}
                <div className="summary-lines-container">
                  <div className="summary-line">
                    <span className="summary-line-label">{t("totalProducts")}</span>
                    <span className="summary-line-val">{totalUniqueItems}</span>
                  </div>

                  <div className="summary-line">
                    <span className="summary-line-label">{t("totalQuantity")}</span>
                    <span className="summary-line-val">{totalItemsCount}</span>
                  </div>

                  <div className="summary-line">
                    <span className="summary-line-label">{t("subtotal")}</span>
                    <span className="summary-line-val">{cartTotal} {t("currency")}</span>
                  </div>

                  <div className="summary-line">
                    <span className="summary-line-label">{t("shipping")}</span>
                    <span className="summary-line-val">
                      <span className="shipping-free-badge">{t("free")}</span>
                    </span>
                  </div>

                  <div className="summary-line grand-total-line">
                    <span className="summary-line-label">{t("grandTotal")}</span>
                    <span className="summary-line-val grand-total-price">
                      {grandTotal} {t("currency")}
                    </span>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
