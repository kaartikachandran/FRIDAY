/**
 * FRIDAY Stage 4 — Dedicated Article Detail Controller
 * Reads ?id=<articleId> from URL, populates editorial reading sections,
 * connects Save/Unsave to FRIDAY_NEWS storage, and renders related stories.
 */

(async function initArticlePage() {
  const api = window.FRIDAY_NEWS;
  if (!api) return;

  api.updateHeaderSavedCount();

  const params = new URLSearchParams(window.location.search);
  const articleId = params.get("id");
  let article = null;

  function formatOverviewHtml(text) {
    if (!text) return "<p>Detailed technology overview is being generated...</p>";
    const lines = text.split("\n");
    let html = "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (/^(WHAT HAPPENED\?|WHO IS INVOLVED\?|WHAT IS THE TECHNOLOGY\?|WHY IS THIS IMPORTANT\?|INDUSTRY IMPACT|WHAT HAPPENS NEXT\?)/i.test(trimmed)) {
        html += `<span class="overview-section-title">${trimmed}</span>`;
      } else {
        html += `<p class="overview-para">${trimmed}</p>`;
      }
    }
    return html;
  }

  function renderMarkdownHtml(md) {
    if (!md) return "<p>Full report is being compiled...</p>";
    // Simple fast safe markdown formatter
    const blocks = md.split(/\n\n+/);
    let html = "";
    for (const block of blocks) {
      let b = block.trim();
      if (!b) continue;
      if (b.startsWith("### ")) {
        html += `<h3>${b.replace(/^###\s+/, "")}</h3>`;
      } else if (b.startsWith("## ")) {
        html += `<h2>${b.replace(/^##\s+/, "")}</h2>`;
      } else if (b === "---") {
        html += `<hr/>`;
      } else {
        // inline formatting
        let p = b
          .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
          .replace(/\*(.*?)\*/g, "<em>$1</em>");
        html += `<p>${p}</p>`;
      }
    }
    return html;
  }

  // 1. First priority: Fetch real article from backend database
  if (articleId && window.FRIDAY_API && typeof window.FRIDAY_API.getNewsArticle === "function") {
    try {
      const resp = await window.FRIDAY_API.getNewsArticle(articleId);
      const item = (resp && resp.ok && resp.data) ? resp.data : (resp && resp.article ? resp.article : null);
      if (item && item.id) {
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

        const overviewText = item.detailed_overview || item.description || item.headline;
        const reportText = item.full_report || overviewText;

        article = {
          id: String(item.id),
          category: item.category || "Technology",
          headline: item.headline,
          publisher: item.source_name || "Verified Publisher",
          date: dateStr,
          readTime: "5 min read",
          image: item.image_url || "../assets/tech-placeholder.svg",
          imageAlt: item.headline,
          summary: overviewText,
          fullReport: reportText,
          highlights: [
            `Verified coverage reported by ${item.source_name || "official newsroom"}.`,
            `Key domain: ${item.category || "Global Technology"}.`,
            `Full external dispatch available through the official publisher link below.`,
          ],
          whyItMatters:
            `This development represents an important milestone for ${item.category || "the industry"}, influencing architecture roadmaps, developer workflows, and hardware efficiency.`,
          simpleExplanation:
            item.description || item.headline,
          sourceUrl: item.article_url,
          isTopStory: false,
          isLive: true,
        };
      }
    } catch (err) {
      console.warn("Could not fetch article from backend:", err);
    }
  }

  // 2. Only if not found in database, check demo articles (e.g. for legacy links)
  if (!article && articleId) {
    article = api.getArticleById(articleId);
  }

  const notFoundEl = document.getElementById("article-not-found");
  const headerCardEl = document.getElementById("article-header-card");
  const bodySectionEl = document.getElementById("article-body-section");

  if (!article) {
    if (notFoundEl) {
      notFoundEl.classList.add("is-visible");
      const h1 = notFoundEl.querySelector("h1");
      const p = notFoundEl.querySelector("p");
      if (h1) h1.textContent = "Article not found";
      if (p) p.textContent = `The requested article with ID "${articleId || ''}" could not be found in the FRIDAY news database.`;
    }
    if (headerCardEl) headerCardEl.hidden = true;
    if (bodySectionEl) bodySectionEl.hidden = true;
    return;
  }

  // Stage 7: Record reading activity (track article visit only when actually opened)
  if (typeof api.recordArticleRead === "function") {
    api.recordArticleRead(article.id);
  }

  document.title = `${article.headline} — FRIDAY`;

  const categoryUrl = api.getCategoryUrl(article.category);
  const breadcrumbCat = document.getElementById("breadcrumb-category-link");
  const categoryBadgeLink = document.getElementById("article-category-link");
  if (breadcrumbCat) {
    breadcrumbCat.href = categoryUrl;
    breadcrumbCat.textContent = article.category;
  }
  if (categoryBadgeLink) {
    categoryBadgeLink.href = categoryUrl;
    categoryBadgeLink.textContent = article.category;
  }

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText("article-date", article.date);
  setText("article-read-time", article.readTime || "");
  setText("article-headline", article.headline);
  setText("article-publisher", article.publisher);
  
  const summaryEl = document.getElementById("article-summary");
  if (summaryEl) {
    summaryEl.innerHTML = formatOverviewHtml(article.summary);
  }

  const fullReportEl = document.getElementById("article-full-report");
  if (fullReportEl) {
    fullReportEl.innerHTML = renderMarkdownHtml(article.fullReport);
  }

  setText("article-why-matters", article.whyItMatters);
  setText("article-simple-explanation", article.simpleExplanation);
  setText("source-publisher-heading", article.publisher);
  setText("related-category-name", article.category);

  // Update demo badge / publisher note if real article
  const demoBadge = document.querySelector(".demo-badge");
  const pubNote = document.querySelector(".article-publisher-note");
  if (article.isLive) {
    if (demoBadge) {
      demoBadge.textContent = article.publisher || "Verified Feed";
      demoBadge.style.background = "rgba(36, 121, 232, 0.15)";
      demoBadge.style.color = "#2479E8";
      demoBadge.style.borderColor = "rgba(36, 121, 232, 0.35)";
    }
    if (pubNote) {
      pubNote.textContent = `Live reporting from ${article.publisher}`;
    }
  }

  const heroImg = document.getElementById("article-hero-img");
  if (heroImg) {
    if (article.image) {
      heroImg.src = article.image;
      heroImg.alt = article.imageAlt || article.headline;
      heroImg.onerror = () => {
        heroImg.src = "../assets/tech-placeholder.svg";
      };
    } else {
      heroImg.src = "../assets/tech-placeholder.svg";
    }
  }

  // Highlights list
  const highlightsEl = document.getElementById("article-highlights");
  if (highlightsEl) {
    highlightsEl.innerHTML = "";
    article.highlights.forEach((point) => {
      const li = document.createElement("li");
      const dot = document.createElement("span");
      dot.className = "highlight-bullet";
      dot.setAttribute("aria-hidden", "true");
      const text = document.createElement("span");
      text.textContent = point;
      li.append(dot, text);
      highlightsEl.appendChild(li);
    });
  }

  // Original publisher link when available
  const sourceContainer = document.getElementById("source-link-container");
  const sourceNoteEl = document.getElementById("source-attribution-note");
  if (sourceContainer) {
    sourceContainer.innerHTML = "";
    if (article.sourceUrl) {
      const extLink = document.createElement("a");
      extLink.href = article.sourceUrl;
      extLink.target = "_blank";
      extLink.rel = "noopener noreferrer";
      extLink.className = "btn btn-secondary";
      extLink.textContent = "Read Original Publisher Article";
      sourceContainer.appendChild(extLink);
    } else {
      if (sourceNoteEl) {
        sourceNoteEl.textContent =
          "Original publisher link is not available for this article.";
      }
      const backBtn = document.createElement("a");
      backBtn.href = "dashboard.html";
      backBtn.className = "btn btn-secondary";
      backBtn.textContent = "Back to News Feed";
      sourceContainer.appendChild(backBtn);
    }
  }

  // Save / Unsave button
  const saveBtn = document.getElementById("article-save-btn");
  function syncSaveButton(isSaved) {
    if (!saveBtn) return;
    saveBtn.classList.toggle("is-saved", isSaved);
    saveBtn.textContent = isSaved ? "Saved" : "Save article";
    saveBtn.setAttribute("aria-pressed", String(isSaved));
  }

  syncSaveButton(api.isArticleSaved(article.id));

  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const result = api.toggleSavedArticle(article.id, article);
      syncSaveButton(result.nowSaved);
    });
  }

  // Stage 11: AI Summarize Feature
  const summarizeBtn = document.getElementById("ai-summarize-btn");
  if (summarizeBtn) {
    summarizeBtn.addEventListener("click", async () => {
      if (!window.FRIDAY_API || typeof window.FRIDAY_API.summarizeArticle !== "function") {
        if (typeof showNotice === "function") showNotice("AI summarization requires backend connection.");
        return;
      }

      summarizeBtn.disabled = true;
      const originalText = summarizeBtn.textContent;
      summarizeBtn.textContent = "Summarizing...";

      try {
        const resp = await window.FRIDAY_API.summarizeArticle({
          articleId: parseInt(article.id, 10) || null,
          headline: article.headline,
          content: article.summary || article.description,
          publisher: article.publisher,
          articleUrl: article.sourceUrl,
          style: "balanced",
        });

        if (resp && resp.ok && resp.data && resp.data.summary) {
          const summaryEl = document.getElementById("article-summary");
          if (summaryEl) {
            summaryEl.innerHTML = `<strong>[FRIDAY AI Summary]:</strong> ${resp.data.summary}`;
            summaryEl.style.borderLeft = "3px solid #2479E8";
            summaryEl.style.paddingLeft = "0.75rem";
          }
        } else {
          alert("AI Summarization notice: " + (resp.error || "Please configure FRIDAY_GEMINI_API_KEY in backend/.env for live AI summaries."));
        }
      } catch (err) {
        console.warn("Summarize request error:", err);
      } finally {
        summarizeBtn.disabled = false;
        summarizeBtn.textContent = originalText;
      }
    });
  }

  // Discuss with FRIDAY (Opens Chatbot with Article Context)
  const discussBtn = document.getElementById("discuss-friday-btn");
  if (discussBtn) {
    discussBtn.addEventListener("click", () => {
      if (window.FRIDAY_CHATBOT) {
        window.FRIDAY_CHATBOT.open(article);
      }
    });
  }

  // Related articles (fetch real related articles from SQLite database)
  const relatedGrid = document.getElementById("related-grid");
  if (relatedGrid) {
    try {
      if (window.FRIDAY_API && typeof window.FRIDAY_API.getNewsFeed === "function") {
        const relResp = await window.FRIDAY_API.getNewsFeed({
          category: article.category,
          limit: 6,
        });
        const relArticles = (relResp && relResp.ok && relResp.data && Array.isArray(relResp.data.articles))
          ? relResp.data.articles.filter((a) => String(a.id) !== String(article.id)).slice(0, 3)
          : [];

        if (relArticles.length > 0) {
          relatedGrid.innerHTML = "";
          relArticles.forEach((item) => {
            const card = document.createElement("div");
            card.className = "news-card";
            const imgUrl = item.image_url || "../assets/demo-ai.svg";
            card.innerHTML = `
              <div class="news-card-media" style="height: 140px;">
                <img src="${imgUrl}" alt="${item.headline}" loading="lazy" onerror="this.src='../assets/demo-ai.svg'">
              </div>
              <div class="news-card-body" style="padding: 1rem;">
                <div class="news-card-meta">
                  <span class="news-card-cat">${item.category}</span>
                  <span class="news-card-pub">${item.source_name}</span>
                </div>
                <h3 class="news-card-title" style="font-size: 0.95rem; line-height: 1.35; margin: 0.35rem 0;">
                  <a href="article.html?id=${item.id}" style="color: inherit; text-decoration: none;">${item.headline}</a>
                </h3>
              </div>
            `;
            relatedGrid.appendChild(card);
          });
        }
      }
    } catch (e) {
      console.warn("Failed to load real related articles:", e);
    }
  }
})();
