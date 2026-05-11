const HISTORY_KEY = "ken-image-studio-history";
const LANGUAGE_KEY = "ken-image-studio-language";
const PENDING_PROMPT_KEY = "ken-image-studio-pending-prompt";
const HISTORY_TTL_DAYS = 7;

const gallery = document.querySelector("#historyGallery");
const emptyState = document.querySelector("#historyEmptyState");
const clearHistoryButton = document.querySelector("#clearHistoryPageButton");
const modal = document.querySelector("#historyModal");
const modalBackdrop = document.querySelector("#historyModalBackdrop");
const modalCloseButton = document.querySelector("#historyModalCloseButton");
const modalImages = document.querySelector("#modalImages");
const modalTitle = document.querySelector("#modalHistoryTitle");
const modalStats = document.querySelector("#modalHistoryStats");
const modalDescription = document.querySelector("#modalHistoryDescription");
const modalModel = document.querySelector("#modalModel");
const modalMode = document.querySelector("#modalMode");
const modalSize = document.querySelector("#modalSize");
const modalQuality = document.querySelector("#modalQuality");
const modalPrompt = document.querySelector("#modalHistoryPrompt");
const copyPromptButton = document.querySelector("#copyHistoryPromptButton");
const reusePromptButton = document.querySelector("#reuseHistoryPromptButton");
const deleteItemButton = document.querySelector("#deleteHistoryItemButton");
const languageButtons = document.querySelectorAll(".language-button");

const copy = {
  zh: {
    eyebrow: "History Gallery",
    title: "生成历史",
    subtitle: "回看最近生成的图片、提示词和参数。点击记录查看大图详情，也可以复制提示词或带回创作台继续修改。",
    clearAll: "清空历史",
    emptyTitle: "暂无生成记录",
    emptyHint: "生成图片后，记录会出现在这里。",
    goCreate: "去创作",
    copyPrompt: "复制提示词",
    copied: "已复制",
    reusePrompt: "继续使用",
    deleteItem: "删除记录",
    imageCount: "张图片",
    textGenerate: "文生图",
    imageEdit: "图像编辑",
    untitled: "未命名生成",
    createdAt: "生成时间",
  },
  en: {
    eyebrow: "History Gallery",
    title: "Generation History",
    subtitle:
      "Review recent images, prompts, and settings. Open a record to inspect the result, copy the prompt, or send it back to the studio.",
    clearAll: "Clear History",
    emptyTitle: "No history yet",
    emptyHint: "Generated images will appear here.",
    goCreate: "Create",
    copyPrompt: "Copy prompt",
    copied: "Copied",
    reusePrompt: "Reuse prompt",
    deleteItem: "Delete record",
    imageCount: "images",
    textGenerate: "Text to Image",
    imageEdit: "Image Edit",
    untitled: "Untitled generation",
    createdAt: "Created",
  },
};

let currentLanguage = localStorage.getItem(LANGUAGE_KEY) || "zh";
let activeItem = null;

function t(key) {
  return copy[currentLanguage]?.[key] || copy.zh[key] || key;
}

function readHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const history = raw ? JSON.parse(raw) : [];
    return cleanupHistory(Array.isArray(history) ? history : []);
  } catch {
    return [];
  }
}

function writeHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function cleanupHistory(history) {
  const cutoff = Date.now() - HISTORY_TTL_DAYS * 24 * 60 * 60 * 1000;
  const cleaned = history.filter((item) => item && item.createdAtMs >= cutoff);
  if (cleaned.length !== history.length) {
    writeHistory(cleaned);
  }
  return cleaned;
}

function formatTime(createdAtMs) {
  const locale = currentLanguage === "en" ? "en-US" : "zh-CN";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(createdAtMs));
}

function modeLabel(mode) {
  return mode === "edit" ? t("imageEdit") : t("textGenerate");
}

function applyLanguage() {
  document.documentElement.lang = currentLanguage === "en" ? "en" : "zh-CN";
  document.querySelectorAll("[data-history-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.historyI18n);
  });
  languageButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.lang === currentLanguage);
  });
  copyPromptButton.textContent = t("copyPrompt");
  reusePromptButton.textContent = t("reusePrompt");
  deleteItemButton.textContent = t("deleteItem");
  renderHistory();
}

function renderHistory() {
  const history = readHistory();
  gallery.innerHTML = "";
  emptyState.classList.toggle("hidden", history.length > 0);
  gallery.classList.toggle("hidden", history.length === 0);
  clearHistoryButton.classList.toggle("hidden", history.length === 0);

  history.forEach((item) => {
    const firstImage = item.images?.[0];
    const card = document.createElement("button");
    card.className = "template-gallery-card history-gallery-card";
    card.type = "button";
    card.innerHTML = `
      <img src="${firstImage?.url || ""}" alt="${escapeHtml(item.prompt || t("untitled"))}" loading="lazy" />
      <span>${escapeHtml(modeLabel(item.mode))}</span>
      <strong>${escapeHtml(item.prompt || t("untitled"))}</strong>
      <small>${escapeHtml(formatTime(item.createdAtMs))} · ${item.images?.length || 0} ${escapeHtml(
        t("imageCount"),
      )}</small>
    `;
    card.addEventListener("click", () => openHistory(item));
    gallery.appendChild(card);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
    return entities[char];
  });
}

function openHistory(item) {
  activeItem = item;
  const images = Array.isArray(item.images) ? item.images : [];

  modalImages.innerHTML = "";
  images.forEach((image, index) => {
    const link = document.createElement("a");
    link.href = image.url;
    link.download = image.filename || `ken-image-${index + 1}.png`;
    link.innerHTML = `<img src="${image.url}" alt="Image ${index + 1}" />`;
    modalImages.appendChild(link);
  });

  modalTitle.textContent = item.prompt || t("untitled");
  modalStats.textContent = `${t("createdAt")} ${formatTime(item.createdAtMs)} · ${images.length} ${t("imageCount")}`;
  modalDescription.textContent = item.prompt || "";
  modalModel.textContent = item.model || "-";
  modalMode.textContent = modeLabel(item.mode);
  modalSize.textContent = item.size || "-";
  modalQuality.textContent = item.quality || "-";
  modalPrompt.textContent = item.prompt || "";
  copyPromptButton.textContent = t("copyPrompt");

  modal.classList.remove("hidden");
  document.body.classList.add("modal-open");
}

function closeModal() {
  modal.classList.add("hidden");
  document.body.classList.remove("modal-open");
  activeItem = null;
}

async function copyPrompt() {
  if (!activeItem) return;
  try {
    await navigator.clipboard.writeText(activeItem.prompt || "");
    copyPromptButton.textContent = t("copied");
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(modalPrompt);
    selection.removeAllRanges();
    selection.addRange(range);
    copyPromptButton.textContent = t("copied");
  }
}

function reusePrompt() {
  if (!activeItem) return;
  localStorage.setItem(PENDING_PROMPT_KEY, activeItem.prompt || "");
  window.location.href = "/#studio";
}

function deleteActiveItem() {
  if (!activeItem) return;
  const nextHistory = readHistory().filter((item) => item.id !== activeItem.id);
  writeHistory(nextHistory);
  closeModal();
  renderHistory();
}

clearHistoryButton.addEventListener("click", () => {
  writeHistory([]);
  renderHistory();
});

languageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentLanguage = button.dataset.lang;
    localStorage.setItem(LANGUAGE_KEY, currentLanguage);
    applyLanguage();
  });
});

copyPromptButton.addEventListener("click", copyPrompt);
reusePromptButton.addEventListener("click", reusePrompt);
deleteItemButton.addEventListener("click", deleteActiveItem);
modalCloseButton.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", closeModal);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.classList.contains("hidden")) {
    closeModal();
  }
});

applyLanguage();
