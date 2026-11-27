/**
 * FRIDAY Stage 6 — AI Chatbot & Voice Experience
 * Features:
 * - Speech-to-text with Web Speech API & permission handling
 * - Listening, processing, speaking, and idle state indicators
 * - Text-to-speech with browser SpeechSynthesis
 * - Play, pause/stop, replay, and speech interruption
 * - Voice preference toggle for automatic speech responses
 * - Clear error handling when mic access or speech recognition is unavailable
 * - Conversation history persistence in localStorage
 */

(function initFridayChatbot(global) {
  const CHAT_STORAGE_KEY = "friday_stage5_chat_conversations";
  const ACTIVE_CONVO_KEY = "friday_stage5_active_convo_id";
  const VOICE_PREF_KEY = "friday_stage6_voice_enabled";
  const VOICE_GENDER_KEY = "friday_voice_gender";

  const SUGGESTED_QUESTIONS = [
    "What's happening in AI today?",
    "Explain the latest semiconductor developments.",
    "What are the biggest technology trends?",
    "Explain this article in simple words.",
  ];

  const DEFAULT_GREETING =
    "Hello! I am FRIDAY, your personal technology companion. I can summarize news, explain difficult semiconductor or AI concepts in plain words, and discuss specific tech articles with you. What would you like to explore today?";

  const SEED_CONVERSATIONS = [
    {
      id: "convo-seed-ai",
      title: "Reasoning Models & Edge Inference",
      updatedAt: "Earlier today",
      messages: [
        {
          sender: "user",
          text: "How do smaller reasoning models help run AI on edge devices?",
        },
        {
          sender: "bot",
          text: "Smaller models (3B–8B parameters) use techniques like quantization to fit in low-memory hardware, cutting latency and keeping routine processing fast and private without always calling massive cloud clusters.",
        },
      ],
    },
    {
      id: "convo-seed-chips",
      title: "Chiplet Packaging & HBM",
      updatedAt: "Yesterday",
      messages: [
        {
          sender: "user",
          text: "Can you explain why advanced packaging matters for GPUs?",
        },
        {
          sender: "bot",
          text: "Because data travel creates heat and delays! Placing High-Bandwidth Memory millimeters away from compute dies on high-density interposers allows massive throughput with minimal power waste.",
        },
      ],
    },
  ];

  let chatWindowEl = null;
  let chatLauncherEl = null;
  let messagesContainerEl = null;
  let chatInputEl = null;
  let activeArticleContext = null;
  let currentConvoId = null;

  // Voice State Management
  let speechRecognition = null;
  let voiceState = "idle"; // 'idle' | 'listening' | 'processing' | 'speaking' | 'error'
  let currentUtterance = null;
  let currentlySpeakingText = "";

  function getVoicePreference() {
    try {
      const stored = global.localStorage.getItem(VOICE_PREF_KEY);
      if (stored !== null) return stored === "true";

      // Fallback to onboarding voice preference if set
      const onboarding = global.localStorage.getItem("friday_stage2_onboarding_preview");
      if (onboarding) {
        const parsed = JSON.parse(onboarding);
        if (typeof parsed.voiceEnabled === "boolean") return parsed.voiceEnabled;
      }
      return true;
    } catch {
      return true;
    }
  }

  function setVoicePreference(enabled) {
    try {
      global.localStorage.setItem(VOICE_PREF_KEY, String(enabled));
    } catch {
      // Storage error safety
    }
  }

  function getVoiceGenderPreference() {
    try {
      const stored = global.localStorage.getItem(VOICE_GENDER_KEY);
      if (stored === "female" || stored === "male") return stored;
      return "male"; // Restored original FRIDAY male voice default
    } catch {
      return "male";
    }
  }

  function setVoiceGenderPreference(gender) {
    try {
      const clean = gender === "female" ? "female" : "male";
      global.localStorage.setItem(VOICE_GENDER_KEY, clean);
    } catch {
      // Storage error safety
    }
  }

  function loadConversations() {
    try {
      const raw = global.localStorage.getItem(CHAT_STORAGE_KEY);
      if (!raw) return SEED_CONVERSATIONS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : SEED_CONVERSATIONS;
    } catch {
      return SEED_CONVERSATIONS;
    }
  }

  function saveConversations(convos) {
    try {
      global.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(convos));
    } catch {
      // Storage error safety
    }
  }

  function getActiveConvo() {
    const convos = loadConversations();
    if (!currentConvoId) {
      currentConvoId = global.localStorage.getItem(ACTIVE_CONVO_KEY) || convos[0].id;
    }
    let found = convos.find((c) => c.id === currentConvoId);
    if (!found) {
      found = convos[0];
      currentConvoId = found.id;
    }
    return found;
  }

  function switchConversation(convoId) {
    stopSpeaking();
    stopListening();
    currentConvoId = convoId;
    global.localStorage.setItem(ACTIVE_CONVO_KEY, convoId);
    renderMessages();
    renderHistoryList();
    closeHistoryDrawer();
  }

  function renameConversation(convoId, newTitle) {
    if (!convoId || !newTitle || !newTitle.trim()) return false;
    const convos = loadConversations();
    const target = convos.find((c) => c.id === convoId);
    if (!target) return false;
    target.title = newTitle.trim();
    target.updatedAt = "Edited just now";
    saveConversations(convos);
    renderHistoryList();
    return true;
  }

  function deleteConversation(convoId) {
    if (!convoId) return false;
    let convos = loadConversations();
    if (convos.length <= 1) {
      // Keep at least one conversation
      convos = [
        {
          id: `convo-${Date.now()}`,
          title: "New Conversation",
          updatedAt: "Just now",
          messages: [
            {
              sender: "bot",
              text: DEFAULT_GREETING,
            },
          ],
        },
      ];
      saveConversations(convos);
      switchConversation(convos[0].id);
      return true;
    }

    const filtered = convos.filter((c) => c.id !== convoId);
    saveConversations(filtered);
    if (currentConvoId === convoId) {
      switchConversation(filtered[0].id);
    } else {
      renderHistoryList();
    }
    return true;
  }

  function createNewConversation(initialTitle = "New Conversation") {
    stopSpeaking();
    stopListening();
    const convos = loadConversations();
    const newId = `convo-${Date.now()}`;
    const newConvo = {
      id: newId,
      title: initialTitle,
      updatedAt: "Just now",
      messages: [
        {
          sender: "bot",
          text: DEFAULT_GREETING,
        },
      ],
    };
    convos.unshift(newConvo);
    saveConversations(convos);
    switchConversation(newId);
  }

  function setVoiceState(newState, detail = "") {
    voiceState = newState;
    const banner = document.getElementById("voice-status-banner");
    const label = document.getElementById("voice-status-text");
    const micBtn = document.getElementById("chat-mic-btn");
    const mascotAvatar = document.querySelector(".chat-mascot-avatar");

    if (!banner || !label) return;

    banner.className = `voice-status-banner is-${newState} is-visible`;

    if (mascotAvatar) {
      mascotAvatar.classList.toggle("is-speaking", newState === "speaking");
    }

    if (micBtn) {
      micBtn.classList.toggle("is-listening", newState === "listening");
    }

    if (newState === "idle") {
      banner.className = "voice-status-banner";
      label.textContent = "";
      return;
    }

    if (newState === "listening") {
      label.textContent = detail || "Listening... Speak your question";
    } else if (newState === "processing") {
      label.textContent = detail || "Processing speech transcript...";
    } else if (newState === "speaking") {
      label.textContent = detail || "FRIDAY is speaking...";
    } else if (newState === "error") {
      label.textContent = detail || "Speech service error occurred.";
    }
  }

  function injectChatWidgetHTML() {
    if (document.getElementById("friday-chat-widget")) return;

    // Floating Launcher Button
    const launcher = document.createElement("button");
    launcher.id = "friday-chat-launcher";
    launcher.className = "friday-chat-launcher";
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Open FRIDAY AI Chatbot Assistant");
    launcher.innerHTML = `
      <div class="launcher-avatar-wrap">
        <img src="../assets/friday-mascot.svg" alt="FRIDAY Robot Mascot" width="30" height="32">
      </div>
      <span>Ask FRIDAY</span>
      <span class="launcher-pulse-dot" aria-hidden="true"></span>
    `;

    // Chat Window
    const chatWindow = document.createElement("section");
    chatWindow.id = "friday-chat-widget";
    chatWindow.className = "friday-chat-window";
    chatWindow.setAttribute("aria-labelledby", "friday-chat-title");

    chatWindow.innerHTML = `
      <!-- Top Bar -->
      <header class="chat-header">
        <div class="chat-header-identity">
          <div class="chat-mascot-avatar">
            <img src="../assets/friday-mascot.svg" alt="FRIDAY Robot Mascot" width="26" height="28">
          </div>
          <div class="chat-title-wrap">
            <div class="chat-title">
              <span id="friday-chat-title">FRIDAY AI</span>
              <span class="chat-status-badge">Voice Enabled</span>
            </div>
            <div class="chat-subtitle" id="chat-header-subtitle">Your Tech News Companion</div>
          </div>
        </div>

        <div class="chat-controls">
          <button class="chat-icon-btn" id="chat-history-toggle" type="button" aria-label="Conversation History" title="History">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
              <polyline points="3 3 3 8 8 8"></polyline>
              <polyline points="12 7 12 12 15 15"></polyline>
            </svg>
          </button>
          <button class="chat-icon-btn" id="chat-new-btn" type="button" aria-label="Start New Chat" title="New Chat">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <button class="chat-icon-btn" id="chat-minimize-btn" type="button" aria-label="Minimize Chat Window" title="Minimize">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <button class="chat-icon-btn" id="chat-close-btn" type="button" aria-label="Close Chat Window" title="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </header>

      <!-- History Drawer -->
      <aside class="chat-history-drawer" id="chat-history-drawer" aria-label="Previous Conversations">
        <div class="history-drawer-header">
          <h3>Chat History</h3>
          <button class="toolbar-link-btn" id="history-close-btn" type="button" style="padding: 0; font-size: 0.8rem;">Close</button>
        </div>
        <ul class="history-list" id="chat-history-list"></ul>
      </aside>

      <!-- Main Chat Body -->
      <div class="chat-content-container">
        <!-- Voice Status Banner -->
        <div class="voice-status-banner" id="voice-status-banner" role="status" aria-live="polite">
          <div class="voice-status-left">
            <div class="voice-wave-anim" aria-hidden="true">
              <span class="voice-wave-bar"></span>
              <span class="voice-wave-bar"></span>
              <span class="voice-wave-bar"></span>
            </div>
            <span id="voice-status-text">Voice indicator</span>
          </div>
          <button class="voice-stop-btn" id="voice-stop-btn" type="button">Stop</button>
        </div>

        <!-- Context Banner (e.g. When discussing an article) -->
        <div class="chat-context-strip" id="chat-context-strip" role="status">
          <span class="context-tag" id="context-article-title">Context: None</span>
          <button class="context-clear-btn" id="context-clear-btn" type="button" aria-label="Clear article context">&times;</button>
        </div>

        <!-- Scrollable Messages Area -->
        <div class="chat-messages-area" id="chat-messages-area" role="log" aria-live="polite"></div>

        <!-- Suggested Question Chips -->
        <div class="chat-suggestions-wrap" id="chat-suggestions-wrap">
          <div class="suggestions-title">Suggested Inquiries</div>
          <div class="suggestions-scroll" id="chat-suggestions-list"></div>
        </div>

        <!-- Message Input Bar & Voice Option Settings -->
        <form class="chat-input-bar" id="chat-input-form">
          <div class="input-controls-row">
            <input
              class="chat-input"
              id="chat-user-input"
              type="text"
              placeholder="Ask FRIDAY or click the mic to speak..."
              autocomplete="off"
            >
            <button class="chat-mic-btn" id="chat-mic-btn" type="button" aria-label="Start voice input" title="Speak question">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="22"></line>
              </svg>
            </button>
            <button class="chat-send-btn" id="chat-send-btn" type="submit" aria-label="Send message">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>

          <!-- Voice Settings & Gender Toggle -->
          <div class="chat-preference-row">
            <label class="voice-pref-toggle">
              <input type="checkbox" id="chat-voice-enabled" checked>
              <span>Speak aloud</span>
            </label>
            <div class="voice-gender-selector" style="display:inline-flex; align-items:center; gap:0.35rem; margin-left:auto;">
              <label for="chat-voice-gender" style="font-size:0.75rem; color:var(--text-secondary, #52637a);">Voice:</label>
              <select id="chat-voice-gender" class="voice-gender-select" style="font-size:0.75rem; padding:2px 6px; border-radius:4px; border:1px solid rgba(23,43,73,0.18); background:rgba(255,255,255,0.85); color:#172B49; cursor:pointer;">
                <option value="male" selected>Male (Original FRIDAY)</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(launcher);
    document.body.appendChild(chatWindow);

    chatLauncherEl = launcher;
    chatWindowEl = chatWindow;
    messagesContainerEl = document.getElementById("chat-messages-area");
    chatInputEl = document.getElementById("chat-user-input");

    // Initialize Voice Preference checkbox
    const voiceCheck = document.getElementById("chat-voice-enabled");
    if (voiceCheck) {
      voiceCheck.checked = getVoicePreference();
      voiceCheck.addEventListener("change", (e) => {
        setVoicePreference(e.target.checked);
        if (!e.target.checked) {
          stopSpeaking();
        }
      });
    }

    // Initialize Voice Gender selector (restores original male voice by default)
    const voiceGenderSelect = document.getElementById("chat-voice-gender");
    if (voiceGenderSelect) {
      voiceGenderSelect.value = getVoiceGenderPreference();
      voiceGenderSelect.addEventListener("change", (e) => {
        const chosen = e.target.value === "female" ? "female" : "male";
        setVoiceGenderPreference(chosen);
        stopSpeaking();
      });
    }

    wireEventListeners();
    setupSpeechRecognition();
  }

  function openChatWindow(articleContext = null) {
    if (!chatWindowEl) return;
    chatWindowEl.classList.remove("is-minimized");
    chatWindowEl.classList.add("is-open");
    if (chatLauncherEl) chatLauncherEl.style.display = "none";

    if (articleContext) {
      setArticleContext(articleContext);
    }

    renderMessages();
    renderSuggestions();
    renderHistoryList();

    if (chatInputEl) {
      setTimeout(() => chatInputEl.focus(), 120);
    }
  }

  function closeChatWindow() {
    if (!chatWindowEl) return;
    stopSpeaking();
    stopListening();
    chatWindowEl.classList.remove("is-open");
    if (chatLauncherEl) chatLauncherEl.style.display = "inline-flex";
    closeHistoryDrawer();
  }

  function toggleMinimizeChat() {
    if (!chatWindowEl) return;
    stopSpeaking();
    stopListening();
    chatWindowEl.classList.toggle("is-minimized");
  }

  function toggleHistoryDrawer() {
    const drawer = document.getElementById("chat-history-drawer");
    const toggleBtn = document.getElementById("chat-history-toggle");
    if (!drawer) return;
    const isOpen = drawer.classList.toggle("is-open");
    if (toggleBtn) toggleBtn.classList.toggle("is-active", isOpen);
  }

  function closeHistoryDrawer() {
    const drawer = document.getElementById("chat-history-drawer");
    const toggleBtn = document.getElementById("chat-history-toggle");
    if (drawer) drawer.classList.remove("is-open");
    if (toggleBtn) toggleBtn.classList.remove("is-active");
  }

  function setArticleContext(article) {
    activeArticleContext = article;
    const strip = document.getElementById("chat-context-strip");
    const label = document.getElementById("context-article-title");
    if (strip && label && article) {
      label.textContent = `Discussing: ${article.headline.replace("[Demo] ", "")}`;
      strip.classList.add("is-visible");
    }
  }

  function clearArticleContext() {
    activeArticleContext = null;
    const strip = document.getElementById("chat-context-strip");
    if (strip) strip.classList.remove("is-visible");
  }

  function renderMessages() {
    if (!messagesContainerEl) return;
    const convo = getActiveConvo();
    messagesContainerEl.innerHTML = "";

    convo.messages.forEach((msg, idx) => {
      messagesContainerEl.appendChild(createMessageBubble(msg, idx));
    });

    messagesContainerEl.scrollTop = messagesContainerEl.scrollHeight;
  }

  function createMessageBubble(msg, idx) {
    const wrapper = document.createElement("div");
    wrapper.className = `chat-message is-${msg.sender}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    if (msg.sender === "bot") {
      avatar.innerHTML = `<img src="../assets/friday-mascot.svg" alt="FRIDAY Mascot" width="22" height="24">`;
    } else {
      avatar.textContent = "U";
    }

    const isBot = msg.sender === "bot";
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (isBot) {
      const isAI = Boolean(msg.isAI);
      const tag = document.createElement("span");
      tag.className = isAI ? "message-demo-tag is-real-ai" : "message-demo-tag";
      tag.textContent = isAI ? (msg.model ? `FRIDAY AI · ${msg.model}` : "FRIDAY AI Intelligence") : "FRIDAY Assistant";
      tag.style.background = "rgba(36, 121, 232, 0.15)";
      tag.style.color = "#2479E8";
      tag.style.borderColor = "rgba(36, 121, 232, 0.4)";
      bubble.appendChild(tag);
    }

    const textEl = document.createElement("div");
    textEl.className = "message-text";
    textEl.textContent = msg.text.replace("[Demo Response] ", "");
    bubble.appendChild(textEl);

    // Source Citations from Database Grounding (Stage 11 RAG)
    if (isBot && Array.isArray(msg.sources) && msg.sources.length > 0) {
      const citationsWrap = document.createElement("div");
      citationsWrap.className = "message-sources-box";
      citationsWrap.style.marginTop = "0.75rem";
      citationsWrap.style.paddingTop = "0.5rem";
      citationsWrap.style.borderTop = "1px solid rgba(23, 43, 73, 0.08)";

      const label = document.createElement("div");
      label.style.fontSize = "0.75rem";
      label.style.fontWeight = "600";
      label.style.color = "#2479E8";
      label.style.marginBottom = "0.35rem";
      label.textContent = "Verified News Grounding:";
      citationsWrap.appendChild(label);

      msg.sources.forEach((src) => {
        const item = document.createElement("div");
        item.style.fontSize = "0.78rem";
        item.style.marginBottom = "0.25rem";
        const link = document.createElement("a");
        link.href = src.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.style.color = "#172B49";
        link.style.textDecoration = "underline";
        link.textContent = `• [${src.publisher}] ${src.title}`;
        item.appendChild(link);
        citationsWrap.appendChild(item);
      });
      bubble.appendChild(citationsWrap);
    }

    // Audio Playback Controls for Bot Messages (Play, Pause/Stop, Replay)
    if (isBot) {
      const audioRow = document.createElement("div");
      audioRow.className = "message-audio-controls";

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "message-audio-btn";
      playBtn.id = `audio-btn-${idx}`;
      playBtn.innerHTML = `
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
        </svg>
        <span>Listen (FRIDAY AI Voice)</span>
      `;

      playBtn.addEventListener("click", () => {
        if (voiceState === "speaking" && currentlySpeakingText === textEl.textContent) {
          stopSpeaking();
        } else {
          speakText(textEl.textContent, playBtn);
        }
      });

      audioRow.appendChild(playBtn);
      bubble.appendChild(audioRow);
    }

    wrapper.append(avatar, bubble);
    return wrapper;
  }

  function renderSuggestions() {
    const list = document.getElementById("chat-suggestions-list");
    if (!list) return;
    list.innerHTML = "";

    SUGGESTED_QUESTIONS.forEach((q) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "suggestion-chip";
      chip.textContent = q;
      chip.addEventListener("click", () => {
        stopSpeaking();
        handleUserMessage(q);
      });
      list.appendChild(chip);
    });
  }

  function renderHistoryList() {
    const list = document.getElementById("chat-history-list");
    if (!list) return;
    list.innerHTML = "";

    const convos = loadConversations();
    convos.forEach((c) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `history-item-btn${c.id === currentConvoId ? " is-active" : ""}`;
      btn.innerHTML = `
        <span>${escapeHTML(c.title)}</span>
        <span class="history-item-time">${escapeHTML(c.updatedAt)}</span>
      `;
      btn.addEventListener("click", () => switchConversation(c.id));
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function generateDemoResponse(prompt, context) {
    const p = prompt.toLowerCase();

    if (context) {
      if (p.includes("simple") || p.includes("beginner") || p.includes("explain")) {
        return `Here is an explanation of "${context.headline.replace("[Demo] ", "")}": ${context.simpleExplanation}`;
      }
      if (p.includes("why") || p.includes("matters") || p.includes("importance")) {
        return `Why this development matters: ${context.whyItMatters}`;
      }
      return `Regarding "${context.headline.replace("[Demo] ", "")}": ${context.summary} Key highlight: ${context.highlights[0]}`;
    }

    if (p.includes("ai") || p.includes("artificial intelligence")) {
      return "Today in AI: Small reasoning models (3B–8B parameters) and Retrieval-Augmented Generation (RAG) are gaining significant momentum for low-latency, accurate summarization.";
    }
    if (p.includes("semiconductor") || p.includes("chip") || p.includes("hbm")) {
      return "In semiconductors, the biggest frontier is advanced 2.5D and 3D packaging with High-Bandwidth Memory (HBM), drastically shrinking the distance data has to travel to compute cores.";
    }
    if (p.includes("trend") || p.includes("biggest") || p.includes("technology")) {
      return "The three biggest technology trends right now are: 1) On-device AI inference with NPUs, 2) Zero-trust security architectures for APIs, and 3) Sensor fusion in embodied robotics.";
    }
    if (p.includes("cybersecurity") || p.includes("security") || p.includes("api")) {
      return "In cybersecurity, organizations are prioritizing zero-trust verification and short-lived tokens to protect modern distributed cloud backends.";
    }
    if (p.includes("cloud") || p.includes("serverless")) {
      return "Cloud infrastructure is focusing on multi-region low latency balancing with read replicas and predictive autoscaling.";
    }

    return `As your personal technology companion, I can summarize recent updates, compare semiconductor or software architectures, and explain technical breakthroughs simply. Try asking: "What's happening in AI today?" or click "Discuss with FRIDAY" on any article.`;
  }

  async function handleUserMessage(text) {
    const cleanText = text.trim();
    if (!cleanText) return;

    // Interrupt any ongoing speech output
    stopSpeaking();

    const convo = getActiveConvo();
    convo.messages.push({
      sender: "user",
      text: cleanText,
    });

    if (convo.title === "New Conversation") {
      convo.title = cleanText.length > 28 ? `${cleanText.slice(0, 28)}...` : cleanText;
    }
    convo.updatedAt = "Just now";

    const convos = loadConversations();
    const idx = convos.findIndex((c) => c.id === convo.id);
    if (idx !== -1) convos[idx] = convo;
    saveConversations(convos);

    renderMessages();
    renderHistoryList();

    // Stage 9: Persist to backend chat_messages table if authenticated
    if (global.FRIDAY_API && typeof global.FRIDAY_API.saveChatMessage === "function" && global.FRIDAY_API.isAuthenticated()) {
      global.FRIDAY_API.saveChatMessage(convo.id, "user", cleanText);
    }

    // Show Typing / Processing Indicator
    showTypingIndicator();
    setVoiceState("processing", "FRIDAY is researching & reasoning...");

    let botReply = "";
    let isRealAI = false;
    let sourcesCited = [];
    let modelName = "";

    // Query Stage 11 Backend AI Assistant with RAG News Grounding
    if (global.FRIDAY_API && typeof global.FRIDAY_API.chatWithAI === "function") {
      try {
        const articleId = activeArticleContext ? activeArticleContext.id : null;
        const historyPayload = convo.messages.slice(-6).map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.text,
        }));

        const res = await global.FRIDAY_API.chatWithAI({
          message: cleanText,
          conversationId: convo.id,
          articleContextId: articleId ? parseInt(articleId, 10) || null : null,
          categoryHint: activeArticleContext ? activeArticleContext.category : null,
          history: historyPayload,
        });

        if (res && res.ok && res.data && res.data.response) {
          botReply = res.data.response;
          isRealAI = true;
          sourcesCited = res.data.sources_cited || [];
          modelName = res.data.model || "Gemini 2.5 Flash";
        } else if (res && res.error) {
          console.warn("AI service returned warning/status:", res.error);
        }
      } catch (err) {
        console.warn("AI connection failed, falling back to local demo knowledge engine:", err);
      }
    }

    // Graceful fallback to demo generator if AI provider is offline or key missing
    if (!botReply) {
      botReply = generateDemoResponse(cleanText, activeArticleContext);
    }

    removeTypingIndicator();
    convo.messages.push({
      sender: "bot",
      text: botReply,
      isAI: isRealAI,
      sources: sourcesCited,
      model: modelName,
    });

    const updatedConvos = loadConversations();
    const uIdx = updatedConvos.findIndex((c) => c.id === convo.id);
    if (uIdx !== -1) updatedConvos[uIdx] = convo;
    saveConversations(updatedConvos);

    renderMessages();
    setVoiceState("idle");

    // Stage 9: Persist assistant message to backend chat_messages table if authenticated
    if (global.FRIDAY_API && typeof global.FRIDAY_API.saveChatMessage === "function" && global.FRIDAY_API.isAuthenticated()) {
      global.FRIDAY_API.saveChatMessage(convo.id, "assistant", botReply);
    }

    // Auto-speak using configured Female Voice if enabled in preferences
    if (getVoicePreference()) {
      const spokenText = botReply.replace(/\[Demo Response\]\s*/g, "");
      const allAudioBtns = document.querySelectorAll(".message-audio-btn");
      const lastAudioBtn = allAudioBtns[allAudioBtns.length - 1];
      speakText(spokenText, lastAudioBtn);
    }
  }

  function showTypingIndicator() {
    if (!messagesContainerEl) return;
    const typingWrapper = document.createElement("div");
    typingWrapper.id = "chat-typing-indicator";
    typingWrapper.className = "chat-message is-bot";
    typingWrapper.innerHTML = `
      <div class="message-avatar">
        <img src="../assets/friday-mascot.svg" alt="FRIDAY Mascot" width="22" height="24">
      </div>
      <div class="message-bubble typing-indicator">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
      </div>
    `;
    messagesContainerEl.appendChild(typingWrapper);
    messagesContainerEl.scrollTop = messagesContainerEl.scrollHeight;
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById("chat-typing-indicator");
    if (indicator) indicator.remove();
  }

  // --- RESTORED ORIGINAL MALE AI VOICE SYNTHESIS (WITH FEMALE OPTION) ---
  function findBestMaleVoice(voices) {
    if (!Array.isArray(voices) || voices.length === 0) return null;

    // Original FRIDAY male voice preferences (Stages 6–10):
    // Windows 11: Microsoft Guy Online (Natural), Microsoft David, Microsoft George, Microsoft Mark
    // macOS / iOS: Daniel, Alex, Fred
    // Chrome / Android: Google UK English Male, Google US English Male
    const malePreferences = [
      "guy",
      "david",
      "george",
      "mark",
      "male",
      "daniel",
      "alex",
      "google uk english male",
      "natural",
      "google us english",
    ];

    const englishVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
    if (englishVoices.length === 0) return voices[0] || null;

    for (const pref of malePreferences) {
      const match = englishVoices.find((v) => v.name.toLowerCase().includes(pref));
      if (match) return match;
    }

    return englishVoices[0];
  }

  function findBestFemaleVoice(voices) {
    if (!Array.isArray(voices) || voices.length === 0) return null;

    // Female voice identifiers:
    // Windows 11: Aria Online (Natural), Jenny Online (Natural), Zira
    // macOS / iOS: Samantha, Ava, Siri
    // Android / Chrome: Google US English, en-US-Standard-C
    const femalePreferences = [
      "aria",
      "jenny",
      "samantha",
      "ava",
      "zira",
      "female",
      "google us english",
      "victoria",
      "karen",
      "stephanie",
    ];

    const englishVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
    if (englishVoices.length === 0) return voices[0] || null;

    for (const pref of femalePreferences) {
      const match = englishVoices.find((v) => v.name.toLowerCase().includes(pref));
      if (match) return match;
    }

    return englishVoices[0];
  }

  function resolveActiveVoice(voices) {
    const gender = getVoiceGenderPreference();
    if (gender === "female") {
      return findBestFemaleVoice(voices);
    }
    return findBestMaleVoice(voices);
  }

  function speakText(text, activeBtn = null) {
    if (!("speechSynthesis" in global)) {
      setVoiceState("error", "Speech synthesis is not supported in this browser.");
      setTimeout(() => setVoiceState("idle"), 4000);
      return;
    }

    // Interrupt prior speech
    stopSpeaking();

    const activeGender = getVoiceGenderPreference();
    const cleanText = text.replace(/\[Demo Response\]\s*/g, "");
    currentlySpeakingText = text;
    const UtteranceConstructor = global.SpeechSynthesisUtterance || SpeechSynthesisUtterance;
    currentUtterance = new UtteranceConstructor(cleanText);

    // Restored original male voice parameters: rate = 1.0, pitch = 1.0
    currentUtterance.rate = activeGender === "female" ? 0.98 : 1.0;
    currentUtterance.pitch = activeGender === "female" ? 1.05 : 1.0;

    // Pick best available voice based on configured gender (male default restored)
    const voices = global.speechSynthesis.getVoices();
    const activeVoice = resolveActiveVoice(voices);
    if (activeVoice) {
      currentUtterance.voice = activeVoice;
    }

    currentUtterance.onstart = () => {
      const defaultName = activeGender === "female" ? "FRIDAY Female Voice" : "FRIDAY Original Male Voice";
      const voiceTitle = activeVoice ? activeVoice.name : defaultName;
      setVoiceState("speaking", `FRIDAY speaking (${voiceTitle})...`);
      if (activeBtn) {
        activeBtn.classList.add("is-active");
        activeBtn.innerHTML = `
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="6" y="4" width="4" height="16"></rect>
            <rect x="14" y="4" width="4" height="16"></rect>
          </svg>
          <span>Stop</span>
        `;
      }
    };

    currentUtterance.onend = () => {
      resetSpeakingUI(activeBtn);
    };

    currentUtterance.onerror = (e) => {
      // Interrupted errors are expected when user stops or sends new message
      if (e.error !== "interrupted" && e.error !== "canceled") {
        setVoiceState("error", `Speech output error: ${e.error || "unavailable"}`);
        setTimeout(() => setVoiceState("idle"), 3500);
      }
      resetSpeakingUI(activeBtn);
    };

    global.speechSynthesis.speak(currentUtterance);
  }

  function stopSpeaking() {
    if ("speechSynthesis" in global && global.speechSynthesis.speaking) {
      global.speechSynthesis.cancel();
    }
    resetSpeakingUI();
  }

  function resetSpeakingUI(btn = null) {
    if (voiceState === "speaking") {
      setVoiceState("idle");
    }
    currentUtterance = null;
    currentlySpeakingText = "";

    document.querySelectorAll(".message-audio-btn").forEach((b) => {
      b.classList.remove("is-active");
      b.innerHTML = `
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
        </svg>
        <span>Listen</span>
      `;
    });
  }

  // --- STAGE 6 SPEECH RECOGNITION (STT) ---
  function setupSpeechRecognition() {
    const SpeechRecognition = global.SpeechRecognition || global.webkitSpeechRecognition;
    const micBtn = document.getElementById("chat-mic-btn");
    if (!micBtn) return;

    if (!SpeechRecognition) {
      micBtn.setAttribute("title", "Voice recognition unavailable in this browser (Web Speech API not supported). Text chat is ready.");
      micBtn.addEventListener("click", () => {
        setVoiceState(
          "error",
          "Speech recognition is not supported in this browser. Please use text input or Chrome/Edge."
        );
        setTimeout(() => setVoiceState("idle"), 5000);
      });
      return;
    }

    try {
      speechRecognition = new SpeechRecognition();
      speechRecognition.continuous = false;
      speechRecognition.interimResults = true;
      speechRecognition.lang = "en-US";

      speechRecognition.onstart = () => {
        stopSpeaking(); // Interrupt assistant speech if user begins talking
        setVoiceState("listening", "Listening... Speak your question");
      };

      speechRecognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }

        if (chatInputEl) {
          chatInputEl.value = transcript;
        }

        const isFinal = event.results[event.results.length - 1].isFinal;
        if (isFinal && transcript.trim()) {
          setVoiceState("processing", "Processing speech transcript...");
          handleUserMessage(transcript);
          if (chatInputEl) chatInputEl.value = "";
        }
      };

      speechRecognition.onerror = (event) => {
        if (event.error === "not-allowed") {
          setVoiceState(
            "error",
            "Microphone permission denied. Allow mic access in browser settings to speak."
          );
        } else if (event.error === "no-speech") {
          setVoiceState("error", "No speech detected. Click mic to try speaking again.");
        } else if (event.error === "network") {
          setVoiceState("error", "Speech recognition network error. Please try again or use text.");
        } else {
          setVoiceState("error", `Microphone error: ${event.error || "unavailable"}`);
        }
        setTimeout(() => setVoiceState("idle"), 4500);
      };

      speechRecognition.onend = () => {
        if (voiceState === "listening") {
          setVoiceState("idle");
        }
      };

      micBtn.addEventListener("click", () => {
        if (voiceState === "listening") {
          stopListening();
        } else {
          startListening();
        }
      });
    } catch (err) {
      micBtn.addEventListener("click", () => {
        setVoiceState("error", "Could not initialize speech recognition.");
        setTimeout(() => setVoiceState("idle"), 4000);
      });
    }
  }

  function startListening() {
    if (!speechRecognition) return;
    try {
      stopSpeaking();
      speechRecognition.start();
    } catch {
      // If already started or transitioning
    }
  }

  function stopListening() {
    if (speechRecognition && voiceState === "listening") {
      try {
        speechRecognition.stop();
      } catch {
        // Ignore
      }
      setVoiceState("idle");
    }
  }

  function wireEventListeners() {
    if (chatLauncherEl) {
      chatLauncherEl.addEventListener("click", () => openChatWindow());
    }

    const closeBtn = document.getElementById("chat-close-btn");
    if (closeBtn) closeBtn.addEventListener("click", closeChatWindow);

    const minBtn = document.getElementById("chat-minimize-btn");
    if (minBtn) minBtn.addEventListener("click", toggleMinimizeChat);

    const newBtn = document.getElementById("chat-new-btn");
    if (newBtn) newBtn.addEventListener("click", () => createNewConversation());

    const historyBtn = document.getElementById("chat-history-toggle");
    if (historyBtn) historyBtn.addEventListener("click", toggleHistoryDrawer);

    const historyCloseBtn = document.getElementById("history-close-btn");
    if (historyCloseBtn) historyCloseBtn.addEventListener("click", closeHistoryDrawer);

    const contextClearBtn = document.getElementById("context-clear-btn");
    if (contextClearBtn) contextClearBtn.addEventListener("click", clearArticleContext);

    const stopVoiceBannerBtn = document.getElementById("voice-stop-btn");
    if (stopVoiceBannerBtn) {
      stopVoiceBannerBtn.addEventListener("click", () => {
        stopSpeaking();
        stopListening();
        setVoiceState("idle");
      });
    }

    const form = document.getElementById("chat-input-form");
    if (form && chatInputEl) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = chatInputEl.value;
        chatInputEl.value = "";
        handleUserMessage(text);
      });
    }

    // Attach to any page buttons targeting chatbot
    document.querySelectorAll("[data-chatbot-preview]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openChatWindow();
      });
    });
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // Auto-boot on load
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectChatWidgetHTML);
  } else {
    injectChatWidgetHTML();
  }

  global.FRIDAY_CHATBOT = {
    open: openChatWindow,
    close: closeChatWindow,
    newChat: createNewConversation,
    setContext: setArticleContext,
    speak: speakText,
    stopSpeaking,
    startListening,
    stopListening,
    getVoiceState: () => voiceState,
    getVoiceGender: getVoiceGenderPreference,
    setVoiceGender: setVoiceGenderPreference,
    findBestMaleVoice,
    findBestFemaleVoice,
    loadConversations,
    saveConversations,
    getActiveConvo,
    switchConversation,
    renameConversation,
    deleteConversation,
    STORAGE_KEY: CHAT_STORAGE_KEY,
  };
})(window);
