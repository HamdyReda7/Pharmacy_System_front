import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { settingsService } from "../services/settingsService";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { token } = useAuth();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSettings = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return null;
    }

    setLoading(true);
    setError("");

    try {
      const response = await settingsService.getSettings(token);
      const data = response?.data?.data || response?.data || response;
      if (data && typeof data === "object") {
        setSettings(data);
        return data;
      }
      throw new Error("Invalid settings response");
    } catch (err) {
      console.error("Error loading pharmacy settings:", err);
      setError(err?.message || "Failed to load pharmacy settings.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSettingsState = useCallback((updatedData) => {
    if (updatedData && typeof updatedData === "object") {
      setSettings(updatedData);
    }
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        error,
        fetchSettings,
        updateSettingsState,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}

