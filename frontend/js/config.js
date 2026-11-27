/**
 * FRIDAY Production Configuration (Stage 12 Public Deployment).
 * 
 * Auto-detects local development vs deployed production environments:
 * - Localhost / 127.0.0.1: connects to local backend at http://127.0.0.1:8000
 * - Render / Production: auto-detects configured backend or uses localStorage override
 */

(function initFridayConfig(global) {
  const isLocal =
    global.location.hostname === "127.0.0.1" ||
    global.location.hostname === "localhost" ||
    !global.location.hostname;

  // When served by the FastAPI web service directly (unified production deployment),
  // window.location.origin is the exact server origin (e.g. https://friday.onrender.com).
  // When running locally under Live Server or file://, fallback to http://127.0.0.1:8000.
  let computedApiUrl = "http://127.0.0.1:8000";
  if (global.location && (global.location.protocol === "http:" || global.location.protocol === "https:")) {
    if (global.location.port === "8000" || !isLocal) {
      computedApiUrl = global.location.origin;
    }
  }

  global.FRIDAY_CONFIG = {
    API_URL: global.localStorage.getItem("friday_backend_api_url") || computedApiUrl,
    IS_PRODUCTION: !isLocal,
  };
})(window);
