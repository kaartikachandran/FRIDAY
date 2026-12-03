/**
 * FRIDAY Authentication Frontend Controller (Temporarily Disabled for Public Access)
 * Redirects any direct auth page access to the public news dashboard.
 */

(function initPublicAccessRedirect() {
  if (
    window.location.pathname.endsWith("/login.html") ||
    window.location.pathname.endsWith("/register.html")
  ) {
    window.location.replace("dashboard.html");
  }
})();
