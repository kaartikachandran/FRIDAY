/**
 * FRIDAY Stage 7 — Dedicated Conversation History Controller
 * Lists all conversations from localStorage, supports search/filter,
 * new chat, rename with modal dialog, delete with confirmation,
 * and opening conversations directly into the FRIDAY assistant.
 */

(function initChatHistoryPage() {
  const chatbotApi = window.FRIDAY_CHATBOT;
  const newsApi = window.FRIDAY_NEWS;

  if (newsApi) {
    newsApi.updateHeaderSavedCount();
  }

  let activeModalConvoId = null;
  let modalMode = null; // 'rename' | 'delete'

  const containerList = document.getElementById("conversations-list");
  const emptyState = document.getElementById("history-empty-state");
  const searchInput = document.getElementById("convo-search-input");
  const newChatBtn = document.getElementById("create-new-chat-btn");

  // Modal elements
  const modalOverlay = document.getElementById("stage7-modal-overlay");
  const modalTitle = document.getElementById("modal-dialog-title");
  const modalDesc = document.getElementById("modal-dialog-desc");
  const modalInputWrap = document.getElementById("modal-input-wrap");
  const modalInput = document.getElementById("modal-rename-input");
  const modalCancelBtn = document.getElementById("modal-cancel-btn");
  const modalConfirmBtn = document.getElementById("modal-confirm-btn");

  function getConversations() {
    if (chatbotApi && typeof chatbotApi.loadConversations === "function") {
      return chatbotApi.loadConversations();
    }
    try {
      const raw = localStorage.getItem("friday_stage5_chat_conversations");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function renderConversations(filterText = "") {
    if (!containerList) return;
    const allConvos = getConversations();
    const query = filterText.trim().toLowerCase();

    const filtered = allConvos.filter((c) => {
      if (!query) return true;
      const titleMatch = (c.title || "").toLowerCase().includes(query);
      const msgMatch = (c.messages || []).some((m) =>
        (m.text || "").toLowerCase().includes(query)
      );
      return titleMatch || msgMatch;
    });

    // Update conversation count indicator
    const totalCountEl = document.getElementById("convo-total-count");
    if (totalCountEl) totalCountEl.textContent = String(allConvos.length);

    containerList.innerHTML = "";

    if (filtered.length === 0) {
      if (emptyState) {
        emptyState.hidden = false;
        const emptyTitle = emptyState.querySelector(".stage7-empty-title");
        const emptyDesc = emptyState.querySelector(".stage7-empty-desc");
        if (query) {
          if (emptyTitle) emptyTitle.textContent = "No Matching Conversations";
          if (emptyDesc) emptyDesc.textContent = `No discussions found matching "${filterText}". Try a different search term.`;
        } else {
          if (emptyTitle) emptyTitle.textContent = "No Chat History Found";
          if (emptyDesc) emptyDesc.textContent = "Start a discussion with FRIDAY about artificial intelligence or chip architectures!";
        }
      }
      return;
    }

    if (emptyState) emptyState.hidden = true;

    filtered.forEach((convo) => {
      const card = document.createElement("article");
      card.className = "history-conversation-card";

      // Left Icon + Meta
      const left = document.createElement("div");
      left.className = "convo-card-left";

      const iconWrap = document.createElement("div");
      iconWrap.className = "convo-icon-bubble";
      iconWrap.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      `;

      const meta = document.createElement("div");
      meta.className = "convo-meta-wrap";

      const titleRow = document.createElement("div");
      titleRow.className = "convo-title-row";

      const title = document.createElement("h3");
      title.className = "convo-title-text";
      title.textContent = convo.title || "Untitled Conversation";

      const badge = document.createElement("span");
      badge.className = "convo-count-badge";
      const msgCount = (convo.messages || []).length;
      badge.textContent = `${msgCount} message${msgCount === 1 ? "" : "s"}`;

      titleRow.append(title, badge);

      const snippet = document.createElement("div");
      snippet.className = "convo-snippet-text";
      const lastMsg = (convo.messages || [])[convo.messages.length - 1];
      snippet.textContent = lastMsg
        ? `${lastMsg.sender === "bot" ? "FRIDAY: " : "You: "}${lastMsg.text.replace("[Demo Response] ", "")}`
        : "Conversation ready";

      const dateText = document.createElement("div");
      dateText.className = "convo-date-text";
      dateText.textContent = `Updated: ${convo.updatedAt || "Recently"}`;

      meta.append(titleRow, snippet, dateText);
      left.append(iconWrap, meta);

      // Right Action Buttons
      const actions = document.createElement("div");
      actions.className = "convo-actions-wrap";

      // Open / Continue Chat Button
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "btn btn-primary";
      openBtn.style.padding = "0.45rem 0.85rem";
      openBtn.style.fontSize = "0.85rem";
      openBtn.innerHTML = `
        <span>Open Chat</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="5" y1="12" x2="19" y2="12"></line>
          <polyline points="12 5 19 12 12 19"></polyline>
        </svg>
      `;
      openBtn.addEventListener("click", () => {
        if (chatbotApi) {
          chatbotApi.switchConversation(convo.id);
          chatbotApi.open();
        }
      });

      // Rename Button
      const renameBtn = document.createElement("button");
      renameBtn.type = "button";
      renameBtn.className = "btn btn-secondary";
      renameBtn.style.padding = "0.45rem 0.65rem";
      renameBtn.style.fontSize = "0.85rem";
      renameBtn.setAttribute("aria-label", `Rename conversation ${convo.title}`);
      renameBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
      `;
      renameBtn.addEventListener("click", () => openRenameModal(convo));

      // Delete Button
      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-secondary";
      deleteBtn.style.padding = "0.45rem 0.65rem";
      deleteBtn.style.fontSize = "0.85rem";
      deleteBtn.style.color = "#c53030";
      deleteBtn.setAttribute("aria-label", `Delete conversation ${convo.title}`);
      deleteBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      `;
      deleteBtn.addEventListener("click", () => openDeleteModal(convo));

      actions.append(openBtn, renameBtn, deleteBtn);
      card.append(left, actions);
      containerList.appendChild(card);
    });
  }

  // Modal Handlers
  function openRenameModal(convo) {
    activeModalConvoId = convo.id;
    modalMode = "rename";
    if (modalTitle) modalTitle.textContent = "Rename Conversation";
    if (modalDesc) modalDesc.textContent = "Enter a descriptive title for this discussion thread:";
    if (modalInputWrap) modalInputWrap.hidden = false;
    if (modalInput) {
      modalInput.value = convo.title || "";
      setTimeout(() => modalInput.focus(), 50);
    }
    if (modalConfirmBtn) {
      modalConfirmBtn.textContent = "Save Title";
      modalConfirmBtn.className = "btn btn-primary";
    }
    if (modalOverlay) modalOverlay.classList.add("is-open");
  }

  function openDeleteModal(convo) {
    activeModalConvoId = convo.id;
    modalMode = "delete";
    if (modalTitle) modalTitle.textContent = "Delete Conversation?";
    if (modalDesc) modalDesc.textContent = `Are you sure you want to delete "${convo.title}"? This conversation history cannot be recovered.`;
    if (modalInputWrap) modalInputWrap.hidden = true;
    if (modalConfirmBtn) {
      modalConfirmBtn.textContent = "Confirm Delete";
      modalConfirmBtn.className = "btn btn-primary";
      modalConfirmBtn.style.backgroundColor = "#c53030";
    }
    if (modalOverlay) modalOverlay.classList.add("is-open");
  }

  function closeModal() {
    activeModalConvoId = null;
    modalMode = null;
    if (modalOverlay) modalOverlay.classList.remove("is-open");
    if (modalConfirmBtn) {
      modalConfirmBtn.style.backgroundColor = "";
    }
  }

  function handleModalConfirm() {
    if (!activeModalConvoId) return;

    if (modalMode === "rename") {
      const newTitle = modalInput ? modalInput.value.trim() : "";
      if (newTitle && chatbotApi) {
        chatbotApi.renameConversation(activeModalConvoId, newTitle);
      }
    } else if (modalMode === "delete") {
      if (chatbotApi) {
        chatbotApi.deleteConversation(activeModalConvoId);
      }
    }

    closeModal();
    renderConversations(searchInput ? searchInput.value : "");
  }

  function wireEvents() {
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        renderConversations(e.target.value);
      });
    }

    if (newChatBtn) {
      newChatBtn.addEventListener("click", () => {
        if (chatbotApi) {
          chatbotApi.newChat();
          chatbotApi.open();
          renderConversations(searchInput ? searchInput.value : "");
        }
      });
    }

    if (modalCancelBtn) {
      modalCancelBtn.addEventListener("click", closeModal);
    }

    if (modalConfirmBtn) {
      modalConfirmBtn.addEventListener("click", handleModalConfirm);
    }

    if (modalInput) {
      modalInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleModalConfirm();
        } else if (e.key === "Escape") {
          closeModal();
        }
      });
    }

    if (modalOverlay) {
      modalOverlay.addEventListener("click", (e) => {
        if (e.target === modalOverlay) closeModal();
      });
    }
  }

  function init() {
    renderConversations();
    wireEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
