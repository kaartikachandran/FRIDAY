/**
 * FRIDAY Stage 2 Onboarding & Preference Interface (Frontend Preview Only)
 * Stores preview selections in browser localStorage so users can test the
 * onboarding workflow; real user-account persistence is planned for Stages 8-9.
 */

(function initOnboarding() {
  const STORAGE_KEY = "friday_stage2_onboarding_preview";
  const DEFAULT_STATE = {
    interests: [],
    explanationStyle: "Balanced",
    briefingCadence: "Morning Briefing",
    recommendationsEnabled: true,
    voiceEnabled: true,
  };

  const screens = Array.from(document.querySelectorAll("[data-step-screen]"));
  const indicators = Array.from(document.querySelectorAll("[data-step-indicator]"));
  const progressFillEl = document.querySelector("[data-progress-fill]");
  const interestCheckboxes = Array.from(document.querySelectorAll('input[name="interests"]'));
  const selectedCountEl = document.querySelector("[data-selected-count]");
  const interestsBanner = document.getElementById("interests-banner");
  const summaryBanner = document.getElementById("summary-banner");

  if (!screens.length) return;

  let currentStep = 1;

  function loadPreviewState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      const parsed = JSON.parse(raw);
      return {
        interests: Array.isArray(parsed.interests) ? parsed.interests : [],
        explanationStyle: parsed.explanationStyle || DEFAULT_STATE.explanationStyle,
        briefingCadence: parsed.briefingCadence || DEFAULT_STATE.briefingCadence,
        recommendationsEnabled:
          typeof parsed.recommendationsEnabled === "boolean"
            ? parsed.recommendationsEnabled
            : DEFAULT_STATE.recommendationsEnabled,
        voiceEnabled:
          typeof parsed.voiceEnabled === "boolean"
            ? parsed.voiceEnabled
            : DEFAULT_STATE.voiceEnabled,
      };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  function showBanner(bannerEl, type, message, actionLink = null) {
    if (!bannerEl) return;
    bannerEl.className = `onboarding-banner is-visible onboarding-banner-${type}`;
    bannerEl.textContent = message;

    if (actionLink) {
      const space = document.createTextNode(" ");
      const link = document.createElement("a");
      link.href = actionLink.href;
      link.textContent = actionLink.label;
      link.style.fontWeight = "700";
      link.style.textDecoration = "underline";
      bannerEl.append(space, link);
    }
  }

  function hideBanner(bannerEl) {
    if (!bannerEl) return;
    bannerEl.className = "onboarding-banner";
    bannerEl.textContent = "";
  }

  function syncInterestCards() {
    let count = 0;
    interestCheckboxes.forEach((checkbox) => {
      const card = checkbox.closest(".interest-card");
      if (checkbox.checked) count += 1;
      if (card) {
        card.classList.toggle("is-selected", checkbox.checked);
      }
    });

    if (selectedCountEl) {
      selectedCountEl.textContent = `${count} selected`;
    }
    if (count > 0) {
      hideBanner(interestsBanner);
    }
  }

  function syncRadioCards(groupName) {
    const group = document.querySelector(`[data-radio-group="${groupName}"]`);
    if (!group) return;

    group.querySelectorAll('input[type="radio"]').forEach((radio) => {
      const card = radio.closest(".choice-card");
      if (card) {
        card.classList.toggle("is-selected", radio.checked);
      }
    });
  }

  function getSelectedState() {
    const interests = interestCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
    const explanationRadio = document.querySelector('input[name="explanationStyle"]:checked');
    const cadenceRadio = document.querySelector('input[name="briefingCadence"]:checked');
    const recToggle = document.getElementById("pref-recommendations");
    const voiceToggle = document.getElementById("pref-voice");

    return {
      interests,
      explanationStyle: explanationRadio ? explanationRadio.value : DEFAULT_STATE.explanationStyle,
      briefingCadence: cadenceRadio ? cadenceRadio.value : DEFAULT_STATE.briefingCadence,
      recommendationsEnabled: recToggle ? recToggle.checked : DEFAULT_STATE.recommendationsEnabled,
      voiceEnabled: voiceToggle ? voiceToggle.checked : DEFAULT_STATE.voiceEnabled,
    };
  }

  function applyStateToUI(state) {
    interestCheckboxes.forEach((cb) => {
      cb.checked = state.interests.includes(cb.value);
    });
    syncInterestCards();

    document.querySelectorAll('input[name="explanationStyle"]').forEach((radio) => {
      radio.checked = radio.value === state.explanationStyle;
    });
    syncRadioCards("explanationStyle");

    document.querySelectorAll('input[name="briefingCadence"]').forEach((radio) => {
      radio.checked = radio.value === state.briefingCadence;
    });
    syncRadioCards("briefingCadence");

    const recToggle = document.getElementById("pref-recommendations");
    const voiceToggle = document.getElementById("pref-voice");
    if (recToggle) recToggle.checked = state.recommendationsEnabled;
    if (voiceToggle) voiceToggle.checked = state.voiceEnabled;
  }

  function renderSummary() {
    const state = getSelectedState();
    const chipsContainer = document.getElementById("summary-interests");
    const explanationEl = document.getElementById("summary-explanation");
    const cadenceEl = document.getElementById("summary-cadence");
    const recEl = document.getElementById("summary-recommendations");
    const voiceEl = document.getElementById("summary-voice");

    if (chipsContainer) {
      chipsContainer.innerHTML = "";
      if (!state.interests.length) {
        const emptyMsg = document.createElement("span");
        emptyMsg.textContent = "No interests selected yet.";
        chipsContainer.appendChild(emptyMsg);
      } else {
        state.interests.forEach((interest) => {
          const chip = document.createElement("span");
          chip.className = "summary-chip";

          const dot = document.createElement("span");
          dot.className = "summary-chip-dot";
          dot.setAttribute("aria-hidden", "true");

          const label = document.createElement("span");
          label.textContent = interest;

          chip.append(dot, label);
          chipsContainer.appendChild(chip);
        });
      }
    }

    if (explanationEl) explanationEl.textContent = state.explanationStyle;
    if (cadenceEl) cadenceEl.textContent = state.briefingCadence;
    if (recEl) recEl.textContent = state.recommendationsEnabled ? "Enabled" : "Disabled";
    if (voiceEl) voiceEl.textContent = state.voiceEnabled ? "Enabled" : "Disabled";
  }

  function goToStep(stepNumber) {
    currentStep = Math.max(1, Math.min(screens.length, stepNumber));

    screens.forEach((screen) => {
      const step = Number(screen.getAttribute("data-step-screen"));
      screen.classList.toggle("is-active", step === currentStep);
    });

    indicators.forEach((indicator) => {
      const step = Number(indicator.getAttribute("data-step-indicator"));
      indicator.classList.toggle("is-active", step === currentStep);
      indicator.classList.toggle("is-complete", step < currentStep);
    });

    if (progressFillEl) {
      progressFillEl.style.width = `${(currentStep / screens.length) * 100}%`;
    }

    if (currentStep === 4) {
      renderSummary();
    } else {
      hideBanner(summaryBanner);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Event wiring
  interestCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", syncInterestCards);
  });

  ["explanationStyle", "briefingCadence"].forEach((groupName) => {
    const group = document.querySelector(`[data-radio-group="${groupName}"]`);
    if (!group) return;
    group.addEventListener("change", () => syncRadioCards(groupName));
  });

  const selectAllBtn = document.querySelector("[data-select-all]");
  const clearAllBtn = document.querySelector("[data-clear-all]");

  if (selectAllBtn) {
    selectAllBtn.addEventListener("click", () => {
      interestCheckboxes.forEach((cb) => {
        cb.checked = true;
      });
      syncInterestCards();
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      interestCheckboxes.forEach((cb) => {
        cb.checked = false;
      });
      syncInterestCards();
    });
  }

  document.querySelectorAll("[data-next-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (currentStep === 2) {
        const selectedCount = interestCheckboxes.filter((cb) => cb.checked).length;
        if (selectedCount === 0) {
          showBanner(
            interestsBanner,
            "error",
            "Please select at least one technology interest so FRIDAY knows what to prioritize."
          );
          return;
        }
      }
      goToStep(currentStep + 1);
    });
  });

  document.querySelectorAll("[data-prev-step]").forEach((btn) => {
    btn.addEventListener("click", () => goToStep(currentStep - 1));
  });

  document.querySelectorAll("[data-jump-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.getAttribute("data-jump-step"));
      if (target) goToStep(target);
    });
  });

  const savePreviewBtn = document.querySelector("[data-save-preview]");
  if (savePreviewBtn) {
    savePreviewBtn.addEventListener("click", () => {
      const state = getSelectedState();
      if (!state.interests.length) {
        showBanner(
          summaryBanner,
          "error",
          "Please choose at least one technology interest before saving preview preferences."
        );
        return;
      }

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors in restricted browsing modes
      }

      showBanner(
        summaryBanner,
        "info",
        "Preferences saved successfully. Your personalized feed and topics are now configured.",
        { href: "dashboard.html", label: "Go to Dashboard →" }
      );
    });
  }

  const resetBtn = document.querySelector("[data-reset-preferences]");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage access errors
      }
      applyStateToUI(DEFAULT_STATE);
      hideBanner(interestsBanner);
      hideBanner(summaryBanner);
      goToStep(2);
    });
  }

  // Initialize UI from any saved Stage 2 preview state
  applyStateToUI(loadPreviewState());
})();
