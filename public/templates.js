const LANGUAGE_KEY = "ken-image-studio-language";
const PENDING_PROMPT_KEY = "ken-image-studio-pending-prompt";

const gallery = document.querySelector("#templateGallery");
const modal = document.querySelector("#templateModal");
const modalImage = document.querySelector("#modalImage");
const modalTitle = document.querySelector("#modalTitle");
const modalStats = document.querySelector("#modalStats");
const modalDescription = document.querySelector("#modalDescription");
const modalSource = document.querySelector("#modalSource");
const modalAuthor = document.querySelector("#modalAuthor");
const modalLanguage = document.querySelector("#modalLanguage");
const modalTags = document.querySelector("#modalTags");
const modalPrompt = document.querySelector("#modalPrompt");
const copyPromptButton = document.querySelector("#copyPromptButton");
const usePromptButton = document.querySelector("#usePromptButton");
const modalCloseButton = document.querySelector("#modalCloseButton");
const modalBackdrop = document.querySelector("#modalBackdrop");
const languageButtons = document.querySelectorAll(".language-button");

const copy = {
  zh: {
    eyebrow: "Prompt Gallery",
    title: "提示词模板库",
    subtitle:
      "从真实 GPT Image 2 案例中整理出可复用模板。点击任意卡片查看大图、完整 prompt，并复制或直接带回创作台。",
    views: "views",
    likes: "likes",
    copied: "已复制",
    copyPrompt: "复制提示词",
    usePrompt: "使用提示词",
  },
  en: {
    eyebrow: "Prompt Gallery",
    title: "Prompt Template Gallery",
    subtitle:
      "Reusable templates adapted from real GPT Image 2 cases. Open a card to preview the image, read the full prompt, copy it, or send it back to the studio.",
    views: "views",
    likes: "likes",
    copied: "Copied",
    copyPrompt: "Copy prompt",
    usePrompt: "Use prompt",
  },
};

let currentLanguage = localStorage.getItem(LANGUAGE_KEY) || "zh";
let activeTemplate = null;

function t(key) {
  return copy[currentLanguage]?.[key] || copy.zh[key] || key;
}

function templates() {
  return window.KEN_TEMPLATE_GROUPS?.[currentLanguage] || window.KEN_TEMPLATE_GROUPS.zh;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
    return entities[char];
  });
}

function applyLanguage() {
  document.documentElement.lang = currentLanguage === "en" ? "en" : "zh-CN";
  document.querySelectorAll("[data-template-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.templateI18n);
  });
  languageButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.lang === currentLanguage);
  });
  copyPromptButton.textContent = t("copyPrompt");
  usePromptButton.textContent = t("usePrompt");
  renderGallery();
}

function renderGallery() {
  gallery.innerHTML = "";
  templates().forEach((item) => {
    const card = document.createElement("button");
    card.className = "template-gallery-card";
    card.type = "button";
    card.innerHTML = `
      <img src="${item.image}" alt="${escapeHtml(item.title)}" loading="lazy" />
      <span>${escapeHtml(item.author)}</span>
      <strong>${escapeHtml(item.title)}</strong>
      <small>${escapeHtml(item.description)}</small>
    `;
    card.addEventListener("click", () => openTemplate(item));
    gallery.appendChild(card);
  });
}

function openTemplate(item) {
  activeTemplate = item;
  modalImage.src = item.image;
  modalImage.alt = item.title;
  modalTitle.textContent = item.title;
  modalStats.textContent = `${item.views} ${t("views")}  ${item.likes} ${t("likes")}`;
  modalDescription.textContent = item.description;
  modalSource.textContent = item.source;
  modalAuthor.textContent = item.author;
  modalLanguage.textContent = item.language;
  modalPrompt.textContent = item.prompt;
  modalTags.innerHTML = "";
  item.tags.forEach((tag) => {
    const pill = document.createElement("span");
    pill.textContent = tag;
    modalTags.appendChild(pill);
  });
  copyPromptButton.textContent = t("copyPrompt");
  modal.classList.remove("hidden");
  document.body.classList.add("modal-open");
}

function closeModal() {
  modal.classList.add("hidden");
  document.body.classList.remove("modal-open");
  activeTemplate = null;
}

async function copyPrompt() {
  if (!activeTemplate) return;
  try {
    await navigator.clipboard.writeText(activeTemplate.prompt);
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

function usePrompt() {
  if (!activeTemplate) return;
  localStorage.setItem(PENDING_PROMPT_KEY, activeTemplate.prompt);
  window.location.href = "/#studio";
}

languageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentLanguage = button.dataset.lang;
    localStorage.setItem(LANGUAGE_KEY, currentLanguage);
    applyLanguage();
  });
});

copyPromptButton.addEventListener("click", copyPrompt);
usePromptButton.addEventListener("click", usePrompt);
modalCloseButton.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", closeModal);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.classList.contains("hidden")) {
    closeModal();
  }
});

applyLanguage();
