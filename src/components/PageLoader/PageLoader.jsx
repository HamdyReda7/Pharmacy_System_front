import React from "react";
import useLoading from "../../hooks/useLoading";
import "./PageLoader.css";

export default function PageLoader() {
  const { isLoading } = useLoading();

  return (
    <div 
      className={`global-page-loader-overlay ${isLoading ? "is-visible" : ""}`}
      aria-hidden={!isLoading}
      role="alert"
      aria-busy={isLoading}
    >
      <div className="global-page-loader-content">
        {/* Elegant Minimal Ring Spinner */}
        <div className="premium-spinner-ring" />
      </div>
    </div>
  );
}
