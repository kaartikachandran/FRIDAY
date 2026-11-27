/**
 * FRIDAY Authentication Form Validation & Controls (Stage 1 Frontend Only)
 * Note: No real accounts, sessions, or OAuth are executed in Stage 1.
 */

(function initAuthForms() {
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,24}$/;

  const banner = document.querySelector("[data-form-banner]");

  function showBanner(type, message, actionLink = null) {
    if (!banner) return;
    banner.className = `form-banner is-visible form-banner-${type}`;
    banner.textContent = message;

    if (actionLink) {
      const space = document.createTextNode(" ");
      const link = document.createElement("a");
      link.href = actionLink.href;
      link.textContent = actionLink.label;
      link.style.fontWeight = "700";
      link.style.textDecoration = "underline";
      banner.append(space, link);
    }
  }

  function hideBanner() {
    if (!banner) return;
    banner.className = "form-banner";
    banner.textContent = "";
  }

  function setFieldError(fieldName, message) {
    const fieldWrap = document.querySelector(`[data-field="${fieldName}"]`);
    const errorEl = document.querySelector(`[data-error-for="${fieldName}"]`);
    const inputEl = document.getElementById(fieldName);

    if (fieldWrap) {
      fieldWrap.classList.toggle("has-error", Boolean(message));
    }
    if (errorEl) {
      errorEl.textContent = message || "";
    }
    if (inputEl) {
      inputEl.setAttribute("aria-invalid", message ? "true" : "false");
    }
  }

  function validateRules(rules) {
    let firstInvalidInput = null;

    rules.forEach(({ field, check }) => {
      const inputEl = document.getElementById(field);
      const value = inputEl ? inputEl.value : "";
      const errorMessage = check(value.trim(), value);

      setFieldError(field, errorMessage);
      if (errorMessage && !firstInvalidInput && inputEl) {
        firstInvalidInput = inputEl;
      }
    });

    if (firstInvalidInput) {
      firstInvalidInput.focus();
      return false;
    }
    return true;
  }

  function bindLiveClearing(form, rules) {
    rules.forEach(({ field, check }) => {
      const inputEl = document.getElementById(field);
      if (!inputEl) return;

      inputEl.addEventListener("input", () => {
        if (inputEl.getAttribute("aria-invalid") === "true") {
          const errorMessage = check(inputEl.value.trim(), inputEl.value);
          setFieldError(field, errorMessage);
        }
        hideBanner();
      });
    });

    form.addEventListener("reset", hideBanner);
  }

  // Password visibility toggles
  document.querySelectorAll("[data-toggle-password]").forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.getAttribute("data-toggle-password");
      const input = targetId ? document.getElementById(targetId) : null;
      if (!input) return;

      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      button.textContent = isHidden ? "Hide" : "Show";
      button.setAttribute("aria-pressed", String(isHidden));
      button.setAttribute(
        "aria-label",
        `${isHidden ? "Hide" : "Show"} ${targetId === "confirmPassword" ? "confirm password" : "password"}`
      );
    });
  });

  // Google sign-in button
  document.querySelectorAll("[data-google-preview]").forEach((button) => {
    button.addEventListener("click", () => {
      showBanner(
        "info",
        "Google sign-in is currently unavailable. Please sign in with your email and password."
      );
    });
  });

  // Forgot password link
  const forgotLink = document.querySelector("[data-forgot-password]");
  if (forgotLink) {
    forgotLink.addEventListener("click", (event) => {
      event.preventDefault();
      showBanner(
        "info",
        "Password recovery is currently unavailable. Please contact your system administrator or register a new account."
      );
    });
  }

  // Registration Form Rules & Submit Handler
  const registerForm = document.getElementById("register-form");
  if (registerForm) {
    const registerRules = [
      {
        field: "firstName",
        check: (val) => (val ? "" : "Please enter your first name."),
      },
      {
        field: "lastName",
        check: (val) => (val ? "" : "Please enter your last name."),
      },
      {
        field: "username",
        check: (val) => {
          if (!val) return "Please choose a username.";
          if (!USERNAME_PATTERN.test(val)) {
            return "Username must be 3–24 characters (letters, numbers, _ or -).";
          }
          return "";
        },
      },
      {
        field: "email",
        check: (val) => {
          if (!val) return "Please enter your email address.";
          if (!EMAIL_PATTERN.test(val)) return "Please enter a valid email address.";
          return "";
        },
      },
      {
        field: "password",
        check: (_trimmed, raw) => {
          if (!raw) return "Please create a password.";
          if (raw.length < 8) return "Password must be at least 8 characters long.";
          return "";
        },
      },
      {
        field: "confirmPassword",
        check: (_trimmed, raw) => {
          const passwordInput = document.getElementById("password");
          const passwordVal = passwordInput ? passwordInput.value : "";
          if (!raw) return "Please confirm your password.";
          if (raw !== passwordVal) return "Passwords do not match.";
          return "";
        },
      },
    ];

    bindLiveClearing(registerForm, registerRules);

    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!validateRules(registerRules)) {
        showBanner("error", "Please fix the highlighted fields before continuing.");
        return;
      }

      const firstName = document.getElementById("firstName").value.trim();
      const lastName = document.getElementById("lastName").value.trim();
      const fullName = `${firstName} ${lastName}`.trim();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;

      const submitBtn = registerForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Creating Account...";
      }

      showBanner("info", "Connecting to FRIDAY backend to register your account...");

      if (window.FRIDAY_API && typeof window.FRIDAY_API.registerUser === "function") {
        const res = await window.FRIDAY_API.registerUser(fullName, email, password);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Create Account";
        }

        if (res.ok) {
          showBanner(
            "success",
            `Account successfully created for ${res.data.email}! You can now log in:`,
            { href: "login.html", label: "Proceed to Login →" }
          );
          registerForm.reset();
        } else {
          showBanner("error", res.error || "Failed to create account. Please check your details.");
        }
      } else {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Create Account";
        }
        showBanner(
          "error",
          "Backend API client is not loaded. Please make sure api.js is included."
        );
      }
    });
  }

  // Login Form Rules & Submit Handler
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    const loginRules = [
      {
        field: "identifier",
        check: (val) => (val ? "" : "Please enter your username or email address."),
      },
      {
        field: "loginPassword",
        check: (_trimmed, raw) => (raw ? "" : "Please enter your password."),
      },
    ];

    bindLiveClearing(loginForm, loginRules);

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!validateRules(loginRules)) {
        showBanner("error", "Please enter both your username/email and password.");
        return;
      }

      const identifier = document.getElementById("identifier").value.trim();
      const password = document.getElementById("loginPassword").value;

      const submitBtn = loginForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Signing In...";
      }

      showBanner("info", "Authenticating credentials with FRIDAY backend...");

      if (window.FRIDAY_API && typeof window.FRIDAY_API.loginUser === "function") {
        const res = await window.FRIDAY_API.loginUser(identifier, password);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Log In";
        }

        if (res.ok && res.data && res.data.access_token) {
          showBanner(
            "success",
            `Welcome back, ${res.data.user.full_name}! Redirecting to your dashboard...`,
            { href: "dashboard.html", label: "Go to Dashboard →" }
          );
          setTimeout(() => {
            window.location.href = "dashboard.html";
          }, 1000);
        } else {
          showBanner("error", res.error || "Invalid email or password. Please try again.");
        }
      } else {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Log In";
        }
        showBanner(
          "error",
          "Backend API client is not loaded. Please ensure api.js is included."
        );
      }
    });
  }
})();
