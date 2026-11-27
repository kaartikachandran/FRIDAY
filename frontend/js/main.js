/**
 * FRIDAY Shared Navigation, Profile Dropdown & UI Helpers
 */

(function initNavigation() {
  const toggleBtn = document.querySelector("[data-nav-toggle]");
  const navMenu = document.querySelector("[data-nav-menu]");

  if (toggleBtn && navMenu) {
    const closeMenu = () => {
      navMenu.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    };

    toggleBtn.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });

    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    });
  }

  // Shared Profile dropdown menu (Dashboard, Article, Category, Saved pages)
  const profileToggle = document.querySelector("[data-profile-toggle]");
  const profileDropdown = document.querySelector("[data-profile-dropdown]");
  if (profileToggle && profileDropdown) {
    profileToggle.addEventListener("click", () => {
      const open = profileDropdown.classList.toggle("is-open");
      profileToggle.setAttribute("aria-expanded", String(open));
    });

    document.addEventListener("click", (event) => {
      if (!profileDropdown.contains(event.target) && !profileToggle.contains(event.target)) {
        profileDropdown.classList.remove("is-open");
        profileToggle.setAttribute("aria-expanded", "false");
      }
    });

    // Handle logout link if clicked
    profileDropdown.querySelectorAll("[data-logout-btn]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        if (window.FRIDAY_API && typeof window.FRIDAY_API.logout === "function") {
          window.FRIDAY_API.logout();
        }
        window.location.href = "login.html";
      });
    });

    // Check session token validity on page load if user is logged in
    if (window.FRIDAY_API && window.FRIDAY_API.isAuthenticated()) {
      window.FRIDAY_API.getMe().then((res) => {
        if (!res.ok) {
          // Token invalid or expired, clear and let user re-authenticate when needed
          window.FRIDAY_API.logout();
        } else {
          // Update profile title in dropdown
          const titleEl = profileDropdown.querySelector(".profile-dropdown-title");
          const subEl = profileDropdown.querySelector(".profile-dropdown-sub");
          if (titleEl && res.data.full_name) titleEl.textContent = res.data.full_name;
          if (subEl && res.data.email) subEl.textContent = res.data.email;
        }
      });
    }
  }
})();
