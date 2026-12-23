import { createContext, useContext, useState, useEffect } from "react";
import { authService } from "../services/authService";
import { saveSession, loadSession, clearSession } from "../utils/authSession";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const { user: savedUser } = loadSession();
    return savedUser;
  });

  const [token, setToken] = useState(() => {
    const { token: savedToken } = loadSession();
    return savedToken;
  });

  // Block protected routes only while resolving missing user/role from a stored token
  const [isAuthLoading, setIsAuthLoading] = useState(() => {
    const { user: savedUser, token: savedToken } = loadSession();
    return Boolean(savedToken && (!savedUser || !savedUser.role));
  });

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Hydrate and verify user profile/role on mount when a token exists
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      if (!token) {
        if (isMounted) setIsAuthLoading(false);
        return;
      }

      try {
        const res = await authService.getProfile(token);
        const profileData = res?.data;
        if (isMounted && profileData) {
          setUser(profileData);
          saveSession(profileData, token);
        }
      } catch (err) {
        // 401/403 is handled by api.js interceptor; clear local state if unauthenticated
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          if (isMounted) {
            setUser(null);
            setToken(null);
            clearSession();
          }
        }
      } finally {
        if (isMounted) setIsAuthLoading(false);
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Monitor session token changes or deletion
  useEffect(() => {
    const checkAuth = () => {
      const { token: currentSessionToken } = loadSession();
      // If state has a token, but sessionStorage token is missing or changed
      if (token && (!currentSessionToken || currentSessionToken !== token)) {
        console.warn("Session token altered or removed. Logging out.");
        setUser(null);
        setToken(null);
        clearSession();
        window.location.href = "/login";
      }
    };

    const interval = setInterval(checkAuth, 1000);
    window.addEventListener("focus", checkAuth);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", checkAuth);
    };
  }, [token]);

  const login = (userData, tokenValue) => {
    setUser(userData);
    setToken(tokenValue);
    setIsAuthLoading(false);
    saveSession(userData, tokenValue);
  };

  const logout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      if (token) {
        await authService.logout(token);
      }
    } catch (e) {
      console.error("API logout error:", e);
    } finally {
      setUser(null);
      setToken(null);
      clearSession();
      setIsLoggingOut(false);
      window.location.href = "/login";
    }
  };

  const updateUser = (newUserData) => {
    setUser(newUserData);
    saveSession(newUserData, token);
  };

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAuthLoading,
        login,
        logout,
        updateUser,
        isLoggingOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
