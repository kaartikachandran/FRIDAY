/**
 * FRIDAY Stage 4 — Category-Specific News View Controller
 * Supports all 9 technology categories via ?cat=<slug> and interactive category tabs.
 */

(async function initCategoryPage() {
  const api = window.FRIDAY_NEWS;
  if (!api) return;

  api.updateHeaderSavedCount();

  const switcherEl = document.getElementById("category-switcher");
  const gridEl = document.getElementById("category-news-grid");
  const headingEl = document.getElementById("category-heading");
  const descEl = document.getElementById("category-description");
  const feedHeadingEl = document.getElementById("category-feed-heading");
  const countEl = document.getElementById("category-feed-count");

  if (!switcherEl || !gridEl) return;

  const params = new URLSearchParams(window.location.search);
  const initialSlug = params.get("cat");
  let activeCategory =
    (initialSlug && api.getCategoryBySlug(initialSlug)) || api.CATEGORIES[0];

  let liveCategoryArticles = [];

  async function fetchCategoryNews() {
    if (window.FRIDAY_API && typeof window.FRIDAY_API.getNewsFeed === "function") {
      try {
        const resp = await window.FRIDAY_API.getNewsFeed({
          category: activeCategory.name,
          limit: 50,
        });
        const items = (resp && resp.ok && resp.data && Array.isArray(resp.data.articles))
          ? resp.data.articles
          : [];

        liveCategoryArticles = items.map((item) => {
          let dateStr = "Recent";
          if (item.published_at) {
            try {
              dateStr = new Date(item.published_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });
            } catch {
              dateStr = "Recent";
            }
          }
          return {
            id: String(item.id),
            category: item.category,
            headline: item.headline,
            publisher: item.source_name || "Verified Source",
            date: dateStr,
            readTime: "3 min read",
            image: item.image_url || "../assets/tech-placeholder.svg",
            imageAlt: item.headline,
            summary: item.description || item.headline,
            sourceUrl: item.article_url,
            isLive: true,
          };
        });
      } catch (err) {
        console.warn("Could not fetch category news:", err);
        liveCategoryArticles = [];
      }
    }
  }

  async function renderCategoryView() {
    document.title = `${activeCategory.name} — FRIDAY`;

    if (headingEl) headingEl.textContent = activeCategory.name;
    if (descEl) descEl.textContent = activeCategory.description;
    if (feedHeadingEl) feedHeadingEl.textContent = `${activeCategory.name}`;

    await fetchCategoryNews();
    const items = liveCategoryArticles;

    if (countEl) {
      countEl.textContent = `Showing ${items.length} ${items.length === 1 ? "article" : "articles"}`;
    }

    // Render switcher links
    switcherEl.innerHTML = "";
    api.CATEGORIES.forEach((cat) => {
      const link = document.createElement("a");
      link.href = `category.html?cat=${encodeURIComponent(cat.slug)}`;
      link.className = `category-pill${cat.slug === activeCategory.slug ? " is-active" : ""}`;
      link.textContent = cat.name;
      if (cat.slug === activeCategory.slug) {
        link.setAttribute("aria-current", "page");
      }
      link.addEventListener("click", (event) => {
        event.preventDefault();
        activeCategory = cat;
        if (window.history && typeof window.history.replaceState === "function") {
          window.history.replaceState(null, "", link.href);
        }
        renderCategoryView();
      });
      switcherEl.appendChild(link);
    });

    // Render category cards
    gridEl.innerHTML = "";
    if (items.length === 0) {
      gridEl.innerHTML = `<div style="grid-column: 1 / -1; padding: 2rem; text-align: center; color: var(--navy-muted);">No live articles found for ${activeCategory.name} yet.</div>`;
      return;
    }

    items.forEach((article, index) => {
      gridEl.appendChild(
        api.createNewsCardElement(article, {
          isFeatured: index === 0 && items.length > 1,
        })
      );
    });
  }

  renderCategoryView();
})();
