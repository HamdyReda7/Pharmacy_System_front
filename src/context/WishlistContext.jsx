import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import useTranslation from "../hooks/useTranslation";
import { favoriteService } from "../services/favoriteService";

const WishlistContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
};

export const WishlistProvider = ({ children }) => {
  const { user, token, isAuthenticated } = useAuth();
  const { t, language } = useTranslation();

  // Unique key tying cached favorites strictly to the active authenticated account
  const sessionKey = token ? `${user?.id ?? "session"}:${token}` : "";

  const [wishlistItems, setWishlistItems] = useState([]);
  const [loadedSessionKey, setLoadedSessionKey] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingIds, setPendingIds] = useState(() => new Set());

  const sessionKeyRef = useRef(sessionKey);
  const wishlistItemsRef = useRef([]);
  const pendingIdsRef = useRef(new Set());
  const requestSeqRef = useRef(0);
  const languageRef = useRef(language);

  useEffect(() => {
    sessionKeyRef.current = sessionKey;
  }, [sessionKey]);

  useEffect(() => {
    wishlistItemsRef.current = wishlistItems;
  }, [wishlistItems]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const fetchFavorites = useCallback(async () => {
    const activeKey = sessionKeyRef.current;
    if (!token || !activeKey) {
      return [];
    }

    const reqId = ++requestSeqRef.current;
    setIsLoading(true);
    setError("");

    try {
      const { items } = await favoriteService.getFavorites(
        token,
        languageRef.current
      );
      if (
        reqId !== requestSeqRef.current ||
        sessionKeyRef.current !== activeKey
      ) {
        return [];
      }
      setWishlistItems(items);
      wishlistItemsRef.current = items;
      setLoadedSessionKey(activeKey);
      return items;
    } catch (err) {
      if (
        reqId !== requestSeqRef.current ||
        sessionKeyRef.current !== activeKey
      ) {
        return [];
      }
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setWishlistItems([]);
        wishlistItemsRef.current = [];
        setLoadedSessionKey("");
        setError("");
      } else {
        setError(
          err?.response?.data?.message ||
            t("favorites.errorDesc")
        );
        setLoadedSessionKey(activeKey);
      }
      return [];
    } finally {
      if (
        reqId === requestSeqRef.current &&
        sessionKeyRef.current === activeKey
      ) {
        setIsLoading(false);
      }
    }
  }, [token, t]);

  // Synchronize favorites whenever the authenticated user or token changes
  useEffect(() => {
    if (!sessionKey || !token) {
      requestSeqRef.current += 1;
      pendingIdsRef.current = new Set();
      return undefined;
    }

    let active = true;
    const reqId = ++requestSeqRef.current;
    const currentKey = sessionKey;

    Promise.resolve().then(() => {
      if (!active || reqId !== requestSeqRef.current) return;
      setWishlistItems([]);
      wishlistItemsRef.current = [];
      setPendingIds(new Set());
      pendingIdsRef.current = new Set();
      setError("");
      setIsLoading(true);

      favoriteService
        .getFavorites(token, languageRef.current)
        .then(({ items }) => {
          if (
            !active ||
            reqId !== requestSeqRef.current ||
            sessionKeyRef.current !== currentKey
          ) {
            return;
          }
          setWishlistItems(items);
          wishlistItemsRef.current = items;
          setLoadedSessionKey(currentKey);
        })
        .catch((err) => {
          if (
            !active ||
            reqId !== requestSeqRef.current ||
            sessionKeyRef.current !== currentKey
          ) {
            return;
          }
          const status = err?.response?.status;
          if (status === 401 || status === 403) {
            setWishlistItems([]);
            wishlistItemsRef.current = [];
            setLoadedSessionKey("");
            setError("");
          } else {
            setWishlistItems([]);
            wishlistItemsRef.current = [];
            setError(
              err?.response?.data?.message ||
                t("favorites.errorDesc")
            );
            setLoadedSessionKey(currentKey);
          }
        })
        .finally(() => {
          if (
            active &&
            reqId === requestSeqRef.current &&
            sessionKeyRef.current === currentKey
          ) {
            setIsLoading(false);
          }
        });
    });

    return () => {
      active = false;
    };
  }, [sessionKey, token, t]);

  // Strictly expose items belonging ONLY to the current active session
  const visibleItems = useMemo(() => {
    if (!isAuthenticated || !sessionKey || loadedSessionKey !== sessionKey) {
      return [];
    }
    return wishlistItems;
  }, [isAuthenticated, sessionKey, loadedSessionKey, wishlistItems]);

  const effectiveLoading =
    Boolean(isAuthenticated && sessionKey) &&
    (isLoading || loadedSessionKey !== sessionKey);

  const effectiveError =
    isAuthenticated && sessionKey && loadedSessionKey === sessionKey
      ? error
      : "";

  const isFavorite = useCallback(
    (id) => {
      if (id === undefined || id === null) return false;
      const target = String(id);
      return visibleItems.some((item) => String(item.id) === target);
    },
    [visibleItems]
  );

  const isPending = useCallback(
    (id) => {
      if (id === undefined || id === null) return false;
      return pendingIds.has(String(id));
    },
    [pendingIds]
  );

  const setPending = useCallback((idKey, flag) => {
    const next = new Set(pendingIdsRef.current);
    if (flag) {
      next.add(idKey);
    } else {
      next.delete(idKey);
    }
    pendingIdsRef.current = next;
    setPendingIds(next);
  }, []);

  const addToWishlist = useCallback(
    async (product) => {
      const productId = typeof product === "object" ? product?.id : product;
      if (productId === undefined || productId === null) {
        return { ok: false, reason: "invalid" };
      }

      if (!isAuthenticated || !token) {
        return {
          ok: false,
          reason: "unauthenticated",
          message: t("favorites.loginRequired"),
        };
      }

      const idKey = String(productId);
      if (pendingIdsRef.current.has(idKey)) {
        return { ok: false, reason: "pending" };
      }

      const activeKey = sessionKeyRef.current;
      const isFullProduct = typeof product === "object" && product?.id !== undefined;
      const optimisticItem = isFullProduct ? product : { id: productId };
      const wasAlreadyPresent = wishlistItemsRef.current.some(
        (item) => String(item.id) === idKey
      );

      // Invalidate any older in-flight GET /api/favorites so it cannot clobber this optimistic update
      requestSeqRef.current += 1;
      setIsLoading(false);
      setPending(idKey, true);

      // Optimistic UI: immediately show product as favorited before API responds
      if (!wasAlreadyPresent) {
        const nextItems = [optimisticItem, ...wishlistItemsRef.current];
        wishlistItemsRef.current = nextItems;
        setWishlistItems(nextItems);
      }
      setLoadedSessionKey(activeKey);

      try {
        const res = await favoriteService.addFavorite(
          productId,
          token,
          languageRef.current
        );
        if (sessionKeyRef.current !== activeKey) {
          return { ok: false, reason: "stale" };
        }

        // Hydrate full item from backend if caller only passed an ID
        if (!isFullProduct) {
          await fetchFavorites();
        }

        return {
          ok: true,
          action: "added",
          message: t("favorites.addedSuccess"),
          data: res?.data,
        };
      } catch (err) {
        if (sessionKeyRef.current !== activeKey) {
          return { ok: false, reason: "stale" };
        }

        // Rollback strictly for this product ID so concurrent updates on other products stay intact
        if (!wasAlreadyPresent) {
          setWishlistItems((prev) => {
            const reverted = prev.filter((item) => String(item.id) !== idKey);
            wishlistItemsRef.current = reverted;
            return reverted;
          });
        }

        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          return {
            ok: false,
            reason: "unauthenticated",
            message: t("favorites.loginRequired"),
          };
        }
        return {
          ok: false,
          reason: "error",
          message: err?.response?.data?.message || t("favorites.actionError"),
        };
      } finally {
        if (sessionKeyRef.current === activeKey) {
          setPending(idKey, false);
        }
      }
    },
    [isAuthenticated, token, t, setPending, fetchFavorites]
  );

  const removeFromWishlist = useCallback(
    async (id) => {
      const productId = typeof id === "object" ? id?.id : id;
      if (productId === undefined || productId === null) {
        return { ok: false, reason: "invalid" };
      }

      if (!isAuthenticated || !token) {
        return {
          ok: false,
          reason: "unauthenticated",
          message: t("favorites.loginRequired"),
        };
      }

      const idKey = String(productId);
      if (pendingIdsRef.current.has(idKey)) {
        return { ok: false, reason: "pending" };
      }

      const activeKey = sessionKeyRef.current;
      const previousIndex = wishlistItemsRef.current.findIndex(
        (item) => String(item.id) === idKey
      );
      const previousItem =
        previousIndex >= 0 ? wishlistItemsRef.current[previousIndex] : null;

      // Invalidate any older in-flight GET /api/favorites so it cannot clobber this optimistic update
      requestSeqRef.current += 1;
      setIsLoading(false);
      setPending(idKey, true);

      // Optimistic UI: immediately remove product from favorites before API responds
      if (previousIndex >= 0) {
        const nextItems = wishlistItemsRef.current.filter(
          (item) => String(item.id) !== idKey
        );
        wishlistItemsRef.current = nextItems;
        setWishlistItems(nextItems);
      }
      setLoadedSessionKey(activeKey);

      try {
        const res = await favoriteService.removeFavorite(
          productId,
          token,
          languageRef.current
        );
        if (sessionKeyRef.current !== activeKey) {
          return { ok: false, reason: "stale" };
        }

        return {
          ok: true,
          action: "removed",
          message: t("favorites.removedSuccess"),
          data: res?.data,
        };
      } catch (err) {
        if (sessionKeyRef.current !== activeKey) {
          return { ok: false, reason: "stale" };
        }

        // Rollback strictly for this product ID (restoring original position)
        if (previousItem) {
          setWishlistItems((prev) => {
            if (prev.some((item) => String(item.id) === idKey)) return prev;
            const restored = [...prev];
            const insertAt = Math.min(Math.max(previousIndex, 0), restored.length);
            restored.splice(insertAt, 0, previousItem);
            wishlistItemsRef.current = restored;
            return restored;
          });
        }

        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          return {
            ok: false,
            reason: "unauthenticated",
            message: t("favorites.loginRequired"),
          };
        }
        return {
          ok: false,
          reason: "error",
          message: err?.response?.data?.message || t("favorites.actionError"),
        };
      } finally {
        if (sessionKeyRef.current === activeKey) {
          setPending(idKey, false);
        }
      }
    },
    [isAuthenticated, token, t, setPending]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      const productId = typeof product === "object" ? product?.id : product;
      if (productId === undefined || productId === null) {
        return { ok: false, reason: "invalid" };
      }

      if (!isAuthenticated || !token) {
        return {
          ok: false,
          reason: "unauthenticated",
          message: t("favorites.loginRequired"),
        };
      }

      const idKey = String(productId);
      if (pendingIdsRef.current.has(idKey)) {
        return { ok: false, reason: "pending" };
      }

      const currentlyFavorite = wishlistItemsRef.current.some(
        (item) => String(item.id) === idKey
      );
      if (currentlyFavorite) {
        return removeFromWishlist(productId);
      }
      return addToWishlist(product);
    },
    [isAuthenticated, token, t, addToWishlist, removeFromWishlist]
  );

  const value = useMemo(
    () => ({
      wishlistItems: visibleItems,
      wishlistCount: visibleItems.length,
      isLoading: effectiveLoading,
      error: effectiveError,
      isFavorite,
      isPending,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      refreshFavorites: fetchFavorites,
    }),
    [
      visibleItems,
      effectiveLoading,
      effectiveError,
      isFavorite,
      isPending,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      fetchFavorites,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};
