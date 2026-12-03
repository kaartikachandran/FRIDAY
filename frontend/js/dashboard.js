/**
 * FRIDAY Editorial News Platform & Global Technology Bulletins (Stage 10/11)
 *
 * Provides:
 * - High-density editorial news bulletin homepage (25 articles per page).
 * - Real external news collection integration.
 * - Genuine Top Breaking News lead story.
 * - Dynamic company discovery (NVIDIA, Google, OpenAI, Intel, Apple, AMD, TSMC, etc.).
 * - View switching: Top Stories (transparent ranking) vs Latest News (chronological).
 * - Load More pagination with deduplication and state indicators.
 * - Relevant thumbnails with lazy loading and graceful SVG fallbacks.
 * - Clickable bulletins navigating to full article detail page (article.html?id=...).
 * - Quick "Discuss with FRIDAY" AI chatbot integration.
 */

(function initEditorialDashboard(global) {
  function getApiBase() {
    if (global.fridayApi && typeof global.fridayApi.getBaseUrl === "function") {
      return global.fridayApi.getBaseUrl();
    }
    if (global.FRIDAY_CONFIG && global.FRIDAY_CONFIG.API_URL) {
      return global.FRIDAY_CONFIG.API_URL;
    }
    if (global.location && (global.location.protocol === "http:" || global.location.protocol === "https:")) {
      return global.location.origin;
    }
    return "http://127.0.0.1:8000";
  }

  const api = global.FRIDAY_API;
  const legacyNews = global.FRIDAY_NEWS;

  // State Management
  let loadedArticles = [];
  let currentPage = 1;
  const PAGE_LIMIT = 25; // High density initial load (20-30 articles)
  let totalCount = 0;
  let hasMore = false;
  let isLoading = false;

  let activeView = "top"; // 'top' | 'latest'
  let activeCategory = "All";
  let activeCompany = "All";
  let searchQuery = "";

  // DOM Elements
  const bulletinsContainer = document.getElementById("news-bulletins-list");
  const emptyStateEl = document.getElementById("empty-feed-state");
  const feedCountEl = document.getElementById("feed-count");
  const feedHeadingEl = document.getElementById("feed-heading");
  const categoryPillsEl = document.getElementById("category-pills");
  const companyPillsEl = document.getElementById("company-pills");
  const loadMoreSection = document.getElementById("load-more-section");
  const loadMoreBtn = document.getElementById("btn-load-more");
  const loadMoreStatus = document.getElementById("load-more-status");

  // Breaking News Elements
  const breakingBand = document.getElementById("breaking-news-band");
  const breakingHeadline = document.getElementById("breaking-headline-link");
  const breakingPublisher = document.getElementById("breaking-publisher");
  const breakingTime = document.getElementById("breaking-time");
  const breakingCategory = document.getElementById("breaking-category");
  const breakingThumb = document.getElementById("breaking-thumb");

  // Search Elements
  const searchFormEl = document.getElementById("dashboard-search-form");
  const searchInputEl = document.getElementById("dashboard-search");
  const searchClearBtn = document.getElementById("search-clear-btn");

  // View Switcher Buttons
  const viewTopBtn = document.getElementById("view-top-btn");
  const viewLatestBtn = document.getElementById("view-latest-btn");

  // Category Color Map for Clean Editorial Fallbacks
  const CATEGORY_COLORS = {
    "Artificial Intelligence": { bg: "#EFF6FF", text: "#2479E8", icon: "AI" },
    "Semiconductors and Hardware": { bg: "#ECFDF5", text: "#059669", icon: "CHIP" },
    "Semiconductors and Chips": { bg: "#ECFDF5", text: "#059669", icon: "CHIP" },
    "Cybersecurity": { bg: "#FEF2F2", text: "#DC2626", icon: "SEC" },
    "Cloud Computing": { bg: "#F0FDFA", text: "#0D9488", icon: "CLOUD" },
    "Software and Developer Technology": { bg: "#F5F3FF", text: "#7C3AED", icon: "DEV" },
    "Robotics and Automation": { bg: "#FFFBEB", text: "#D97706", icon: "ROBOT" },
    "Startups and Technology Business": { bg: "#FDF2F8", text: "#DB2777", icon: "STARTUP" },
    "Technology Careers and Jobs": { bg: "#F8FAFC", text: "#475569", icon: "JOBS" },
    "Emerging Technologies": { bg: "#EEF2FF", text: "#4F46E5", icon: "FRONTIER" },
  };

  function formatRelativeTime(dateString) {
    if (!dateString) return "Recently";
    try {
      const d = new Date(dateString);
      const now = new Date();
      const diffMs = now - d;
      if (diffMs < 0) return "Just now";
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHour / 24);

      if (diffMin < 1) return "Just now";
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHour < 24) return `${diffHour}h ago`;
      if (diffDay < 7) return `${diffDay}d ago`;
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return "Recently";
    }
  }

  function getTopicVisual(article) {
    const text = `${article.headline || ""} ${article.category || ""} ${article.source_name || ""} ${article.description || ""}`.toLowerCase();

    // 1. Google / Gemini / DeepMind
    if (text.includes("google") || text.includes("gemini") || text.includes("deepmind") || text.includes("gemma") || text.includes("waymo")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #1A1F2C 0%, #0F172A 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="g-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#4285F4" />
                <stop offset="35%" stop-color="#9B72CB" />
                <stop offset="70%" stop-color="#D96570" />
                <stop offset="100%" stop-color="#1FA463" />
              </linearGradient>
            </defs>
            <rect width="140" height="96" fill="#0B132B" opacity="0.3"/>
            <path d="M70 18 C70 32, 78 40, 92 40 C78 40, 70 48, 70 62 C70 48, 62 40, 48 40 C62 40, 70 32, 70 18 Z" fill="url(#g-grad)"/>
            <circle cx="95" cy="22" r="3" fill="#FBBC05"/>
            <circle cx="45" cy="58" r="2" fill="#4285F4"/>
            <rect x="20" y="72" width="100" height="15" rx="3" fill="#1E293B" opacity="0.9"/>
            <text x="70" y="83" fill="#E2E8F0" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">GOOGLE AI</text>
          </svg>
        </div>
      `;
    }

    // 2. NVIDIA / Blackwell / Rubin / Hopper / GPU Architecture / GeForce
    if (text.includes("nvidia") || text.includes("blackwell") || text.includes("rubin") || text.includes("hopper") || text.includes("geforce") || text.includes("cuda") || text.includes("gpu")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #0A1409 0%, #030803 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="42" y="16" width="56" height="48" rx="4" fill="#0D1F0D" stroke="#76B900" stroke-width="1.5"/>
            <rect x="48" y="22" width="20" height="16" rx="2" fill="#76B900" opacity="0.85"/>
            <rect x="72" y="22" width="20" height="16" rx="2" fill="#76B900" opacity="0.85"/>
            <rect x="48" y="42" width="20" height="16" rx="2" fill="#76B900" opacity="0.85"/>
            <rect x="72" y="42" width="20" height="16" rx="2" fill="#76B900" opacity="0.85"/>
            <line x1="28" y1="30" x2="42" y2="30" stroke="#76B900" stroke-width="1.2" opacity="0.6"/>
            <line x1="28" y1="50" x2="42" y2="50" stroke="#76B900" stroke-width="1.2" opacity="0.6"/>
            <line x1="98" y1="30" x2="112" y2="30" stroke="#76B900" stroke-width="1.2" opacity="0.6"/>
            <line x1="98" y1="50" x2="112" y2="50" stroke="#76B900" stroke-width="1.2" opacity="0.6"/>
            <rect x="18" y="72" width="104" height="15" rx="3" fill="#142912" opacity="0.9"/>
            <text x="70" y="83" fill="#A3E635" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">NVIDIA SILICON</text>
          </svg>
        </div>
      `;
    }

    // 3. OpenAI / ChatGPT / GPT-4 / o1 / o3 / Sora
    if (text.includes("openai") || text.includes("chatgpt") || text.includes("gpt-4") || text.includes("gpt-5") || text.includes(" sora") || text.includes("altman") || (text.includes("o1") && text.includes("model"))) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #06231C 0%, #03110E 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="70" cy="38" r="22" stroke="#10A37F" stroke-width="1.5" stroke-dasharray="3 3"/>
            <circle cx="70" cy="38" r="14" fill="#10A37F" opacity="0.25" stroke="#10A37F" stroke-width="1.5"/>
            <circle cx="70" cy="38" r="6" fill="#10A37F"/>
            <line x1="70" y1="16" x2="70" y2="60" stroke="#10A37F" stroke-width="1.2"/>
            <line x1="48" y1="38" x2="92" y2="38" stroke="#10A37F" stroke-width="1.2"/>
            <line x1="54" y1="22" x2="86" y2="54" stroke="#10A37F" stroke-width="1.2"/>
            <line x1="54" y1="54" x2="86" y2="22" stroke="#10A37F" stroke-width="1.2"/>
            <rect x="20" y="72" width="100" height="15" rx="3" fill="#0C342A" opacity="0.9"/>
            <text x="70" y="83" fill="#6EE7B7" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">OPENAI REASONING</text>
          </svg>
        </div>
      `;
    }

    // 4. AMD / Ryzen / Radeon / EPYC / MI300
    if (text.includes("amd") || text.includes("ryzen") || text.includes("radeon") || text.includes("epyc") || text.includes("mi300")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #240E10 0%, #120506 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="42" y="16" width="56" height="48" rx="4" fill="#1C0A0C" stroke="#ED1C24" stroke-width="1.5"/>
            <polygon points="50,24 64,24 50,38" fill="#ED1C24"/>
            <polygon points="76,24 90,24 90,38" fill="#ED1C24"/>
            <polygon points="50,56 50,42 64,56" fill="#ED1C24"/>
            <polygon points="90,56 76,56 90,42" fill="#ED1C24"/>
            <circle cx="70" cy="40" r="5" fill="#ED1C24" opacity="0.8"/>
            <rect x="22" y="72" width="96" height="15" rx="3" fill="#2E1013" opacity="0.9"/>
            <text x="70" y="83" fill="#FCA5A5" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">AMD RYZEN & EPYC</text>
          </svg>
        </div>
      `;
    }

    // 5. Intel / Xeon / Core Ultra / Lunar Lake / Foundry
    if (text.includes("intel") || text.includes("xeon") || text.includes("core ultra") || text.includes("lunar lake") || text.includes("arrow lake")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #0A1C30 0%, #040D17 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="70" cy="38" r="24" stroke="#0068B5" stroke-width="1.5" fill="#092542"/>
            <line x1="50" y1="38" x2="90" y2="38" stroke="#00A3E0" stroke-width="1"/>
            <line x1="70" y1="18" x2="70" y2="58" stroke="#00A3E0" stroke-width="1"/>
            <rect x="58" y="26" width="24" height="24" fill="#0068B5" opacity="0.4" stroke="#00A3E0" stroke-width="1"/>
            <rect x="24" y="72" width="92" height="15" rx="3" fill="#0B2E54" opacity="0.9"/>
            <text x="70" y="83" fill="#7DD3FC" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">INTEL SILICON</text>
          </svg>
        </div>
      `;
    }

    // 6. Apple / M3 / M4 / Mac / iPhone
    if (text.includes("apple") || text.includes("macbook") || text.includes("iphone") || text.includes(" m4") || text.includes(" m3") || text.includes("vision pro")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #1E293B 0%, #0F172A 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="44" y="16" width="52" height="48" rx="8" fill="#334155" stroke="#94A3B8" stroke-width="1.5"/>
            <text x="70" y="44" fill="#F8FAFC" font-size="14" font-weight="800" text-anchor="middle" font-family="system-ui">M</text>
            <line x1="34" y1="32" x2="44" y2="32" stroke="#94A3B8" stroke-width="1.5"/>
            <line x1="34" y1="48" x2="44" y2="48" stroke="#94A3B8" stroke-width="1.5"/>
            <line x1="96" y1="32" x2="106" y2="32" stroke="#94A3B8" stroke-width="1.5"/>
            <line x1="96" y1="48" x2="106" y2="48" stroke="#94A3B8" stroke-width="1.5"/>
            <rect x="22" y="72" width="96" height="15" rx="3" fill="#1E293B" opacity="0.9"/>
            <text x="70" y="83" fill="#E2E8F0" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">APPLE SILICON</text>
          </svg>
        </div>
      `;
    }

    // 7. Cybersecurity / Defense / Ransomware / Zero-Day / Malware
    if (text.includes("security") || text.includes("breach") || text.includes("ransomware") || text.includes("malware") || text.includes("vulnerability") || text.includes("hacker") || text.includes("cve") || text.includes("cyber")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #2A0E0E 0%, #150606 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M70 16 L92 24 V40 C92 56 70 66 70 66 C70 66 48 56 48 40 V24 Z" fill="#450A0A" stroke="#EF4444" stroke-width="1.8"/>
            <circle cx="70" cy="38" r="4" fill="#EF4444"/>
            <rect x="68" y="42" width="4" height="6" fill="#EF4444"/>
            <rect x="20" y="72" width="100" height="15" rx="3" fill="#380A0A" opacity="0.9"/>
            <text x="70" y="83" fill="#FCA5A5" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">CYBER DEFENSE</text>
          </svg>
        </div>
      `;
    }

    // 8. Robotics / Humanoid / Automation
    if (text.includes("robot") || text.includes("humanoid") || text.includes("automation") || text.includes("actuator") || text.includes("drone") || text.includes("embodied")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #261607 0%, #130B03 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="46" y="20" width="48" height="40" rx="8" fill="#38210B" stroke="#F59E0B" stroke-width="1.8"/>
            <rect x="52" y="32" width="36" height="10" rx="3" fill="#F59E0B" opacity="0.9"/>
            <line x1="56" y1="14" x2="56" y2="20" stroke="#F59E0B" stroke-width="2"/>
            <circle cx="56" cy="12" r="2.5" fill="#F59E0B"/>
            <line x1="84" y1="14" x2="84" y2="20" stroke="#F59E0B" stroke-width="2"/>
            <circle cx="84" cy="12" r="2.5" fill="#F59E0B"/>
            <rect x="20" y="72" width="100" height="15" rx="3" fill="#2E1B09" opacity="0.9"/>
            <text x="70" y="83" fill="#FDE68A" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">ROBOTICS & AI</text>
          </svg>
        </div>
      `;
    }

    // 9. Cloud Computing / Systems / AWS / Azure / Datacenter
    if (text.includes("cloud") || text.includes("aws") || text.includes("azure") || text.includes("datacenter") || text.includes("server") || text.includes("kubernetes")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #071E26 0%, #030F14 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M52 46 C46 46 42 42 42 36 C42 31 46 27 51 27 C53 21 60 17 68 17 C76 17 83 22 85 29 C91 29 96 34 96 40 C96 46 91 51 85 51 L52 51 Z" fill="#0C3B4B" stroke="#06B6D4" stroke-width="1.8"/>
            <rect x="48" y="55" width="44" height="8" rx="2" fill="#0C3B4B" stroke="#06B6D4" stroke-width="1"/>
            <circle cx="86" cy="59" r="1.5" fill="#22C55E"/>
            <rect x="18" y="72" width="104" height="15" rx="3" fill="#0A2C38" opacity="0.9"/>
            <text x="70" y="83" fill="#A5F3FC" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">CLOUD SYSTEMS</text>
          </svg>
        </div>
      `;
    }

    // 10. Software / Developer / Open Source / Code
    if (text.includes("software") || text.includes("developer") || text.includes("open source") || text.includes("linux") || text.includes("rust") || text.includes("python") || text.includes("code") || text.includes("github")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #1C0F2E 0%, #0E0717 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="38" y="18" width="64" height="44" rx="4" fill="#2C1647" stroke="#A855F7" stroke-width="1.5"/>
            <path d="M54 34 L46 40 L54 46" stroke="#A855F7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M86 34 L94 40 L86 46" stroke="#A855F7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <line x1="72" y1="32" x2="68" y2="48" stroke="#C084FC" stroke-width="2" stroke-linecap="round"/>
            <rect x="18" y="72" width="104" height="15" rx="3" fill="#291345" opacity="0.9"/>
            <text x="70" y="83" fill="#E9D5FF" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">DEV & PLATFORM</text>
          </svg>
        </div>
      `;
    }

    // 11. Startups & Business / Venture / Funding
    if (text.includes("startup") || text.includes("venture") || text.includes("funding") || text.includes("acquisition") || text.includes("billion") || text.includes("ipo") || text.includes("business")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #2B0E1E 0%, #15060E 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <polyline points="44,52 58,42 72,46 96,24" fill="none" stroke="#EC4899" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <polygon points="96,24 86,24 96,34" fill="#EC4899"/>
            <circle cx="44" cy="52" r="3" fill="#EC4899"/>
            <circle cx="58" cy="42" r="3" fill="#EC4899"/>
            <circle cx="72" cy="46" r="3" fill="#EC4899"/>
            <circle cx="96" cy="24" r="3" fill="#EC4899"/>
            <rect x="20" y="72" width="100" height="15" rx="3" fill="#3D1229" opacity="0.9"/>
            <text x="70" y="83" fill="#FBCFE8" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">TECH VENTURE</text>
          </svg>
        </div>
      `;
    }

    // 12. Emerging Technologies / Quantum
    if (text.includes("quantum") || text.includes("qubit") || text.includes("fusion") || text.includes("superconductor") || text.includes("space") || text.includes("emerging")) {
      return `
        <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #131238 0%, #09091D 100%);">
          <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="70" cy="38" rx="26" ry="10" stroke="#6366F1" stroke-width="1.5" transform="rotate(30 70 38)"/>
            <ellipse cx="70" cy="38" rx="26" ry="10" stroke="#818CF8" stroke-width="1.5" transform="rotate(-30 70 38)"/>
            <circle cx="70" cy="38" r="5" fill="#A5B4FC"/>
            <rect x="20" y="72" width="100" height="15" rx="3" fill="#1E1E4F" opacity="0.9"/>
            <text x="70" y="83" fill="#C7D2FE" font-size="8.5" font-weight="700" text-anchor="middle" letter-spacing="1">QUANTUM TECH</text>
          </svg>
        </div>
      `;
    }

    // Default: General Technology Intel with category label
    const catLabel = (article.category || "TECHNOLOGY").toUpperCase().slice(0, 16);
    return `
      <div class="bulletin-fallback-svg" style="background: linear-gradient(135deg, #0F172A 0%, #020617 100%);">
        <svg width="100%" height="100%" viewBox="0 0 140 96" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="42" y="16" width="56" height="46" rx="4" fill="#1E293B" stroke="#38BDF8" stroke-width="1.5"/>
          <line x1="50" y1="28" x2="90" y2="28" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="2 2"/>
          <line x1="50" y1="38" x2="82" y2="38" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="2 2"/>
          <line x1="50" y1="48" x2="74" y2="48" stroke="#38BDF8" stroke-width="1.5"/>
          <rect x="16" y="72" width="108" height="15" rx="3" fill="#1E293B" opacity="0.9"/>
          <text x="70" y="83" fill="#BAE6FD" font-size="8" font-weight="700" text-anchor="middle" letter-spacing="1">${catLabel}</text>
        </svg>
      </div>
    `;
  }

  // --- FETCH BULLETINS FROM BACKEND DATABASE ---
  async function fetchBulletins(isAppend = false) {
    if (isLoading) return;
    isLoading = true;

    if (!isAppend) {
      currentPage = 1;
      bulletinsContainer.innerHTML = `
        <div style="padding: 2.5rem; text-align: center; color: #64748B;">
          <div style="font-size: 0.95rem; font-weight: 600; margin-bottom: 0.35rem;">Loading technology bulletins...</div>
          <div style="font-size: 0.82rem;">Connecting to real SQLite news database</div>
        </div>
      `;
    } else {
      if (loadMoreBtn) {
        loadMoreBtn.classList.add("is-loading");
        loadMoreBtn.innerHTML = `<span>Loading next bulletins...</span>`;
      }
    }

    try {
      const params = {
        page: currentPage,
        limit: PAGE_LIMIT,
        view: activeView,
      };

      if (activeCategory && activeCategory !== "All") {
        params.category = activeCategory;
      }
      if (activeCompany && activeCompany !== "All") {
        params.company = activeCompany;
      }
      if (searchQuery && searchQuery.trim()) {
        params.q = searchQuery.trim();
      }

      let res = null;
      if (api && typeof api.getNewsFeed === "function") {
        res = await api.getNewsFeed(params);
      } else {
        const queryParams = new URLSearchParams(params).toString();
        const r = await fetch(`${getApiBase()}/api/news?${queryParams}`);
        if (r.ok) {
          res = { ok: true, data: await r.json() };
        }
      }

      if (res && res.ok && res.data) {
        const data = res.data;
        totalCount = data.total || 0;
        hasMore = Boolean(data.has_more);
        const incoming = Array.isArray(data.articles) ? data.articles : [];

        if (isAppend) {
          // Deduplicate incoming articles against existing IDs
          const existingIds = new Set(loadedArticles.map((a) => a.id));
          const newItems = incoming.filter((a) => !existingIds.has(a.id));
          loadedArticles = loadedArticles.concat(newItems);
        } else {
          loadedArticles = incoming;
        }

        renderBulletins();
      } else {
        if (!isAppend) {
          loadedArticles = [];
          renderBulletins();
        }
      }
    } catch (err) {
      console.warn("Failed to retrieve real news bulletins:", err);
      if (!isAppend) {
        loadedArticles = [];
        renderBulletins();
      }
    } finally {
      isLoading = false;
      if (loadMoreBtn) {
        loadMoreBtn.classList.remove("is-loading");
        loadMoreBtn.innerHTML = `
          <span>Load More Technology Bulletins</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        `;
      }
    }
  }

  function formatOverviewToHtml(text) {
    if (!text) return "<p class='overview-para'>Detailed technology overview is being generated...</p>";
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

  // --- RENDER HIGH-DENSITY EDITORIAL BULLETINS ---
  function renderBulletins() {
    bulletinsContainer.innerHTML = "";

    // Update Header Counts and Titles
    if (feedHeadingEl) {
      let title = activeView === "top" ? "Top Technology Headlines" : "Latest Technology Updates";
      if (activeCategory !== "All") {
        title = `${activeCategory} Bulletins`;
      } else if (activeCompany !== "All") {
        title = `${activeCompany} Technology Developments`;
      } else if (searchQuery) {
        title = `Search: "${searchQuery}"`;
      }
      feedHeadingEl.textContent = title;
    }

    if (feedCountEl) {
      feedCountEl.textContent = `Showing ${loadedArticles.length} of ${totalCount} articles`;
    }

    // Handle Empty State
    if (!loadedArticles.length) {
      if (emptyStateEl) emptyStateEl.classList.add("is-visible");
      if (loadMoreSection) loadMoreSection.style.display = "none";
      return;
    }

    if (emptyStateEl) emptyStateEl.classList.remove("is-visible");

    // Render Each Bulletin Item as a Clean Editorial Row
    loadedArticles.forEach((article) => {
      const row = document.createElement("div");
      row.className = "news-bulletin-item";
      row.id = `bulletin-${article.id}`;

      // 1. Thumbnail Image or Graceful Category Fallback
      const mediaWrap = document.createElement("div");
      mediaWrap.className = "bulletin-media";

      if (article.image_url) {
        const img = document.createElement("img");
        img.src = article.image_url;
        img.alt = article.headline;
        img.loading = "lazy";
        img.onerror = () => {
          // Graceful fallback to topic visual if source image 404s
          mediaWrap.innerHTML = getTopicVisual(article);
        };
        mediaWrap.appendChild(img);
      } else {
        mediaWrap.innerHTML = getTopicVisual(article);
      }

      // 2. Bulletin Content Body
      const body = document.createElement("div");
      body.className = "bulletin-body";

      // Meta Row
      const metaRow = document.createElement("div");
      metaRow.className = "bulletin-meta-row";

      const catTag = document.createElement("span");
      catTag.className = "bulletin-category-tag";
      catTag.textContent = article.category;

      const dot1 = document.createElement("span");
      dot1.className = "bulletin-dot-sep";
      dot1.textContent = "•";

      const pubTag = document.createElement("span");
      pubTag.className = "bulletin-publisher";
      pubTag.textContent = article.source_name;

      const dot2 = document.createElement("span");
      dot2.className = "bulletin-dot-sep";
      dot2.textContent = "•";

      const timeTag = document.createElement("span");
      timeTag.className = "bulletin-time";
      timeTag.textContent = formatRelativeTime(article.published_at);

      metaRow.append(catTag, dot1, pubTag, dot2, timeTag);

      if (article.author) {
        const authorTag = document.createElement("span");
        authorTag.style.color = "#94A3B8";
        authorTag.textContent = `· By ${article.author}`;
        metaRow.appendChild(authorTag);
      }

      // Headline Link
      const titleLink = document.createElement("a");
      titleLink.className = "bulletin-title";
      titleLink.href = `article.html?id=${article.id}`;
      titleLink.textContent = article.headline;

      // Summary Intro
      const summaryP = document.createElement("p");
      summaryP.className = "bulletin-intro";
      summaryP.textContent = article.description || article.headline;

      // Footer Actions
      const footerActions = document.createElement("div");
      footerActions.className = "bulletin-footer-actions";

      // 1. Expandable Overview Toggle Button (150-250 words)
      const overviewToggleBtn = document.createElement("button");
      overviewToggleBtn.type = "button";
      overviewToggleBtn.className = "bulletin-overview-toggle";
      overviewToggleBtn.innerHTML = `<span>Read Overview (150–250w)</span> <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

      // 2. Full Article Report Link
      const readLink = document.createElement("a");
      readLink.className = "bulletin-read-btn";
      readLink.href = `article.html?id=${article.id}`;
      readLink.innerHTML = `<span>Full Report</span> &rarr;`;

      const askBtn = document.createElement("button");
      askBtn.type = "button";
      askBtn.className = "bulletin-action-btn";
      askBtn.textContent = "Discuss with FRIDAY";
      askBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (global.FRIDAY_CHATBOT && typeof global.FRIDAY_CHATBOT.open === "function") {
          global.FRIDAY_CHATBOT.open({
            id: article.id,
            headline: article.headline,
            category: article.category,
            summary: article.detailed_overview || article.description,
            whyItMatters: `Analysis of ${article.headline} from ${article.source_name}.`,
            highlights: [article.headline],
            simpleExplanation: article.description,
          });
        }
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "bulletin-action-btn";
      const isAlreadySaved = legacyNews && typeof legacyNews.isArticleSaved === "function" && legacyNews.isArticleSaved(String(article.id));
      saveBtn.textContent = isAlreadySaved ? "Saved" : "Save";
      if (isAlreadySaved) saveBtn.style.color = "#16A34A";

      saveBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (legacyNews && typeof legacyNews.toggleSavedArticle === "function") {
          const mappedArticle = {
            id: String(article.id),
            category: article.category || "Technology",
            headline: article.headline,
            publisher: article.source_name || "Verified Source",
            date: formatRelativeTime(article.published_at),
            image: article.image_url || "../assets/tech-placeholder.svg",
            imageAlt: article.headline,
            summary: article.description || article.headline,
            sourceUrl: article.article_url,
            isLive: true,
          };
          const result = legacyNews.toggleSavedArticle(String(article.id), mappedArticle);
          saveBtn.textContent = result.nowSaved ? "Saved" : "Save";
          saveBtn.style.color = result.nowSaved ? "#16A34A" : "";
        }
      });

      // 3. Expandable Overview Drawer
      const overviewDrawer = document.createElement("div");
      overviewDrawer.className = "bulletin-overview-drawer";
      overviewDrawer.hidden = true;

      const ovText = article.detailed_overview || article.description || "Detailed technology overview is being generated...";
      overviewDrawer.innerHTML = `
        <div class="overview-inner">
          <div class="overview-header">
            <span class="overview-badge">Detailed Technology Overview (150–250 Words)</span>
            <span class="overview-source-tag">${article.source_name} · ${article.category}</span>
          </div>
          <div class="overview-content">${formatOverviewToHtml(ovText)}</div>
          <div class="overview-footer">
            <a href="article.html?id=${article.id}" class="overview-deep-link">Read Full Comprehensive Report (400–700 Words) &rarr;</a>
          </div>
        </div>
      `;

      overviewToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isExpanded = !overviewDrawer.hidden;
        overviewDrawer.hidden = isExpanded;
        overviewToggleBtn.classList.toggle("is-active", !isExpanded);
        overviewToggleBtn.innerHTML = !isExpanded
          ? `<span>Hide Overview</span> <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="18 15 12 9 6 15"></polyline></svg>`
          : `<span>Read Overview (150–250w)</span> <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
      });

      footerActions.append(overviewToggleBtn, readLink, askBtn, saveBtn);

      body.append(metaRow, titleLink, summaryP, footerActions);
      row.append(mediaWrap, body, overviewDrawer);

      // Make clicking the row body navigate cleanly
      row.addEventListener("click", (e) => {
        if (!e.target.closest("button") && !e.target.closest("a")) {
          window.location.href = `article.html?id=${article.id}`;
        }
      });

      bulletinsContainer.appendChild(row);
    });

    // Update Pagination / Load More UI
    if (loadMoreSection && loadMoreStatus) {
      loadMoreSection.style.display = "flex";
      loadMoreStatus.textContent = `Showing ${loadedArticles.length} of ${totalCount} articles`;

      if (!hasMore) {
        if (loadMoreBtn) loadMoreBtn.style.display = "none";
        loadMoreStatus.innerHTML = `Showing all <strong>${totalCount}</strong> technology bulletins. You are up to date.`;
      } else {
        if (loadMoreBtn) loadMoreBtn.style.display = "inline-flex";
      }
    }
  }

  // --- FETCH BREAKING NEWS LEAD STORY ---
  async function fetchBreakingNews() {
    if (!breakingBand) return;

    try {
      let story = null;
      if (api && typeof api.getBreakingNews === "function") {
        const res = await api.getBreakingNews();
        if (res && res.ok && res.data) story = res.data;
      } else {
        const r = await fetch(`${getApiBase()}/api/news/breaking`);
        if (r.ok) story = await r.json();
      }

      if (story) {
        breakingBand.style.display = "flex";
        if (breakingHeadline) {
          breakingHeadline.textContent = story.headline;
          breakingHeadline.href = `article.html?id=${story.id}`;
        }
        if (breakingPublisher) breakingPublisher.textContent = story.source_name;
        if (breakingTime) breakingTime.textContent = formatRelativeTime(story.published_at);
        if (breakingCategory) breakingCategory.textContent = story.category;

        if (breakingThumb) {
          if (story.image_url) {
            breakingThumb.src = story.image_url;
            breakingThumb.style.display = "block";
          } else {
            breakingThumb.style.display = "none";
          }
        }
      } else {
        breakingBand.style.display = "none";
      }
    } catch {
      breakingBand.style.display = "none";
    }
  }

  // --- DYNAMIC COMPANY DISCOVERY PILLS ---
  async function fetchCompanyDiscovery() {
    if (!companyPillsEl) return;

    try {
      let companies = [];
      if (api && typeof api.getNewsCompanies === "function") {
        const res = await api.getNewsCompanies();
        if (res && res.ok && Array.isArray(res.data)) companies = res.data;
      } else {
        const r = await fetch(`${getApiBase()}/api/news/companies`);
        if (r.ok) companies = await r.json();
      }

      if (!companies || !companies.length) {
        // Fallback standard tech companies
        companies = [
          { name: "NVIDIA", article_count: 42 },
          { name: "Intel", article_count: 36 },
          { name: "Google", article_count: 28 },
          { name: "Microsoft", article_count: 24 },
          { name: "Apple", article_count: 19 },
          { name: "OpenAI", article_count: 18 },
          { name: "AMD", article_count: 15 },
          { name: "TSMC", article_count: 14 },
          { name: "Meta", article_count: 12 },
          { name: "Amazon", article_count: 11 },
          { name: "Anthropic", article_count: 9 },
          { name: "Tesla", article_count: 8 },
        ];
      }

      companyPillsEl.innerHTML = "";

      // 'All Companies' Pill
      const allPill = document.createElement("button");
      allPill.type = "button";
      allPill.className = `company-pill${activeCompany === "All" ? " is-active" : ""}`;
      allPill.innerHTML = `<span>All Companies</span>`;
      allPill.addEventListener("click", () => {
        activeCompany = "All";
        renderCompanyPills(companies);
        fetchBulletins();
      });
      companyPillsEl.appendChild(allPill);

      companies.forEach((comp) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `company-pill${activeCompany === comp.name ? " is-active" : ""}`;
        btn.innerHTML = `
          <span>${comp.name}</span>
          <span class="company-pill-count">${comp.article_count}</span>
        `;
        btn.addEventListener("click", () => {
          activeCompany = comp.name;
          searchQuery = "";
          if (searchInputEl) searchInputEl.value = "";
          renderCompanyPills(companies);
          fetchBulletins();
        });
        companyPillsEl.appendChild(btn);
      });
    } catch (err) {
      console.warn("Failed to load company discovery shelf:", err);
    }
  }

  function renderCompanyPills(companies) {
    document.querySelectorAll(".company-pill").forEach((pill) => {
      const text = pill.querySelector("span")?.textContent || "";
      if (text === "All Companies") {
        pill.classList.toggle("is-active", activeCompany === "All");
      } else {
        pill.classList.toggle("is-active", activeCompany === text);
      }
    });
  }

  // --- CATEGORY PILLS NAVIGATION ---
  async function fetchCategories() {
    if (!categoryPillsEl) return;

    const coreCategories = [
      "All",
      "Artificial Intelligence",
      "Semiconductors and Hardware",
      "Cybersecurity",
      "Cloud Computing",
      "Software and Developer Technology",
      "Robotics and Automation",
      "Startups and Technology Business",
      "Technology Careers and Jobs",
      "Emerging Technologies",
    ];

    categoryPillsEl.innerHTML = "";
    coreCategories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `category-pill${activeCategory === cat ? " is-active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(activeCategory === cat));
      btn.textContent = cat === "Semiconductors and Hardware" ? "Semiconductors & Chips" : cat;

      btn.addEventListener("click", () => {
        activeCategory = cat;
        activeCompany = "All";
        searchQuery = "";
        if (searchInputEl) searchInputEl.value = "";
        renderCategoryPills();
        fetchBulletins();
      });

      categoryPillsEl.appendChild(btn);
    });
  }

  function renderCategoryPills() {
    document.querySelectorAll(".category-pill").forEach((btn) => {
      const text = btn.textContent;
      const isMatch = (activeCategory === "Semiconductors and Hardware" && text === "Semiconductors & Chips") || activeCategory === text;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
  }

  // --- TRENDING TOPICS IN SIDEBAR ---
  async function fetchTrendingSidebar() {
    const topicsEl = document.getElementById("trending-topics");
    const topStoriesEl = document.getElementById("top-stories-list");

    if (topicsEl) {
      try {
        let trends = [];
        if (api && typeof api.getTrendingTopics === "function") {
          const res = await api.getTrendingTopics();
          if (res && res.ok && Array.isArray(res.data)) trends = res.data;
        } else {
          const r = await fetch(`${getApiBase()}/api/news/trending-topics`);
          if (r.ok) trends = await r.json();
        }

        topicsEl.innerHTML = "";
        const list = trends.length ? trends : [
          { topic: "NVIDIA", count: 42 },
          { topic: "Intel", count: 36 },
          { topic: "Artificial Intelligence", count: 25 },
          { topic: "Silicon", count: 24 },
          { topic: "Security", count: 14 },
          { topic: "Anthropic", count: 9 },
          { topic: "OpenAI", count: 18 },
        ];

        list.slice(0, 8).forEach((item) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "topic-chip";
          btn.textContent = `# ${item.topic}`;
          btn.addEventListener("click", () => {
            searchQuery = item.topic;
            if (searchInputEl) searchInputEl.value = item.topic;
            if (searchClearBtn) searchClearBtn.hidden = false;
            activeCategory = "All";
            activeCompany = "All";
            renderCategoryPills();
            fetchBulletins();
          });
          topicsEl.appendChild(btn);
        });
      } catch (err) {
        console.warn("Trending fetch failed:", err);
      }
    }

    if (topStoriesEl) {
      try {
        const r = await fetch(`${getApiBase()}/api/news?limit=5&view=top`);
        if (r.ok) {
          const d = await r.json();
          topStoriesEl.innerHTML = "";
          (d.articles || []).forEach((art) => {
            const li = document.createElement("li");
            li.className = "top-story-item";

            const cat = document.createElement("div");
            cat.className = "top-story-cat";
            cat.textContent = `${art.category} · ${art.source_name}`;

            const link = document.createElement("a");
            link.href = `article.html?id=${art.id}`;
            link.className = "top-story-title";
            link.style.display = "block";
            link.textContent = art.headline;

            li.append(cat, link);
            topStoriesEl.appendChild(li);
          });
        }
      } catch {}
    }
  }

  // --- WIRE EVENT LISTENERS ---
  function wireEvents() {
    // Search Form
    if (searchFormEl && searchInputEl) {
      searchFormEl.addEventListener("submit", (e) => {
        e.preventDefault();
        searchQuery = searchInputEl.value.trim();
        fetchBulletins();
      });

      searchInputEl.addEventListener("input", () => {
        searchQuery = searchInputEl.value.trim();
        if (searchClearBtn) searchClearBtn.hidden = !searchQuery.length;
        if (!searchQuery) {
          fetchBulletins();
        }
      });
    }

    if (searchClearBtn && searchInputEl) {
      searchClearBtn.addEventListener("click", () => {
        searchQuery = "";
        searchInputEl.value = "";
        searchClearBtn.hidden = true;
        fetchBulletins();
      });
    }

    // View Switcher Buttons
    if (viewTopBtn) {
      viewTopBtn.addEventListener("click", () => {
        activeView = "top";
        viewTopBtn.classList.add("is-active");
        if (viewLatestBtn) viewLatestBtn.classList.remove("is-active");
        fetchBulletins();
      });
    }

    if (viewLatestBtn) {
      viewLatestBtn.addEventListener("click", () => {
        activeView = "latest";
        viewLatestBtn.classList.add("is-active");
        if (viewTopBtn) viewTopBtn.classList.remove("is-active");
        fetchBulletins();
      });
    }

    // Load More Button
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        if (!isLoading && hasMore) {
          currentPage += 1;
          fetchBulletins(true);
        }
      });
    }

    // Reset Filters Button
    const resetFiltersBtn = document.getElementById("reset-filters-btn");
    if (resetFiltersBtn) {
      resetFiltersBtn.addEventListener("click", () => {
        activeCategory = "All";
        activeCompany = "All";
        searchQuery = "";
        if (searchInputEl) searchInputEl.value = "";
        if (searchClearBtn) searchClearBtn.hidden = true;
        renderCategoryPills();
        fetchCompanyDiscovery();
        fetchBulletins();
      });
    }

    // Notifications & Chatbot Previews
    document.querySelectorAll("[data-notifications-preview]").forEach((b) => {
      b.addEventListener("click", () => {
        const notice = document.getElementById("dashboard-notice");
        const noticeTxt = document.getElementById("dashboard-notice-text");
        if (notice && noticeTxt) {
          noticeTxt.textContent = "Technology bulletin notifications are active. Automated updates are collected on an hourly cycle.";
          notice.classList.add("is-visible");
        }
      });
    });

    const dismissBtn = document.getElementById("dismiss-notice");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => {
        const notice = document.getElementById("dashboard-notice");
        if (notice) notice.classList.remove("is-visible");
      });
    }
  }

  // --- INITIALIZATION ---
  function init() {
    if (legacyNews && typeof legacyNews.updateHeaderSavedCount === "function") {
      legacyNews.updateHeaderSavedCount();
    }
    wireEvents();
    fetchCategories();
    fetchCompanyDiscovery();
    fetchBreakingNews();
    fetchTrendingSidebar();
    fetchBulletins();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
