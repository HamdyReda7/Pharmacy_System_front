import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { LanguageContext } from "./LanguageContext";
import {
  categoryService,
  getLocalizedCategoryName,
} from "../services/categoryService";

const PublicCategoriesContext = createContext({
  categories: [],
  loading: false,
  error: "",
  refetchCategories: async () => [],
  getCategoryName: () => "",
});

export function PublicCategoriesProvider({ children }) {
  const languageCtx = useContext(LanguageContext);
  const language = languageCtx?.language || "en";

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refetchCategories = useCallback(async ({ force = false } = {}) => {
    setLoading(true);
    setError("");
    try {
      const data = await categoryService.getPublicCategories({ force });
      setCategories(data);
      return data;
    } catch (err) {
      console.error("Failed to load public categories:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to load categories");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    categoryService
      .getPublicCategories()
      .then((data) => {
        if (active) {
          setCategories(data);
        }
      })
      .catch((err) => {
        if (active) {
          console.error("Failed to load public categories:", err);
          setError(err?.response?.data?.message || err?.message || "Failed to load categories");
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

  const getCategoryName = useCallback(
    (category) => getLocalizedCategoryName(category, language),
    [language]
  );

  const value = useMemo(
    () => ({
      categories,
      loading,
      error,
      refetchCategories,
      getCategoryName,
    }),
    [categories, loading, error, refetchCategories, getCategoryName]
  );

  return (
    <PublicCategoriesContext.Provider value={value}>
      {children}
    </PublicCategoriesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePublicCategories() {
  return useContext(PublicCategoriesContext);
}
