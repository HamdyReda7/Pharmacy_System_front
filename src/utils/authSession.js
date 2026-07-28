export const saveSession = (user, token) => {
  try {
    if (token) {
      sessionStorage.setItem("snaabble_token", token);
    }
    if (user) {
      sessionStorage.setItem("snaabble_user", JSON.stringify(user));
    }
  } catch (e) {
    console.error("Failed to save session:", e);
  }
};

export const loadSession = () => {
  try {
    const token = sessionStorage.getItem("snaabble_token") || null;
    const userStr = sessionStorage.getItem("snaabble_user");
    const user = userStr ? JSON.parse(userStr) : null;
    return { user, token };
  } catch (e) {
    console.error("Failed to load session:", e);
    return { user: null, token: null };
  }
};

export const clearSession = () => {
  try {
    sessionStorage.removeItem("snaabble_token");
    sessionStorage.removeItem("snaabble_user");
  } catch (e) {
    console.error("Failed to clear session:", e);
  }
};
