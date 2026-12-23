import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiExternalLink,
  FiRotateCcw,
  FiX,
  FiZoomIn,
  FiZoomOut,
} from "react-icons/fi";
import useTranslation from "../../../../hooks/useTranslation";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

export default function PrescriptionImageLightbox({
  imageUrl,
  title,
  isOpen,
  onClose,
  language,
}) {
  const { t } = useTranslation();
  const isRTL = language === "ar";
  const closeBtnRef = useRef(null);

  const [zoom, setZoom] = useState(1);
  const [loadedUrl, setLoadedUrl] = useState(null);
  const [failedUrl, setFailedUrl] = useState(null);

  const imgLoading = Boolean(
    imageUrl && loadedUrl !== imageUrl && failedUrl !== imageUrl
  );
  const imgError = Boolean(imageUrl && failedUrl === imageUrl);

  useEffect(() => {
    if (!isOpen) return undefined;

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") {
          e.stopImmediatePropagation();
        }
        onClose();
      } else if (e.key === "+" || e.key === "=") {
        setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
      } else if (e.key === "-") {
        setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
      } else if (e.key === "0") {
        setZoom(1);
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  const zoomPercent = Math.round(zoom * 100);
  const isZoomed = zoom !== 1;

  const handleWheel = (e) => {
    if (imgError) return;
    if (e.deltaY < 0) {
      setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
    } else if (e.deltaY > 0) {
      setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
    }
  };

  return createPortal(
    <div
      className="prescription-lightbox-backdrop"
      dir={isRTL ? "rtl" : "ltr"}
      role="dialog"
      aria-modal="true"
      aria-label={title || t("prescriptionsPage.imageSection")}
    >
      {/* Top Toolbar */}
      <div className="prescription-lightbox-toolbar">
        <div className="prescription-lightbox-title">
          <span>{title || t("prescriptionsPage.imageSection")}</span>
        </div>

        <div className="prescription-lightbox-controls">
          <button
            type="button"
            className="prescription-lightbox-btn"
            onClick={() =>
              setZoom((z) =>
                Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2)))
              )
            }
            disabled={zoom <= MIN_ZOOM || imgError}
            title={t("prescriptionsPage.zoomOut")}
            aria-label={t("prescriptionsPage.zoomOut")}
          >
            <FiZoomOut size={16} />
          </button>

          <span className="prescription-lightbox-zoom-badge">
            {zoomPercent}%
          </span>

          <button
            type="button"
            className="prescription-lightbox-btn"
            onClick={() =>
              setZoom((z) =>
                Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2)))
              )
            }
            disabled={zoom >= MAX_ZOOM || imgError}
            title={t("prescriptionsPage.zoomIn")}
            aria-label={t("prescriptionsPage.zoomIn")}
          >
            <FiZoomIn size={16} />
          </button>

          <button
            type="button"
            className="prescription-lightbox-btn"
            onClick={() => setZoom(1)}
            disabled={zoom === 1 || imgError}
            title={t("prescriptionsPage.resetZoom")}
            aria-label={t("prescriptionsPage.resetZoom")}
          >
            <FiRotateCcw size={15} />
            <span>{t("prescriptionsPage.resetZoom")}</span>
          </button>

          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="prescription-lightbox-btn"
          >
            <FiExternalLink size={15} />
            <span>{t("prescriptionsPage.openExternalImage")}</span>
          </a>

          <button
            ref={closeBtnRef}
            type="button"
            className="prescription-lightbox-btn close-btn"
            onClick={onClose}
            title={t("prescriptionsPage.close")}
            aria-label={t("prescriptionsPage.close")}
          >
            <FiX size={20} />
          </button>
        </div>
      </div>

      {/* Image Canvas (click outside image closes Lightbox) */}
      <div
        className="prescription-lightbox-canvas"
        onWheel={handleWheel}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        {imgLoading && (
          <div className="prescription-lightbox-state">
            <div className="prescription-spinner" />
            <p>{t("prescriptionsPage.imageLoading")}</p>
          </div>
        )}

        {imgError ? (
          <div className="prescription-lightbox-state">
            <FiAlertTriangle size={36} color="#f87171" />
            <p>{t("prescriptionsPage.imageLoadError")}</p>
          </div>
        ) : (
          <img
            src={imageUrl}
            alt={title || "Prescription"}
            className={`prescription-lightbox-img ${
              isZoomed ? "is-zoomed" : ""
            }`}
            style={{
              display: imgLoading ? "none" : "block",
              ...(isZoomed ? { width: `${zoomPercent}%`, height: "auto" } : {}),
            }}
            onLoad={() => setLoadedUrl(imageUrl)}
            onError={() => setFailedUrl(imageUrl)}
            onClick={(e) => e.stopPropagation()}
          />
        )}
      </div>
    </div>,
    document.body
  );
}
