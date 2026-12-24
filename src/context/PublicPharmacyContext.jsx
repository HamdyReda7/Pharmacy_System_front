import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { LanguageContext } from "./LanguageContext";
import { publicPharmacyService } from "../services/publicPharmacyService";
import { getLocalizedPharmacyName } from "../utils/pharmacyName";
import { updateDocumentFavicon } from "../utils/favicon";

const PublicPharmacyContext = createContext({
  settings: null,
  pharmacyName: "",
  logoUrl: null,
  shippingFee: null,
  loading: false,
  error: "",
  refetchSettings: async () => null,
});

export function PublicPharmacyProvider({ children }) {
  const languageCtx = useContext(LanguageContext);
  const language = languageCtx?.language || "en";

  const [settings, setSettings] = useState(null);
  const [logoVersion, setLogoVersion] = useState(() => String(Date.now()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSettings = useCallback(async ({ force = false } = {}) => {
    setLoading(true);
    setError("");
    try {
      const data = await publicPharmacyService.getSettings({ force });
      setSettings(data);
      if (force) {
        setLogoVersion(String(Date.now()));
      }
      return data;
    } catch (err) {
      console.error("Failed to load public pharmacy settings:", err);
      setError(err?.message || "Failed to load pharmacy settings");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    publicPharmacyService
      .getSettings()
      .then((data) => {
        if (active && data) {
          setSettings(data);
        }
      })
      .catch((err) => {
        if (active) {
          console.error("Failed to load public pharmacy settings:", err);
          setError(err?.message || "Failed to load pharmacy settings");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Derived reactively from live `language` — updates immediately on toggle with zero reload
  const pharmacyName = useMemo(
    () => getLocalizedPharmacyName(settings, language),
    [settings, language]
  );

  const logoUrl = settings?.logo_path || null;
  const shippingFee =
    settings &&
    typeof settings.shipping_fee === "number" &&
    Number.isFinite(settings.shipping_fee) &&
    settings.shipping_fee >= 0
      ? settings.shipping_fee
      : null;

  useEffect(() => {
    if (pharmacyName) {
      document.title = pharmacyName;
    }
  }, [pharmacyName]);

  // Keep browser tab favicon synced with the pharmacy logo from API settings
  // (with cache-busting and fallback on missing/failed logo).
  useEffect(() => {
    if (loading) return undefined;
    return updateDocumentFavicon(logoUrl, {
      version: settings?.updated_at || logoVersion,
    });
  }, [loading, logoUrl, settings?.updated_at, logoVersion]);

  const contextValue = useMemo(
    () => ({
      settings,
      pharmacyName,
      logoUrl,
      shippingFee,
      loading,
      error,
      refetchSettings: fetchSettings,
    }),
    [settings, pharmacyName, logoUrl, shippingFee, loading, error, fetchSettings]
  );

  return (
    <PublicPharmacyContext.Provider value={contextValue}>
      {children}
    </PublicPharmacyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePublicPharmacy() {
  return useContext(PublicPharmacyContext);
}
