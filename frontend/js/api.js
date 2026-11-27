/**
 * FRIDAY Backend API Client (Stage 8 & 9 Foundation + Authentication)
 * Centralized client for communicating with the FastAPI backend:
 * - Session token management (sessionStorage)
 * - Automatic Authorization: Bearer token injection
 * - Auth endpoints: register, login, getMe, logout
 * - Users & Preferences endpoints: getProfile, updateProfile, getPreferences, updatePreferences
 * - Saved Articles endpoints: getSavedArticles, saveArticle, deleteSavedArticle
 * - Chat History endpoints: getChatHistory, saveChatMessage, deleteConversation
 * - Health check & UI status indicators
 */

(function initFridayApiClient(global) {
  const DEFAULT_BACKEND_URL = "http://127.0.0.1:8000";
  const TOKEN_KEY = "friday_stage9_access_token";
  const USER_KEY = "friday_stage9_user_info";

  function getBaseUrl() {
    try {
      if (global.FRIDAY_CONFIG && global.FRIDAY_CONFIG.API_URL) {
        return global.FRIDAY_CONFIG.API_URL;
      }
      const override = global.localStorage.getItem("friday_backend_api_url");
      if (override) return override;

      // In browser over HTTP/HTTPS, auto-detect the current host origin
      if (global.location && (global.location.protocol === "http:" || global.location.protocol === "https:")) {
        return global.location.origin;
      }
      return DEFAULT_BACKEND_URL;
    } catch {
      return DEFAULT_BACKEND_URL;
    }
  }

  // --- TOKEN & SESSION STORAGE UTILITIES ---
  function getToken() {
    try {
      return global.sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  function setToken(token) {
    try {
      if (token) {
        global.sessionStorage.setItem(TOKEN_KEY, token);
      } else {
        global.sessionStorage.removeItem(TOKEN_KEY);
      }
    } catch {
      // Storage safety
    }
  }

  function getStoredUser() {
    try {
      const raw = global.sessionStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setStoredUser(user) {
    try {
      if (user) {
        global.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
      } else {
        global.sessionStorage.removeItem(USER_KEY);
      }
    } catch {
      // Storage safety
    }
  }

  function isAuthenticated() {
    return Boolean(getToken());
  }

  function logout() {
    setToken(null);
    setStoredUser(null);
  }

  /**
   * Generic request wrapper injecting Bearer token, timeout, and parsing errors.
   */
  async function request(endpoint, options = {}) {
    const baseUrl = getBaseUrl();
    const url = `${baseUrl.replace(/\/+$/, "")}/${endpoint.replace(/^\/+/, "")}`;
    const timeoutMs = options.timeoutMs || 5000;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers = {
      Accept: "application/json",
      ...(options.headers || {}),
    };

    // Auto-attach JWT token if present and not explicitly omitted
    const token = getToken();
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timer);

      let data = null;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      }

      if (!response.ok) {
        // If 401 Unauthorized, clear any invalid session token
        if (response.status === 401 && !endpoint.includes("/auth/login")) {
          logout();
        }

        const errMsg = (data && data.detail)
          ? (typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail))
          : `HTTP ${response.status}: ${response.statusText}`;

        return {
          ok: false,
          status: response.status,
          statusText: response.statusText,
          data,
          error: errMsg,
        };
      }

      return {
        ok: true,
        status: response.status,
        statusText: response.statusText,
        data,
        error: null,
      };
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err.name === "AbortError";
      return {
        ok: false,
        status: 0,
        statusText: isAbort ? "Timeout" : "NetworkError",
        data: null,
        error: isAbort
          ? `Connection to backend timed out after ${timeoutMs}ms`
          : (err.message || "Unable to reach the backend service"),
      };
    }
  }

  // --- STAGE 10 REAL TECHNOLOGY NEWS ENDPOINTS ---
  async function getNewsFeed(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.category) searchParams.set("category", params.category);
    if (params.company) searchParams.set("company", params.company);
    if (params.source) searchParams.set("source", params.source);
    if (params.q) searchParams.set("q", params.q);
    if (params.view) searchParams.set("view", params.view);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));
    if (params.sort) searchParams.set("sort", params.sort);

    const qs = searchParams.toString();
    const endpoint = `/api/news${qs ? `?${qs}` : ""}`;
    return request(endpoint);
  }

  async function getNewsArticle(articleId) {
    return request(`/api/news/${articleId}`);
  }

  async function getNewsCategories() {
    return request("/api/news/categories");
  }

  async function getNewsCompanies() {
    return request("/api/news/companies");
  }

  async function getBreakingNews() {
    return request("/api/news/breaking");
  }

  async function getTrendingTopics() {
    return request("/api/news/trending-topics");
  }

  async function getNewsSources() {
    return request("/api/news/sources");
  }

  async function getCollectionStatus() {
    return request("/api/news/status");
  }

  async function triggerCollection() {
    return request("/api/news/collect", {
      method: "POST",
    });
  }

  // --- HEALTH & ROOT ENDPOINTS ---
  async function checkRoot() {
    return request("/");
  }

  async function checkHealth() {
    return request("/api/health");
  }

  // --- AUTHENTICATION ENDPOINTS ---
  async function registerUser(fullName, email, password) {
    const res = await request("/api/auth/register", {
      method: "POST",
      body: {
        full_name: fullName,
        email,
        password,
      },
    });
    return res;
  }

  async function loginUser(email, password) {
    const res = await request("/api/auth/login", {
      method: "POST",
      body: {
        email,
        password,
      },
    });

    if (res.ok && res.data && res.data.access_token) {
      setToken(res.data.access_token);
      setStoredUser(res.data.user);
    }
    return res;
  }

  async function getMe() {
    const res = await request("/api/auth/me");
    if (res.ok && res.data) {
      setStoredUser(res.data);
    }
    return res;
  }

  // --- USER PROFILE & PREFERENCES ENDPOINTS ---
  async function updateProfile(profileData) {
    return request("/api/users/me", {
      method: "PUT",
      body: profileData,
    });
  }

  async function getPreferences() {
    return request("/api/users/me/preferences");
  }

  async function updatePreferences(prefsData) {
    return request("/api/users/me/preferences", {
      method: "PUT",
      body: prefsData,
    });
  }

  // --- SAVED ARTICLES ENDPOINTS ---
  async function getSavedArticles() {
    return request("/api/articles/saved");
  }

  async function saveArticle(article) {
    return request("/api/articles/saved", {
      method: "POST",
      body: {
        article_title: article.headline || article.title,
        article_url: article.url || article.id,
        source: article.publisher || article.source || "FRIDAY News",
        category: article.category || "Technology",
      },
    });
  }

  async function deleteSavedArticle(articleId) {
    return request(`/api/articles/saved/${articleId}`, {
      method: "DELETE",
    });
  }

  // --- CHAT HISTORY ENDPOINTS ---
  async function getChatHistory(conversationId = null) {
    const endpoint = conversationId
      ? `/api/chat/history/${encodeURIComponent(conversationId)}`
      : "/api/chat/history";
    return request(endpoint);
  }

  async function saveChatMessage(conversationId, role, content) {
    return request("/api/chat/history", {
      method: "POST",
      body: {
        conversation_id: conversationId,
        role,
        content,
      },
    });
  }

  async function deleteConversation(conversationId) {
    return request(`/api/chat/history/${encodeURIComponent(conversationId)}`, {
      method: "DELETE",
    });
  }

  // --- BACKEND CONNECTION INDICATOR UI ---
  function setConnectionUI(state, detail = "") {
    const indicators = document.querySelectorAll("[data-backend-indicator]");
    indicators.forEach((el) => {
      el.className = `backend-status-pill is-${state}`;

      const textEl = el.querySelector(".backend-status-text") || el;
      if (state === "checking") {
        textEl.textContent = "Checking...";
        el.setAttribute("title", "Checking connection to FRIDAY FastAPI backend...");
      } else if (state === "connected") {
        textEl.textContent = "Connected";
        el.setAttribute(
          "title",
          `FastAPI Backend Connected (${detail || "v1.0.0"} @ ${getBaseUrl()})`
        );
      } else {
        textEl.textContent = "Unavailable";
        el.setAttribute(
          "title",
          `Backend unavailable at ${getBaseUrl()}. Click to recheck.`
        );
      }
    });
  }

  let isChecking = false;

  async function verifyConnection() {
    if (isChecking) return;
    isChecking = true;

    setConnectionUI("checking");

    try {
      const res = await checkHealth();
      if (res.ok && res.data && res.data.status === "healthy") {
        setConnectionUI("connected", res.data.version);
      } else {
        setConnectionUI("unavailable", res.error);
      }
    } catch {
      setConnectionUI("unavailable");
    } finally {
      isChecking = false;
    }
  }

  function setupAutoCheck() {
    const indicators = document.querySelectorAll("[data-backend-indicator]");
    if (indicators.length > 0) {
      indicators.forEach((ind) => {
        ind.addEventListener("click", (e) => {
          e.preventDefault();
          verifyConnection();
        });
      });

      verifyConnection();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupAutoCheck);
  } else {
    setupAutoCheck();
  }

  // Export public API
  global.FRIDAY_API = {
    getBaseUrl,
    getToken,
    setToken,
    getStoredUser,
    setStoredUser,
    isAuthenticated,
    logout,
    request,
    checkRoot,
    checkHealth,
    registerUser,
    loginUser,
    getMe,
    updateProfile,
    getPreferences,
    updatePreferences,
    getSavedArticles,
    saveArticle,
    deleteSavedArticle,
    getChatHistory,
    saveChatMessage,
    deleteConversation,
    getNewsFeed,
    getNewsArticle,
    getNewsCategories,
    getNewsCompanies,
    getBreakingNews,
    getTrendingTopics,
    getNewsSources,
    getCollectionStatus,
    triggerCollection,
    // Stage 11 AI & Voice Endpoints
    async chatWithAI({ message, conversationId, articleContextId, categoryHint, temperature, history }) {
      return request("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message,
          conversation_id: conversationId,
          article_context_id: articleContextId,
          category_hint: categoryHint,
          temperature,
          history: history || [],
        }),
      });
    },

    async summarizeArticle({ articleId, headline, content, publisher, articleUrl, style }) {
      return request("/api/ai/summarize", {
        method: "POST",
        body: JSON.stringify({
          article_id: articleId,
          headline,
          content,
          publisher,
          article_url: articleUrl,
          style: style || "balanced",
        }),
      });
    },

    async getVoiceConfig() {
      return request("/api/ai/voice-config", {
        method: "GET",
      });
    },
    verifyConnection,
    setConnectionUI,
  };
})(window);
