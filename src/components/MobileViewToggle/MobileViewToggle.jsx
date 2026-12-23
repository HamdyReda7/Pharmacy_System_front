import { FiGrid, FiSquare } from "react-icons/fi";

/**
 * Shared mobile-only Segmented Control for switching product grid layout
 * between 2-column Grid ("grid") and 1-column Single ("single").
 * Visibility and layout rules live in Shop.css (hidden on > 600px).
 */
export default function MobileViewToggle({
  value,
  onChange,
  language = "ar",
}) {
  const isAr = language === "ar";
  const groupLabel = isAr ? "طريقة العرض" : "View mode";
  const gridLabel = isAr ? "عمودين (منتجين)" : "Two columns";
  const singleLabel = isAr ? "عمود واحد (منتج)" : "Single column";

  return (
    <div
      className="mobile-view-toggle"
      role="group"
      aria-label={groupLabel}
      data-active={value}
    >
      <button
        type="button"
        className={`view-toggle-btn ${value === "grid" ? "active" : ""}`}
        onClick={() => onChange("grid")}
        aria-pressed={value === "grid"}
        aria-label={gridLabel}
        title={gridLabel}
      >
        <FiGrid size={16} />
      </button>
      <button
        type="button"
        className={`view-toggle-btn ${value === "single" ? "active" : ""}`}
        onClick={() => onChange("single")}
        aria-pressed={value === "single"}
        aria-label={singleLabel}
        title={singleLabel}
      >
        <FiSquare size={15} />
      </button>
    </div>
  );
}
