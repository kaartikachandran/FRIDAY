/**
 * FRIDAY Stage 7 — User Profile, Settings & Activity Controller
 * Manages user profile details, interest & personalization preferences,
 * and reading metrics via localStorage demo storage.
 */

(function initProfileModule() {
  const newsApi = window.FRIDAY_NEWS;
  const chatbotApi = window.FRIDAY_CHATBOT;

  const PROFILE_STORAGE_KEY = "friday_stage7_user_profile";
  const PREFS_STORAGE_KEY = "friday_stage2_onboarding_preview";
  const VOICE_PREF_KEY = "friday_stage6_voice_enabled";

  const DEFAULT_PROFILE = {
    firstName: "Alex",
    lastName: "Taylor",
    username: "alextaylor",
    email: "alex.taylor@example.com",
    role: "AI & Technology Enthusiast",
    bio: "Exploring foundation models, modern semiconductor fabrication, and distributed cloud computing systems with FRIDAY.",
    joinedDate: "November 2026",
    accountType: "Demo Early Access",
  };

  const DEFAULT_PREFERENCES = {
    interests: [
      "Artificial Intelligence",
      "Semiconductors and Chips",
      "Software and Development",
      "Cybersecurity",
    ],
    explanationStyle: "Balanced",
    briefingCadence: "Morning Briefing",
    recommendationsEnabled: true,
    voiceEnabled: true,
    explanationDepth: "Intermediate",
    notificationsEnabled: true,
  };

  // Helper to load profile
  function loadUserProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PROFILE };
      return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_PROFILE };
    }
  }

  function saveUserProfile(profileData) {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileData));
      return true;
    } catch {
      return false;
    }
  }

  function loadPreferences() {
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const voiceRaw = localStorage.getItem(VOICE_PREF_KEY);
      const voiceEnabled = voiceRaw !== null ? voiceRaw === "true" : parsed.voiceEnabled !== false;

      return {
        ...DEFAULT_PREFERENCES,
        ...parsed,
        voiceEnabled,
      };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  }

  function savePreferences(prefsData) {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefsData));
      if (typeof prefsData.voiceEnabled === "boolean") {
        localStorage.setItem(VOICE_PREF_KEY, String(prefsData.voiceEnabled));
      }
      return true;
    } catch {
      return false;
    }
  }

  // Populate Profile Form and Sidebar
  function renderProfileDetails() {
    const profile = loadUserProfile();
    const initials = `${(profile.firstName || "F")[0]}${(profile.lastName || "A")[0]}`.toUpperCase();

    // Avatars & text spans
    document.querySelectorAll("[data-profile-initials]").forEach((el) => {
      el.textContent = initials;
    });
    document.querySelectorAll("[data-profile-fullname]").forEach((el) => {
      el.textContent = `${profile.firstName} ${profile.lastName}`.trim();
    });
    document.querySelectorAll("[data-profile-username]").forEach((el) => {
      el.textContent = `@${profile.username}`;
    });
    document.querySelectorAll("[data-profile-email]").forEach((el) => {
      el.textContent = profile.email;
    });

    // Form inputs
    const setInputValue = (id, val) => {
      const input = document.getElementById(id);
      if (input) input.value = val || "";
    };

    setInputValue("profile-first-name", profile.firstName);
    setInputValue("profile-last-name", profile.lastName);
    setInputValue("profile-username", profile.username);
    setInputValue("profile-email", profile.email);
    setInputValue("profile-bio", profile.bio);
    setInputValue("profile-role", profile.role);
    setInputValue("profile-joined", profile.joinedDate);
    setInputValue("profile-tier", profile.accountType);
  }

  // Populate Preferences Section
  function renderPreferencesForm() {
    const prefs = loadPreferences();

    // Populate Interest Tags Checklist
    const interestsContainer = document.getElementById("profile-interests-grid");
    if (interestsContainer && newsApi && newsApi.CATEGORIES) {
      interestsContainer.innerHTML = "";
      newsApi.CATEGORIES.forEach((cat) => {
        const isChecked = prefs.interests.includes(cat.name);
        const label = document.createElement("label");
        label.className = `interest-tag-label${isChecked ? " is-checked" : ""}`;

        const input = document.createElement("input");
        input.type = "checkbox";
        input.name = "tech-interests";
        input.value = cat.name;
        input.checked = isChecked;

        input.addEventListener("change", () => {
          label.classList.toggle("is-checked", input.checked);
        });

        const span = document.createElement("span");
        span.textContent = cat.name;

        label.append(input, span);
        interestsContainer.appendChild(label);
      });
    }

    // Set dropdowns & toggles
    const setSelectVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };
    const setCheckVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    };

    setSelectVal("pref-explanation-style", prefs.explanationStyle);
    setSelectVal("pref-explanation-depth", prefs.explanationDepth);
    setSelectVal("pref-briefing-cadence", prefs.briefingCadence);
    setCheckVal("pref-recommendations", prefs.recommendationsEnabled);
    setCheckVal("pref-voice", prefs.voiceEnabled);
    setCheckVal("pref-notifications", prefs.notificationsEnabled);
  }

  // Render Activity Metrics & Recently Read List
  function renderActivityDashboard() {
    if (!newsApi) return;

    const readArticles = newsApi.getRecentReadArticles(10);
    const savedArticles = newsApi.getSavedArticles();
    const convos = chatbotApi ? chatbotApi.loadConversations() : [];

    // Metrics counters
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setText("metric-read-count", readArticles.length);
    setText("metric-saved-count", savedArticles.length);
    setText("metric-convo-count", convos.length);

    // Reading Activity Table / List
    const tableBody = document.getElementById("recent-reads-table-body");
    const emptyState = document.getElementById("activity-empty-state");
    const tableWrap = document.getElementById("activity-table-wrap");

    if (tableBody) {
      tableBody.innerHTML = "";
      if (readArticles.length === 0) {
        if (emptyState) emptyState.hidden = false;
        if (tableWrap) tableWrap.hidden = true;
      } else {
        if (emptyState) emptyState.hidden = true;
        if (tableWrap) tableWrap.hidden = false;

        readArticles.forEach((article) => {
          const tr = document.createElement("tr");

          const tdArticle = document.createElement("td");
          const a = document.createElement("a");
          a.href = `article.html?id=${encodeURIComponent(article.id)}`;
          a.className = "activity-article-link";
          a.textContent = article.headline.replace("[Demo] ", "");
          tdArticle.appendChild(a);

          const tdCat = document.createElement("td");
          tdCat.innerHTML = `<span class="category-pill">${article.category}</span>`;

          const tdPublisher = document.createElement("td");
          tdPublisher.textContent = article.publisher;

          const tdDate = document.createElement("td");
          tdDate.innerHTML = `<span style="font-size: 0.8rem; color: var(--text-muted);">${article.readDateFormatted || "Recently"} at ${article.readTimeFormatted || ""}</span>`;

          const tdAction = document.createElement("td");
          const readBtn = document.createElement("a");
          readBtn.href = `article.html?id=${encodeURIComponent(article.id)}`;
          readBtn.className = "btn btn-secondary";
          readBtn.style.padding = "0.3rem 0.65rem";
          readBtn.style.fontSize = "0.8rem";
          readBtn.textContent = "Revisit";
          tdAction.appendChild(readBtn);

          tr.append(tdArticle, tdCat, tdPublisher, tdDate, tdAction);
          tableBody.appendChild(tr);
        });
      }
    }
  }

  // Wire Forms & Buttons
  function wireProfileEvents() {
    const profileForm = document.getElementById("profile-edit-form");
    const profileAlert = document.getElementById("profile-alert-banner");

    if (profileForm) {
      profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const current = loadUserProfile();
        const updated = {
          ...current,
          firstName: document.getElementById("profile-first-name").value.trim(),
          lastName: document.getElementById("profile-last-name").value.trim(),
          username: document.getElementById("profile-username").value.trim(),
          email: document.getElementById("profile-email").value.trim(),
          bio: document.getElementById("profile-bio").value.trim(),
          role: document.getElementById("profile-role").value.trim(),
        };

        saveUserProfile(updated);
        renderProfileDetails();

        // If authenticated with backend, update backend database as well
        if (window.FRIDAY_API && window.FRIDAY_API.isAuthenticated()) {
          await window.FRIDAY_API.updateProfile({
            full_name: `${updated.firstName} ${updated.lastName}`.trim(),
            role: updated.role,
            bio: updated.bio,
          });
        }

        if (profileAlert) {
          profileAlert.className = "settings-alert-banner is-visible is-success";
          profileAlert.textContent = "Profile details saved successfully!";
          setTimeout(() => {
            profileAlert.className = "settings-alert-banner";
          }, 3500);
        }
      });
    }

    const prefsForm = document.getElementById("preferences-edit-form");
    const prefsAlert = document.getElementById("prefs-alert-banner");

    if (prefsForm) {
      prefsForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        // Selected interest tags
        const selectedInterests = Array.from(
          document.querySelectorAll('input[name="tech-interests"]:checked')
        ).map((cb) => cb.value);

        const updatedPrefs = {
          interests: selectedInterests,
          preferred_categories: selectedInterests,
          explanation_style: document.getElementById("pref-explanation-style").value,
          explanation_depth: document.getElementById("pref-explanation-depth").value,
          briefing_cadence: document.getElementById("pref-briefing-cadence").value,
          recommendations_enabled: document.getElementById("pref-recommendations").checked,
          voice_enabled: document.getElementById("pref-voice").checked,
          notifications_enabled: document.getElementById("pref-notifications").checked,
          explanationStyle: document.getElementById("pref-explanation-style").value,
          explanationDepth: document.getElementById("pref-explanation-depth").value,
          briefingCadence: document.getElementById("pref-briefing-cadence").value,
          recommendationsEnabled: document.getElementById("pref-recommendations").checked,
          voiceEnabled: document.getElementById("pref-voice").checked,
          notificationsEnabled: document.getElementById("pref-notifications").checked,
        };

        savePreferences(updatedPrefs);

        // Sync to backend if authenticated
        if (window.FRIDAY_API && window.FRIDAY_API.isAuthenticated()) {
          await window.FRIDAY_API.updatePreferences(updatedPrefs);
        }

        if (prefsAlert) {
          prefsAlert.className = "settings-alert-banner is-visible is-success";
          prefsAlert.textContent = "Personalization & AI preferences updated successfully!";
          setTimeout(() => {
            prefsAlert.className = "settings-alert-banner";
          }, 3500);
        }
      });
    }
  }

  // Initialize on load
  function init() {
    renderProfileDetails();
    renderPreferencesForm();
    renderActivityDashboard();
    wireProfileEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.FRIDAY_PROFILE = {
    loadUserProfile,
    saveUserProfile,
    loadPreferences,
    savePreferences,
    renderActivityDashboard,
  };
})();
