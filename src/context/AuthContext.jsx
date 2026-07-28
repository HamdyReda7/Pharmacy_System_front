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

  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
    <AuthContext.Provider value={{ user, token, isAuthenticated, login, logout, updateUser, isLoggingOut }}>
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
