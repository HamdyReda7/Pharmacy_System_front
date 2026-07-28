import axios from "axios";
import { clearSession } from "../utils/authSession";

const apiURL = import.meta.env.VITE_API_URL;

if (!apiURL && import.meta.env.DEV) {
  console.error("Missing VITE_API_URL environment variable.");
}

const api = axios.create({
  baseURL: apiURL,
  headers: {
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
});

// Response interceptor to handle authentication failures
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status } = error.response;
      // 401 Unauthorized or 403 Forbidden (when returning unauthorized/unauthenticated response)
      if (status === 401 || status === 403) {
        clearSession();
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
