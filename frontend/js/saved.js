/**
 * FRIDAY Stage 4 — Saved Articles Page Controller
 * Uses the shared FRIDAY_NEWS localStorage persistence without duplicating storage.
 */

(function initSavedPage() {
  const api = window.FRIDAY_NEWS;
  if (!api) return;

  const gridEl = document.getElementById("saved-news-grid");
  const emptyStateEl = document.getElementById("saved-empty-state");
  const countEl = document.getElementById("saved-summary-count");
  const clearAllBtn = document.getElementById("clear-all-saved-btn");

  if (!gridEl) return;

  function renderSavedArticles() {
    const savedList = api.getSavedArticles();
    api.updateHeaderSavedCount(savedList.length);

    if (countEl) {
      countEl.textContent = `${savedList.length} saved ${savedList.length === 1 ? "article" : "articles"}`;
    }

    if (clearAllBtn) {
      clearAllBtn.hidden = savedList.length === 0;
    }

    gridEl.innerHTML = "";
    if (!savedList.length) {
      if (emptyStateEl) emptyStateEl.classList.add("is-visible");
      return;
    }

    if (emptyStateEl) emptyStateEl.classList.remove("is-visible");

    savedList.forEach((article) => {
      gridEl.appendChild(
        api.createNewsCardElement(article, {
          saveLabelActive: "Remove",
          saveLabelInactive: "Save",
          onSaveToggle: () => {
            renderSavedArticles();
          },
        })
      );
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      api.clearAllSaved();
      renderSavedArticles();
    });
  }

  renderSavedArticles();
})();
