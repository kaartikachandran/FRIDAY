/**
 * FRIDAY Shared Demo News Data, Categories, Storage & Card Components (Stages 3-4)
 * Single source of truth for demo articles, category metadata, localStorage
 * saved-article persistence, and reusable editorial article cards.
 */

(function initFridayNewsModule(global) {
  const ONBOARDING_KEY = "friday_stage2_onboarding_preview";
  const SAVED_KEY = "friday_stage3_saved_demo_ids";
  const READ_HISTORY_KEY = "friday_stage7_reading_history";
  const USER_PROFILE_KEY = "friday_stage7_user_profile";

  const CATEGORIES = [
    {
      name: "Artificial Intelligence",
      slug: "artificial-intelligence",
      description:
        "Demo coverage exploring foundation models, reasoning systems, edge inference, and responsible AI architecture.",
    },
    {
      name: "Semiconductors and Chips",
      slug: "semiconductors-and-chips",
      description:
        "Demo coverage exploring GPUs, CPUs, advanced chiplet packaging, lithography, and memory architecture.",
    },
    {
      name: "Cybersecurity",
      slug: "cybersecurity",
      description:
        "Demo coverage exploring zero-trust identity, API protection, cryptography, and practical security engineering.",
    },
    {
      name: "Software and Development",
      slug: "software-and-development",
      description:
        "Demo coverage exploring programming languages, modular web architecture, developer tooling, and engineering workflows.",
    },
    {
      name: "Cloud Computing",
      slug: "cloud-computing",
      description:
        "Demo coverage exploring multi-region infrastructure, serverless scaling, distributed data, and cloud efficiency.",
    },
    {
      name: "Robotics and Automation",
      slug: "robotics-and-automation",
      description:
        "Demo coverage exploring embodied intelligence, sensor fusion, warehouse automation, and autonomous hardware.",
    },
    {
      name: "Startups and Technology Business",
      slug: "startups-and-technology-business",
      description:
        "Demo coverage exploring emerging technology startups, developer ecosystems, and enterprise platform shifts.",
    },
    {
      name: "Major Technology Announcements",
      slug: "major-technology-announcements",
      description:
        "Demo coverage exploring platform SDK milestones, hardware roadmaps, and ecosystem-wide product releases.",
    },
    {
      name: "Industry and Jobs",
      slug: "industry-and-jobs",
      description:
        "Demo coverage exploring evolving engineering roles, AI systems skills, and global technology workforce trends.",
    },
  ];

  const DEMO_ARTICLES = [
    {
      id: "demo-ai-01",
      category: "Artificial Intelligence",
      headline: "[Demo] Sample Guide: How Small Reasoning Models Speed Up Edge Inference",
      publisher: "Demo Source · AI Architecture Brief",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-ai.svg",
      imageAlt: "Demo illustration representing AI neural network nodes",
      summary:
        "Placeholder demo article illustrating how compact reasoning models reduce latency and memory overhead for responsive local and cloud assistant workflows.",
      highlights: [
        "Quantized 3B–8B parameter models can run responsive assistant tasks with far lower memory bandwidth than frontier cloud models.",
        "Task routing pairs fast local models for summarization with larger cloud reasoning models when deep synthesis is required.",
        "Lower inference latency improves interactive experiences like real-time reading explanations and voice queries.",
      ],
      whyItMatters:
        "As AI assistants move into everyday browsers and personal devices, speed and cost per query matter just as much as raw benchmark scores. Hybrid architectures help platforms like FRIDAY stay snappy while reserving heavier compute for complex questions.",
      simpleExplanation:
        "Think of it like having a quick reference handbook on your desk instead of walking to a giant library for every question. A small reasoning model handles everyday lookups in milliseconds, while bigger cloud models step in only when you need deep research.",
      sourceUrl: null,
      isTopStory: true,
    },
    {
      id: "demo-ai-02",
      category: "Artificial Intelligence",
      headline: "[Demo] Sample Primer: Grounded Retrieval (RAG) for Accurate Tech Summaries",
      publisher: "Demo Source · Applied ML Notes",
      date: "Demo · Nov 2026",
      readTime: "Demo · 4 min read",
      image: "../assets/demo-ai.svg",
      imageAlt: "Demo illustration representing retrieval augmented AI pipelines",
      summary:
        "Placeholder demo article explaining how vector embeddings and source retrieval anchor AI answers to verified articles rather than guesswork.",
      highlights: [
        "Retrieval-Augmented Generation fetches relevant article passages before asking a language model to draft an answer.",
        "Explicit source citations allow readers to verify claims against the original publisher link.",
        "Separating stored news knowledge from the language model keeps daily updates fresh without retraining.",
      ],
      whyItMatters:
        "Technology news changes daily. Retrieval-grounded assistants avoid stale answers and make it clear which facts come from recent reporting versus general background knowledge.",
      simpleExplanation:
        "Imagine taking an open-book exam where you look up the exact paragraph in your textbook before writing your answer. RAG lets an AI read the relevant news paragraphs first so it doesn't have to rely on memory alone.",
      sourceUrl: null,
      isTopStory: false,
    },
    {
      id: "demo-chips-01",
      category: "Semiconductors and Chips",
      headline: "[Demo] Sample Overview: Advanced Chiplet Packaging & High-Bandwidth Memory",
      publisher: "Demo Source · Silicon Digest",
      date: "Demo · Nov 2026",
      readTime: "Demo · 4 min read",
      image: "../assets/demo-chips.svg",
      imageAlt: "Demo illustration representing a semiconductor chip package",
      summary:
        "Placeholder demo article showing how 2.5D and 3D packaging connect compute dies closely with stacked memory for data-intensive workloads.",
      highlights: [
        "Breaking giant monolithic processors into modular chiplets improves manufacturing yields and flexibility.",
        "High-Bandwidth Memory (HBM) stacks sit millimeters away from compute dies on high-density interposers.",
        "Interconnect bandwidth often determines real-world AI throughput more than peak clock speed alone.",
      ],
      whyItMatters:
        "Modern AI and cloud workloads spend massive energy moving data between memory and processors. Packaging innovation is now one of the primary levers for faster, more power-efficient chips.",
      simpleExplanation:
        "Instead of baking one giant, fragile cake, chipmakers bake smaller specialized layers and wire them tightly together in one box. Putting the memory right next to the processor means data travels a tiny distance, saving both time and electricity.",
      sourceUrl: null,
      isTopStory: true,
    },
    {
      id: "demo-chips-02",
      category: "Semiconductors and Chips",
      headline: "[Demo] Sample Note: Why Memory Bandwidth Shapes Next-Gen Laptop NPUs",
      publisher: "Demo Source · Hardware Systems Review",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-chips.svg",
      imageAlt: "Demo illustration representing processor and NPU memory pathways",
      summary:
        "Placeholder demo article examining unified memory architectures and how neural processing units balance battery life with local AI features.",
      highlights: [
        "Unified memory pools let CPUs, GPUs, and NPUs share data without slow copying between separate chips.",
        "Dedicated neural accelerators keep background transcription and summarization cool and quiet on thin laptops.",
      ],
      whyItMatters:
        "Better local NPUs make personal assistants more responsive and private by keeping routine audio or text processing on the user's own hardware.",
      simpleExplanation:
        "An NPU is like a specialist lane on a highway built strictly for AI math. Sharing one unified memory pool means cars don't have to stop at toll booths to switch lanes.",
      sourceUrl: null,
      isTopStory: false,
    },
    {
      id: "demo-sec-01",
      category: "Cybersecurity",
      headline: "[Demo] Sample Brief: Practical Zero-Trust Identity Checks for Modern APIs",
      publisher: "Demo Source · Security Weekly",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-security.svg",
      imageAlt: "Demo illustration representing cybersecurity verification shield",
      summary:
        "Placeholder demo article demonstrating short-lived tokens, scoped service permissions, and continuous verification across backend endpoints.",
      highlights: [
        "Zero-trust architecture verifies every request explicitly rather than trusting traffic simply because it is inside a network.",
        "Short-lived signed tokens limit the blast radius if a credential is ever leaked.",
        "Strict least-privilege scopes ensure each service can read only the specific data it needs.",
      ],
      whyItMatters:
        "As applications combine web frontends, cloud APIs, and AI tools, strong identity boundaries protect personal preferences, reading history, and user accounts from unauthorized access.",
      simpleExplanation:
        "Think of zero-trust like a hotel keycard that only opens your specific room and expires at checkout, rather than a master key that stays valid forever across the entire building.",
      sourceUrl: null,
      isTopStory: true,
    },
    {
      id: "demo-dev-01",
      category: "Software and Development",
      headline: "[Demo] Sample Walkthrough: Designing Modular Web Frontends Without Bloat",
      publisher: "Demo Source · Engineering Journal",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-cloud.svg",
      imageAlt: "Demo illustration representing cloud and software tooling",
      summary:
        "Placeholder demo article highlighting clean separation of design tokens, semantic HTML, and lightweight vanilla JavaScript modules.",
      highlights: [
        "Centralized CSS custom properties keep color palettes and spacing consistent across every view.",
        "Shared data modules prevent duplicating business logic across dashboard, category, and saved-article pages.",
        "Semantic HTML landmarks improve keyboard navigation and screen-reader clarity out of the box.",
      ],
      whyItMatters:
        "Lean, well-structured frontends load quickly on every device and stay easy for teams—and learners—to maintain as new backend capabilities are added.",
      simpleExplanation:
        "Building with clean shared modules is like organizing a workshop with labeled drawers: when you need to fix or upgrade one tool, you know right where it lives without rebuilding the whole workbench.",
      sourceUrl: null,
      isTopStory: false,
    },
    {
      id: "demo-cloud-01",
      category: "Cloud Computing",
      headline: "[Demo] Sample Analysis: Balancing Latency and Cost Across Multi-Region Clouds",
      publisher: "Demo Source · Cloud Infrastructure",
      date: "Demo · Nov 2026",
      readTime: "Demo · 4 min read",
      image: "../assets/demo-cloud.svg",
      imageAlt: "Demo illustration representing distributed cloud infrastructure",
      summary:
        "Placeholder demo article exploring read replicas, edge caching, and serverless autoscaling trade-offs for global web platforms.",
      highlights: [
        "Serving cached content closer to users cuts round-trip latency noticeably on mobile networks.",
        "Keeping primary writes simple while replicating read data avoids unnecessary cross-region complexity.",
        "Predictable autoscaling guards against surprise cloud bills during sudden traffic spikes.",
      ],
      whyItMatters:
        "Global technology platforms need fast page loads everywhere without over-provisioning expensive server clusters.",
      simpleExplanation:
        "It's similar to keeping popular books at local neighborhood libraries instead of shipping every request from one central warehouse across the ocean.",
      sourceUrl: null,
      isTopStory: false,
    },
    {
      id: "demo-robotics-01",
      category: "Robotics and Automation",
      headline: "[Demo] Sample Preview: Multimodal Vision & Tactile Sensors in Warehouse Robotics",
      publisher: "Demo Source · Automation Lab",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-ai.svg",
      imageAlt: "Demo illustration representing robotics intelligence",
      summary:
        "Placeholder demo article describing how combining vision models with force feedback helps autonomous robots handle varied objects safely.",
      highlights: [
        "Cameras help robots identify object shapes, while fingertip pressure sensors prevent crushing delicate items.",
        "Simulation-to-real training reduces the time needed to adapt grippers to new packaging.",
      ],
      whyItMatters:
        "Reliable physical manipulation is one of the hardest steps in robotics; pairing sight with touch unlocks safer automation outside tightly scripted factory lines.",
      simpleExplanation:
        "Try picking up a paper cup with your eyes closed versus looking at it and feeling how firm it is. Robots need both 'eyes' and 'sense of touch' to handle everyday objects gently.",
      sourceUrl: null,
      isTopStory: false,
    },
    {
      id: "demo-startup-01",
      category: "Startups and Technology Business",
      headline: "[Demo] Sample Report: Developer Tooling & Vertical AI Startups Gain Momentum",
      publisher: "Demo Source · Tech Business Watch",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-chips.svg",
      imageAlt: "Demo illustration representing technology hardware and startups",
      summary:
        "Placeholder demo article examining why focused developer workflows and verifiable retrieval pipelines attract enterprise adoption.",
      highlights: [
        "Teams increasingly favor domain-specific assistants with transparent citations over generic chat wrappers.",
        "Clear unit economics and predictable inference costs have become top priorities for early-stage software startups.",
      ],
      whyItMatters:
        "Understanding business sustainability helps engineers and founders separate durable technology products from short-lived hype.",
      simpleExplanation:
        "Instead of building one giant tool that tries to do everything poorly, successful startups build a sharp tool that solves one real workflow reliably.",
      sourceUrl: null,
      isTopStory: false,
    },
    {
      id: "demo-announce-01",
      category: "Major Technology Announcements",
      headline: "[Demo] Sample Roundup: Quarterly Platform SDK & Developer Ecosystem Updates",
      publisher: "Demo Source · Platform Newsroom",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-cloud.svg",
      imageAlt: "Demo illustration representing software platform updates",
      summary:
        "Placeholder demo article summarizing how major cloud and chip ecosystems coordinate hardware support with open developer frameworks.",
      highlights: [
        "Standardized SDK interfaces make it easier for applications to support multiple model providers over time.",
        "Improved developer documentation and sandbox tooling lower the barrier for prototyping new AI workflows.",
      ],
      whyItMatters:
        "When platform vendors align SDK updates with new hardware capabilities, builders can ship cross-platform features with far less glue code.",
      simpleExplanation:
        "Think of an SDK update like standard electrical outlets—once everyone agrees on the plug shape, you can switch appliances without rewiring the wall.",
      sourceUrl: null,
      isTopStory: false,
    },
    {
      id: "demo-jobs-01",
      category: "Industry and Jobs",
      headline: "[Demo] Sample Snapshot: Growing Demand for AI Systems & Security Engineers",
      publisher: "Demo Source · Tech Careers Monitor",
      date: "Demo · Nov 2026",
      readTime: "Demo · 3 min read",
      image: "../assets/demo-security.svg",
      imageAlt: "Demo illustration representing technology industry roles",
      summary:
        "Placeholder demo article reviewing industry hiring trends across full-stack AI engineering, data retrieval, and cloud security.",
      highlights: [
        "Employers value engineers who combine solid backend fundamentals—APIs, databases, security—with practical AI integration.",
        "Clear communication and systems thinking remain essential as AI tools accelerate routine coding.",
      ],
      whyItMatters:
        "Knowing which foundational skills stay valuable helps students and developers invest their learning time wisely.",
      simpleExplanation:
        "Even with smarter power tools on a construction site, builders who understand blueprints, safety, and structure are the ones leading the projects.",
      sourceUrl: null,
      isTopStory: false,
    },
  ];

  function loadOnboardingPreferences() {
    try {
      const raw = global.localStorage.getItem(ONBOARDING_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.interests) ? parsed : null;
    } catch {
      return null;
    }
  }

  function loadSavedIds() {
    try {
      const raw = global.localStorage.getItem(SAVED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function persistSavedIds(savedSet) {
    try {
      global.localStorage.setItem(SAVED_KEY, JSON.stringify([...savedSet]));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function isArticleSaved(id) {
    return loadSavedIds().has(id);
  }

  function toggleSavedArticle(id, fullArticle = null) {
    const saved = loadSavedIds();
    const store = loadSavedArticlesStore();
    let nowSaved;
    if (saved.has(id)) {
      saved.delete(id);
      delete store[id];
      nowSaved = false;
    } else {
      saved.add(id);
      if (fullArticle) {
        store[id] = fullArticle;
      }
      nowSaved = true;
    }
    persistSavedIds(saved);
    persistSavedArticlesStore(store);
    updateHeaderSavedCount(saved.size);

    // Sync to backend SQLite if user is authenticated (Stage 9)
    if (global.FRIDAY_API && typeof global.FRIDAY_API.saveArticle === "function" && global.FRIDAY_API.isAuthenticated()) {
      const art = fullArticle || store[id] || getArticleById(id);
      if (art && nowSaved) {
        global.FRIDAY_API.saveArticle(art);
      }
    }

    return { nowSaved, count: saved.size };
  }

  function clearAllSaved() {
    persistSavedIds(new Set());
    updateHeaderSavedCount(0);
  }

  const SAVED_ITEMS_KEY = "friday_stage10_saved_articles_store";

  function loadSavedArticlesStore() {
    try {
      const raw = global.localStorage.getItem(SAVED_ITEMS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function persistSavedArticlesStore(store) {
    try {
      global.localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(store));
    } catch {
      // ignore
    }
  }

  function getSavedArticles() {
    const saved = loadSavedIds();
    const store = loadSavedArticlesStore();
    const list = [];
    saved.forEach((id) => {
      if (store[id]) {
        list.push(store[id]);
      } else {
        const demo = DEMO_ARTICLES.find((a) => a.id === id);
        if (demo) list.push(demo);
      }
    });
    return list;
  }

  // --- STAGE 7: READING ACTIVITY TRACKING ---
  function loadReadHistory() {
    try {
      const raw = global.localStorage.getItem(READ_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function recordArticleRead(articleId) {
    if (!articleId) return;
    const history = loadReadHistory();
    const existingIdx = history.findIndex((item) => item.articleId === articleId);
    const now = new Date();
    const record = {
      articleId,
      timestamp: now.toISOString(),
      formattedDate: now.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      formattedTime: now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    if (existingIdx !== -1) {
      history.splice(existingIdx, 1);
    }
    history.unshift(record);

    // Keep up to 50 recent reads
    if (history.length > 50) history.pop();

    try {
      global.localStorage.setItem(READ_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function getRecentReadArticles(limit = 10) {
    const history = loadReadHistory();
    const results = [];
    for (const record of history) {
      const article = getArticleById(record.articleId);
      if (article) {
        results.push({
          ...article,
          readTimestamp: record.timestamp,
          readDateFormatted: record.formattedDate,
          readTimeFormatted: record.formattedTime,
        });
      }
      if (results.length >= limit) break;
    }
    return results;
  }

  function getTotalArticlesReadCount() {
    return loadReadHistory().length;
  }

  function updateHeaderSavedCount(explicitCount) {
    const count = typeof explicitCount === "number" ? explicitCount : loadSavedIds().size;
    document.querySelectorAll("[data-saved-count]").forEach((el) => {
      el.textContent = String(count);
    });
  }

  function getArticleById(id) {
    return DEMO_ARTICLES.find((article) => article.id === id) || null;
  }

  function getCategoryByName(name) {
    return CATEGORIES.find((cat) => cat.name === name) || null;
  }

  function getCategoryBySlug(slug) {
    return CATEGORIES.find((cat) => cat.slug === slug) || null;
  }

  function getCategoryUrl(categoryName) {
    const cat = getCategoryByName(categoryName);
    return cat ? `category.html?cat=${encodeURIComponent(cat.slug)}` : "category.html";
  }

  function getArticleUrl(articleId) {
    return `article.html?id=${encodeURIComponent(articleId)}`;
  }

  /**
   * Shared editorial news card builder used across Dashboard, Category, and Saved pages.
   */
  function createNewsCardElement(article, options = {}) {
    const {
      isFeatured = false,
      saveLabelActive = "Saved",
      saveLabelInactive = "Save",
      onSaveToggle = null,
    } = options;

    const card = document.createElement("article");
    card.className = isFeatured ? "news-card news-card-featured" : "news-card";

    const media = document.createElement("a");
    media.className = "news-card-media";
    media.href = getArticleUrl(article.id);
    media.setAttribute("aria-label", `Read ${article.headline}`);

    const img = document.createElement("img");
    img.src = article.image || "../assets/tech-placeholder.svg";
    img.alt = article.imageAlt || article.headline;
    img.loading = "lazy";
    img.onerror = () => {
      img.src = "../assets/tech-placeholder.svg";
    };

    const isLive = Boolean(article.isLive);
    if (isLive) {
      const sourceTag = document.createElement("span");
      sourceTag.className = "news-card-demo-tag is-live-source";
      sourceTag.textContent = article.sourceIdentifier || article.publisher || "Verified Feed";
      sourceTag.style.background = "rgba(36, 121, 232, 0.15)";
      sourceTag.style.color = "#2479E8";
      sourceTag.style.borderColor = "rgba(36, 121, 232, 0.35)";
      media.append(img, sourceTag);
    } else {
      media.append(img);
    }

    if (isFeatured) {
      const featuredTag = document.createElement("span");
      featuredTag.className = "news-card-featured-tag";
      featuredTag.textContent = "Featured";
      media.appendChild(featuredTag);
    }

    const body = document.createElement("div");
    body.className = "news-card-body";

    const metaTop = document.createElement("div");
    metaTop.className = "news-card-meta-top";

    const catLink = document.createElement("a");
    catLink.className = "news-category-badge";
    catLink.href = getCategoryUrl(article.category);
    catLink.textContent = article.category;

    const dateSpan = document.createElement("span");
    dateSpan.className = "news-date";
    dateSpan.textContent = article.date;

    metaTop.append(catBadgeWrapper(catLink), dateSpan);

    const title = document.createElement("h3");
    title.className = "news-card-title";
    const titleLink = document.createElement("a");
    titleLink.href = getArticleUrl(article.id);
    titleLink.textContent = article.headline;
    title.appendChild(titleLink);

    const summary = document.createElement("p");
    summary.className = "news-card-summary";
    summary.textContent = article.summary;

    const publisher = document.createElement("div");
    publisher.className = "news-card-publisher";
    publisher.textContent = article.publisher;

    const actions = document.createElement("div");
    actions.className = "news-card-actions";

    const readLink = document.createElement("a");
    readLink.href = getArticleUrl(article.id);
    readLink.className = "btn btn-primary btn-read";
    readLink.textContent = "Read article";

    const savedNow = isArticleSaved(article.id);
    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = `btn btn-secondary btn-save${savedNow ? " is-saved" : ""}`;
    saveBtn.textContent = savedNow ? saveLabelActive : saveLabelInactive;
    saveBtn.setAttribute("aria-pressed", String(savedNow));

    saveBtn.addEventListener("click", () => {
      const result = toggleSavedArticle(article.id, article);
      saveBtn.classList.toggle("is-saved", result.nowSaved);
      saveBtn.textContent = result.nowSaved ? saveLabelActive : saveLabelInactive;
      saveBtn.setAttribute("aria-pressed", String(result.nowSaved));
      if (typeof onSaveToggle === "function") {
        onSaveToggle(article, result);
      }
    });

    actions.append(readLink, saveBtn);
    body.append(metaTop, title, summary, publisher, actions);
    card.append(media, body);
    return card;
  }

  function catBadgeWrapper(catLink) {
    return catLink;
  }

  global.FRIDAY_NEWS = {
    ONBOARDING_KEY,
    SAVED_KEY,
    CATEGORIES,
    DEMO_ARTICLES,
    loadOnboardingPreferences,
    loadSavedIds,
    isArticleSaved,
    toggleSavedArticle,
    clearAllSaved,
    getSavedArticles,
    updateHeaderSavedCount,
    loadReadHistory,
    recordArticleRead,
    getRecentReadArticles,
    getTotalArticlesReadCount,
    getArticleById,
    getCategoryByName,
    getCategoryBySlug,
    getCategoryUrl,
    getArticleUrl,
    createNewsCardElement,
  };
})(window);
