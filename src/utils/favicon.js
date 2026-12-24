/**
 * Dynamic Circular Browser Favicon helpers.
 * Renders the pharmacy logo returned by GET /api/public/pharmacy-settings
 * as a crisp circular PNG favicon (using canvas clipping with center-cover scaling),
 * with cache-busting, graceful non-CORS fallback, and a circular inline SVG fallback.
 */

const FAVICON_SIZE = 128;

export const DEFAULT_FAVICON_URL =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="32" fill="#6558d3"/>
      <path d="M27 16h10v11h11v10H37v11H27V37H16V27h11z" fill="#ffffff"/>
    </svg>`
  );

/**
 * Appends a cache-busting query parameter to HTTP/relative URLs.
 * Leaves `data:` and `blob:` URLs untouched.
 */
export const appendFaviconCacheBuster = (url, version) => {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) return "";
  if (/^(data:|blob:)/i.test(trimmed)) return trimmed;
  if (version === undefined || version === null || version === "") return trimmed;

  try {
    const parsed = new URL(trimmed, window.location.origin);
    parsed.searchParams.set("v", String(version));
    return parsed.href;
  } catch {
    const sep = trimmed.includes("?") ? "&" : "?";
    return `${trimmed}${sep}v=${encodeURIComponent(String(version))}`;
  }
};

/**
 * Infers the MIME type for a favicon URL when clearly identifiable.
 */
export const inferFaviconType = (url) => {
  const trimmed = typeof url === "string" ? url.trim().toLowerCase() : "";
  if (!trimmed) return "";
  if (trimmed.startsWith("data:image/svg+xml")) return "image/svg+xml";
  if (trimmed.startsWith("data:image/png")) return "image/png";
  if (trimmed.startsWith("data:image/jpeg")) return "image/jpeg";
  if (trimmed.startsWith("data:image/webp")) return "image/webp";

  const cleanPath = trimmed.split("?")[0].split("#")[0];
  if (cleanPath.endsWith(".svg")) return "image/svg+xml";
  if (cleanPath.endsWith(".png")) return "image/png";
  if (cleanPath.endsWith(".ico")) return "image/x-icon";
  if (cleanPath.endsWith(".webp")) return "image/webp";
  if (cleanPath.endsWith(".jpg") || cleanPath.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  return "";
};

/**
 * Draws an already-loaded HTMLImageElement clipped into a circle on a transparent
 * square canvas using center-cover aspect ratio so the logo is never distorted.
 */
export const createCircularFaviconDataUrl = (img, size = FAVICON_SIZE) => {
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;
  if (!naturalWidth || !naturalHeight) return null;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  // Fill white behind transparent logos so dark brand marks stay legible on dark tabs
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  const scale = Math.max(size / naturalWidth, size / naturalHeight);
  const drawWidth = naturalWidth * scale;
  const drawHeight = naturalHeight * scale;
  const offsetX = (size - drawWidth) / 2;
  const offsetY = (size - drawHeight) / 2;

  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();

  return canvas.toDataURL("image/png");
};

const replaceHeadIconLink = (rel, href, type, id) => {
  if (typeof document === "undefined" || !document.head) return;

  const selector = id
    ? `link#${id}, link[rel="${rel}"]`
    : `link[rel="${rel}"]`;
  const existing = document.head.querySelectorAll(selector);
  existing.forEach((node) => node.parentNode?.removeChild(node));

  const link = document.createElement("link");
  if (id) link.id = id;
  link.rel = rel;
  if (type) link.type = type;
  link.href = href;
  document.head.appendChild(link);
};

/**
 * Replaces the document icon links so browsers reliably refresh the tab icon
 * instead of keeping a stale cached favicon.
 */
export const applyFaviconToDocument = (href, type = "") => {
  const finalHref = href || DEFAULT_FAVICON_URL;
  const finalType = type || inferFaviconType(finalHref);

  replaceHeadIconLink("icon", finalHref, finalType, "app-favicon");
  replaceHeadIconLink("shortcut icon", finalHref, finalType, "app-favicon-shortcut");
  replaceHeadIconLink("apple-touch-icon", finalHref, finalType, "app-apple-touch-icon");
};

let activeFaviconSeq = 0;

/**
 * Loads `logoUrl` with CORS, clips it into a circular PNG favicon, and applies it.
 * - If CORS blocks canvas export, retries without `crossOrigin` and applies the URL directly.
 * - If the image is missing or fails to load, falls back to the circular inline SVG icon.
 * Returns a cancellation function for React `useEffect` cleanup.
 */
export const updateDocumentFavicon = (
  logoUrl,
  { version = "", fallbackUrl = DEFAULT_FAVICON_URL } = {}
) => {
  if (typeof document === "undefined") {
    return () => {};
  }

  const seq = ++activeFaviconSeq;
  const rawUrl = typeof logoUrl === "string" ? logoUrl.trim() : "";

  if (!rawUrl) {
    applyFaviconToDocument(fallbackUrl, inferFaviconType(fallbackUrl));
    return () => {};
  }

  const versionedUrl = appendFaviconCacheBuster(rawUrl, version);
  const iconType = inferFaviconType(rawUrl);
  let cancelled = false;

  const isCurrent = () => !cancelled && seq === activeFaviconSeq;

  const tryDirectImageFallback = () => {
    const plainImg = new Image();
    plainImg.onload = () => {
      if (!isCurrent()) return;
      applyFaviconToDocument(versionedUrl, iconType);
    };
    plainImg.onerror = () => {
      if (!isCurrent()) return;
      applyFaviconToDocument(fallbackUrl, inferFaviconType(fallbackUrl));
    };
    plainImg.src = versionedUrl;
  };

  const img = new Image();
  if (!/^data:/i.test(rawUrl)) {
    img.crossOrigin = "anonymous";
  }

  img.onload = () => {
    if (!isCurrent()) return;
    try {
      const circularDataUrl = createCircularFaviconDataUrl(img, FAVICON_SIZE);
      if (circularDataUrl) {
        applyFaviconToDocument(circularDataUrl, "image/png");
        return;
      }
    } catch {
      // Tainted canvas or export failure: fall back to direct image URL
    }
    applyFaviconToDocument(versionedUrl, iconType);
  };

  img.onerror = () => {
    if (!isCurrent()) return;
    if (/^data:/i.test(rawUrl)) {
      applyFaviconToDocument(fallbackUrl, inferFaviconType(fallbackUrl));
      return;
    }
    // Retry without CORS in case host rejects anonymous CORS headers
    tryDirectImageFallback();
  };

  img.src = versionedUrl;

  return () => {
    cancelled = true;
  };
};
