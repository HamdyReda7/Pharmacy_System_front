import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

/**
 * Reusable FloatingDropdown component using React Portal.
 * Renders the dropdown list to document.body and dynamically positions it
 * relative to the trigger element using getBoundingClientRect().
 */
export default function FloatingDropdown({
  triggerRef,
  isOpen,
  onClose,
  dir = "ltr",
  className = "",
  children,
}) {
  const [coords, setCoords] = useState({
    top: 0,
    left: 0,
    inPharmacist: false,
    inAdmin: false,
  });
  const dropdownRef = useRef(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const wrapper = triggerRef.current.closest?.(".dashboard-layout-wrapper");
    const inPharmacist = Boolean(
      wrapper?.classList?.contains("pharmacist-dashboard-wrapper")
    );
    const inAdmin = Boolean(wrapper && !inPharmacist);
    
    // Default fallback dropdown width and height
    const dropdownWidth = dropdownRef.current ? dropdownRef.current.offsetWidth : 140;
    const dropdownHeight = dropdownRef.current ? dropdownRef.current.offsetHeight : 110;
    
    const margin = 16;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Check vertical space (open below by default; open above if not enough space below AND enough space above)
    let top;
    if (rect.bottom + dropdownHeight + margin > viewportHeight && rect.top - dropdownHeight - margin > 0) {
      top = rect.top + window.scrollY - dropdownHeight - 4; // 4px visual spacing
    } else if (rect.bottom + dropdownHeight + margin > viewportHeight) {
      // Clamp to viewport bottom if neither direction fits
      top = viewportHeight + window.scrollY - dropdownHeight - margin;
    } else {
      top = rect.bottom + window.scrollY + 4; // 4px visual spacing
    }

    // Clamp top to not go above screen margin
    const viewportTop = top - window.scrollY;
    if (viewportTop < margin) {
      top = margin + window.scrollY;
    }

    // Horizontal placement:
    // If layout is RTL, align left side of dropdown with left side of trigger by default
    // If LTR, align right side of dropdown with right side of trigger by default
    let viewportLeft;
    if (dir === "rtl") {
      viewportLeft = rect.left;
    } else {
      viewportLeft = rect.right - dropdownWidth;
    }

    // Reposition horizontally to prevent clipping inside the viewport
    if (viewportLeft + dropdownWidth + margin > viewportWidth) {
      viewportLeft = viewportWidth - dropdownWidth - margin;
    }
    if (viewportLeft < margin) {
      viewportLeft = margin;
    }

    const left = viewportLeft + window.scrollX;
    
    setCoords({ top, left, inPharmacist, inAdmin });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;

    // Perform immediate calculation
    updatePosition();
    
    // Tiny delay to ensure offsets are loaded correctly after element mounts
    const timer = setTimeout(updatePosition, 10);

    // Event listeners to handle real-time window resizing and scrolling
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true); // capture-phase captures table scrolls

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen, triggerRef]);

  // Handle outside click & Escape key listeners
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e) => {
      // Ignore click if it's on the trigger button (the trigger's own state toggle handles it)
      if (triggerRef.current && triggerRef.current.contains(e.target)) {
        return;
      }
      
      // Close if click is outside dropdown container
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        onClose();
      }
    };

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("click", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  return createPortal(
    <div 
      ref={dropdownRef}
      className={[
        "actions-dropdown",
        coords.inPharmacist ? "pharmacist-actions-dropdown" : "",
        coords.inAdmin ? "admin-actions-dropdown" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      dir={dir}
      style={{
        position: "absolute",
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        margin: 0,
        zIndex: 9999, // Ensure it is above modal backdrops and elements
      }}
      onClick={(e) => {
        // Automatically close dropdown when non-disabled button is clicked
        const clickedBtn = e.target.closest("button");
        if (clickedBtn && !clickedBtn.disabled) {
          onClose();
        }
      }}
    >
      {children}
    </div>,
    document.body
  );
}
