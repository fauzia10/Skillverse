/**
 * SkillVerse API Client
 * Provides full REST API communication with the Node.js / Express backend.
 * Includes automatic Bearer token injection, Admin PIN header, error handling, and offline resilience.
 */

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "skillverse_jwt_token";
const ADMIN_PIN_KEY = "skillverse_admin_pin";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (err) {
    console.error("Failed to persist token:", err);
  }
}

export function removeToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (err) {
    console.error("Failed to remove token:", err);
  }
}

export function getAdminPin() {
  try {
    return localStorage.getItem(ADMIN_PIN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminPin(pin) {
  try {
    if (pin) {
      localStorage.setItem(ADMIN_PIN_KEY, pin);
    } else {
      localStorage.removeItem(ADMIN_PIN_KEY);
    }
  } catch (err) {
    console.error("Failed to persist admin pin:", err);
  }
}

export function removeAdminPin() {
  try {
    localStorage.removeItem(ADMIN_PIN_KEY);
  } catch (err) {
    console.error("Failed to remove admin pin:", err);
  }
}

async function request(endpoint, options = {}) {
  const token = getToken();
  const adminPin = getAdminPin();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(adminPin ? { "x-admin-pin": adminPin } : {}),
    ...options.headers,
  };

  const url = `${API_BASE}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data.message || `Request failed with status ${response.status}`;
      const error = new Error(errorMsg);
      error.status = response.status;
      error.data = data;
      if (response.status === 404 || response.status >= 500) {
        error.isOffline = true;
      }
      throw error;
    }

    return data;
  } catch (error) {
    // If backend is unreachable or offline, rethrow with descriptive message
    if (
      error.name === "TypeError" ||
      (error.message && (error.message.includes("fetch") || error.message.includes("Failed to fetch"))) ||
      error.status === 404 ||
      (error.status && error.status >= 500)
    ) {
      const offlineErr = new Error("Backend server is currently offline or unreachable.");
      offlineErr.isOffline = true;
      offlineErr.originalError = error;
      throw offlineErr;
    }
    throw error;
  }
}

export const api = {
  // System Health
  health: {
    check: () => request("/health"),
  },

  // Auth Endpoints
  auth: {
    register: async (userData) => {
      const data = await request("/auth/register", {
        method: "POST",
        body: JSON.stringify(userData),
      });
      if (data.token) setToken(data.token);
      return data;
    },

    login: async (credentials) => {
      const data = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      if (data.token) setToken(data.token);
      return data;
    },

    oauth: async (oauthData) => {
      const data = await request("/auth/oauth", {
        method: "POST",
        body: JSON.stringify(oauthData),
      });
      if (data.token) setToken(data.token);
      return data;
    },

    sendOtp: async (email) => {
      return request("/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    },

    verifyOtp: async (verifyData) => {
      const data = await request("/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify(verifyData),
      });
      if (data.token) setToken(data.token);
      return data;
    },

    getMe: () => request("/auth/me"),

    logout: () => {
      removeToken();
    },
  },

  // Profile Endpoints
  profile: {
    get: () => request("/profile"),
    update: (profileData) =>
      request("/profile", {
        method: "PUT",
        body: JSON.stringify(profileData),
      }),
    updateAvatar: (avatar) =>
      request("/profile/avatar", {
        method: "PUT",
        body: JSON.stringify({ avatar }),
      }),
  },

  // Skills Endpoints
  skills: {
    getAll: () => request("/skills"),
    create: (skill) =>
      request("/skills", {
        method: "POST",
        body: JSON.stringify(skill),
      }),
    update: (id, updates) =>
      request(`/skills/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      }),
    delete: (id) =>
      request(`/skills/${id}`, {
        method: "DELETE",
      }),
  },

  // Projects Endpoints
  projects: {
    getAll: () => request("/projects"),
    create: (project) =>
      request("/projects", {
        method: "POST",
        body: JSON.stringify(project),
      }),
    update: (id, updates) =>
      request(`/projects/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      }),
    delete: (id) =>
      request(`/projects/${id}`, {
        method: "DELETE",
      }),
  },

  // Certificates Endpoints
  certificates: {
    getAll: () => request("/certificates"),
    create: (cert) =>
      request("/certificates", {
        method: "POST",
        body: JSON.stringify(cert),
      }),
    delete: (id) =>
      request(`/certificates/${id}`, {
        method: "DELETE",
      }),
  },

  // Settings Endpoints
  settings: {
    get: () => request("/settings"),
    update: (settings) =>
      request("/settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      }),
  },

  // Admin Master Control Endpoints
  admin: {
    verifyPin: async (pin) => {
      const res = await request("/admin/verify-pin", {
        method: "POST",
        body: JSON.stringify({ pin }),
      });
      if (res.authorized) {
        setStoredAdminPin(pin);
      }
      return res;
    },
    getStats: () => request("/admin/stats"),
    getUsers: () => request("/admin/users"),
    createUser: (userData) =>
      request("/admin/users", {
        method: "POST",
        body: JSON.stringify(userData),
      }),
    updateUser: (id, updates) =>
      request(`/admin/users/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      }),
    deleteUser: (id) =>
      request(`/admin/users/${id}`, {
        method: "DELETE",
      }),
    getProjects: () => request("/admin/projects"),
    deleteProject: (userId, projectId) =>
      request(`/admin/projects/${userId}/${projectId}`, {
        method: "DELETE",
      }),
    getCertificates: () => request("/admin/certificates"),
    deleteCertificate: (userId, certId) =>
      request(`/admin/certificates/${userId}/${certId}`, {
        method: "DELETE",
      }),
    getBroadcast: () => request("/admin/broadcast"),
    setBroadcast: (data) =>
      request("/admin/broadcast", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getLogs: () => request("/admin/logs"),
    updatePin: (newPin) =>
      request("/admin/pin", {
        method: "POST",
        body: JSON.stringify({ newPin }),
      }),
    seedDemo: () =>
      request("/admin/seed-demo", {
        method: "POST",
      }),
  },
};

export default api;
