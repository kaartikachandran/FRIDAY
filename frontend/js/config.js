/**
 * FRIDAY Production Configuration (Stage 12 Unified & Separate Deployment Support).
 * 
 * Auto-detects runtime environment:
 * 1. Local development (127.0.0.1 / localhost / file://): connects to http://127.0.0.1:8000
 * 2. Unified Cloud Deployment (FastAPI serves both UI and API):
 *    - Automatically uses window.location.origin (e.g. https://friday-app.onrender.com)
 * 3. Separate Cloud Deployment (Static Site + Separate Web Service):
 *    - Uses window.localStorage 'friday_backend_api_url' or window.__FRIDAY_BACKEND_URL__
 *    - Or falls back to the configured DEFAULT_EXTERNAL_BACKEND_URL
 */

(function initFridayConfig(global) {
  const isLocal =
    global.location.hostname === "127.0.0.1" ||
    global.location.hostname === "localhost" ||
    !global.location.hostname;

  // Default fallback if hosted on an external static site separate from the backend
  const DEFAULT_EXTERNAL_BACKEND_URL = "https://friday-app.onrender.com";

  let computedApiUrl;
  if (isLocal) {
    computedApiUrl = "http://127.0.0.1:8000";
  } else {
    // 1. Check explicit runtime override (localStorage or window variable)
    const runtimeOverride =
      (global.__FRIDAY_BACKEND_URL__ && global.__FRIDAY_BACKEND_URL__.trim()) ||
      global.localStorage.getItem("friday_backend_api_url");

    if (runtimeOverride) {
      computedApiUrl = runtimeOverride.replace(/\/+$/, "");
    } else if (global.location && (global.location.protocol === "http:" || global.location.protocol === "https:")) {
      // 2. In unified deployment, window.location.origin hosts the FastAPI backend directly
      computedApiUrl = global.location.origin;
    } else {
      // 3. Fallback
      computedApiUrl = DEFAULT_EXTERNAL_BACKEND_URL;
    }
  }

  global.FRIDAY_CONFIG = {
    API_URL: computedApiUrl,
    IS_PRODUCTION: !isLocal,
  };
})(window);
