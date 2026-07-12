import React, { createContext, useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";

export const LoadingContext = createContext(null);

export const LoadingProvider = ({ children }) => {
  const [isNavigating, setIsNavigating] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const location = useLocation();

  // 1. Detect router page changes and trigger transition state
  useEffect(() => {
    setIsNavigating(true);
    const timer = setTimeout(() => {
      setIsNavigating(false);
    }, 350); // elegant transition delay
    
    return () => clearTimeout(timer);
  }, [location.pathname]);

  // 2. Intercept global window.fetch requests to stay loading until requests finish
  useEffect(() => {
    const originalFetch = window.fetch;
    let activeRequests = 0;

    const newFetch = async (...args) => {
      activeRequests++;
      setIsFetching(true);
      try {
        const response = await originalFetch(...args);
        return response;
      } finally {
        activeRequests--;
        if (activeRequests === 0) {
          setIsFetching(false);
        }
      }
    };

    window.fetch = newFetch;
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  const startLoading = useCallback(() => setIsFetching(true), []);
  const stopLoading = useCallback(() => setIsFetching(false), []);

  const isLoading = isNavigating || isFetching;

  const value = {
    isLoading,
    startLoading,
    stopLoading
  };

  return (
    <LoadingContext.Provider value={value}>
      {children}
    </LoadingContext.Provider>
  );
};
