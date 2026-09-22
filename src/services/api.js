/**
 * SkillVerse API Client
 * Provides full REST API communication with the Node.js / Express backend.
 * Includes automatic Bearer token injection, error handling, and offline resilience.
 */

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "skillverse_jwt_token";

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

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
      throw error;
    }

    return data;
  } catch (error) {
    // If backend is unreachable or offline, rethrow with descriptive message
    if (error.name === "TypeError" && error.message.includes("fetch")) {
      const offlineErr = new Error("Backend server is currently offline or unreachable.");
      offlineErr.isOffline = true;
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
};

export default api;
