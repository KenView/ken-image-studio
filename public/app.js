const form = document.querySelector("#generateForm");
const promptInput = document.querySelector("#prompt");
const imageInput = document.querySelector("#imageInput");
const uploadCard = document.querySelector("#uploadCard");
const pickImagesButton = document.querySelector("#pickImagesButton");
const clearImagesButton = document.querySelector("#clearImagesButton");
const referencePreview = document.querySelector("#referencePreview");
const referenceStrip = document.querySelector("#referenceStrip");
const generateButton = document.querySelector("#generateButton");
const statusPill = document.querySelector("#statusPill");
const modePill = document.querySelector("#modePill");
const notice = document.querySelector("#notice");
const emptyState = document.querySelector("#emptyState");
const loader = document.querySelector("#loader");
const resultGallery = document.querySelector("#resultGallery");
const downloadLink = document.querySelector("#downloadLink");
const metadata = document.querySelector("#metadata");
const modelName = document.querySelector("#modelName");
const resultMode = document.querySelector("#resultMode");
const remainingCount = document.querySelector("#remainingCount");
const expiresIn = document.querySelector("#expiresIn");
const historyList = document.querySelector("#historyList");
const historyEmpty = document.querySelector("#historyEmpty");
const clearHistoryButton = document.querySelector("#clearHistoryButton");
const languageButtons = document.querySelectorAll(".language-button");

let selectedFiles = [];
const HISTORY_KEY = "ken-image-studio-history";
const LANGUAGE_KEY = "ken-image-studio-language";
const MAX_HISTORY_ITEMS = 30;
const HISTORY_TTL_DAYS = 7;

const i18n = {
  zh: {
    createEyebrow: "Create Panel",
    createTitle: "创作控制台",
    promptLabel: "提示词",
    promptPlaceholder: "描述你想生成或修改的画面。上传参考图后，可以写：保留人物五官和衣服，把背景改成蓝色科技展厅。",
    uploadTitle: "参考图 / 原图",
    uploadHint: "PNG、JPG、WebP",
    chooseImage: "选择图片",
    referenceEyebrow: "Reference",
    referenceTitle: "参考图预览",
    clear: "清空",
    sizeLabel: "图片尺寸",
    qualityLabel: "图片质量",
    startGenerate: "开始生成",
    generating: "生成中",
    noticeDefault: "上传图片后会使用图片编辑/参考图生成；未上传图片时使用文本生成。结果默认 7 天后自动清理。",
    historyEyebrow: "History",
    historyTitle: "生成记录",
    emptyHistory: "暂无记录",
    resultEyebrow: "Result",
    resultTitle: "生成结果",
    downloadFirst: "下载首图",
    emptyResultTitle: "等待生成",
    emptyResultHint: "结果会显示在这里",
    generatingImage: "正在生成图像",
    modelLabel: "模型",
    modeLabel: "模式",
    remainingLabel: "剩余额度",
    retentionLabel: "保留时间",
    modeTextToImage: "Text to Image",
    modeImageEdit: "Image Edit",
    ready: "Ready",
    working: "Working",
    remove: "移除",
    delete: "删除",
    download: "下载",
    imageLabel: "Image",
    textGenerate: "文本生成",
    imageEdit: "图片编辑",
    perHour: "次 / 小时",
    hours: "小时",
    unnamed: "未命名生成",
    enterPrompt: "请输入图片描述。",
    skippedFiles: "部分文件被跳过：仅支持 PNG、JPG、WebP，单张不超过 50MB。",
    maxFiles: "最多保留前 16 张参考图。",
    referencesAdded: "参考图已添加。当前会使用图片编辑/参考图生成模式。",
    referencesCleared: "已清空参考图。当前会使用文本生成模式。",
    historyCleared: "历史记录已清空。",
    submittingEdit: "正在提交图片编辑任务。",
    submittingGenerate: "正在提交文本生成任务。",
    generateFailed: "图片生成失败。",
    generateDone: "生成完成。图片已临时保存到服务器。",
    restoredHistory: "已恢复历史记录。",
  },
  en: {
    createEyebrow: "Create Panel",
    createTitle: "Creation Panel",
    promptLabel: "Prompt",
    promptPlaceholder: "Describe the image you want to create or edit. After uploading a reference image, try: keep the subject, change the background to a blue tech showroom.",
    uploadTitle: "Reference / Source",
    uploadHint: "PNG, JPG, WebP",
    chooseImage: "Choose Image",
    referenceEyebrow: "Reference",
    referenceTitle: "Reference Preview",
    clear: "Clear",
    sizeLabel: "Image Size",
    qualityLabel: "Image Quality",
    startGenerate: "Generate",
    generating: "Generating",
    noticeDefault: "Upload an image to edit from a reference. Without an upload, text-to-image will be used. Results are kept for 7 days by default.",
    historyEyebrow: "History",
    historyTitle: "History",
    emptyHistory: "No history yet",
    resultEyebrow: "Result",
    resultTitle: "Generated Result",
    downloadFirst: "Download First",
    emptyResultTitle: "Ready",
    emptyResultHint: "Results will appear here",
    generatingImage: "Generating image",
    modelLabel: "Model",
    modeLabel: "Mode",
    remainingLabel: "Remaining",
    retentionLabel: "Retention",
    modeTextToImage: "Text to Image",
    modeImageEdit: "Image Edit",
    ready: "Ready",
    working: "Working",
    remove: "Remove",
    delete: "Delete",
    download: "Download",
    imageLabel: "Image",
    textGenerate: "Text to Image",
    imageEdit: "Image Edit",
    perHour: " / hour",
    hours: "hours",
    unnamed: "Untitled generation",
    enterPrompt: "Please enter a prompt.",
    skippedFiles: "Some files were skipped. Only PNG, JPG, and WebP are supported, up to 50MB each.",
    maxFiles: "Only the first 16 reference images are kept.",
    referencesAdded: "Reference images added. Image edit mode is now active.",
    referencesCleared: "Reference images cleared. Text-to-image mode is now active.",
    historyCleared: "History cleared.",
    submittingEdit: "Submitting image edit task.",
    submittingGenerate: "Submitting text-to-image task.",
    generateFailed: "Image generation failed.",
    generateDone: "Done. Images were temporarily saved on the server.",
    restoredHistory: "History item restored.",
  },
};

let currentLanguage = localStorage.getItem(LANGUAGE_KEY) || "zh";

function t(key) {
  return i18n[currentLanguage]?.[key] || i18n.zh[key] || key;
}

function applyLanguage() {
  document.documentElement.lang = currentLanguage === "en" ? "en" : "zh-CN";
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });
  languageButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.lang === currentLanguage);
  });
  notice.textContent = t("noticeDefault");
  updateMode();
  renderReferences();
  renderHistory();
}

function setBusy(isBusy) {
  generateButton.disabled = isBusy;
  generateButton.querySelector("span").textContent = isBusy ? t("generating") : t("startGenerate");
  statusPill.textContent = isBusy ? t("working") : t("ready");
  loader.classList.toggle("hidden", !isBusy);
  emptyState.classList.add("hidden");
  if (isBusy) {
    resultGallery.classList.add("hidden");
    downloadLink.classList.add("hidden");
  }
}

function showNotice(message, type = "") {
  notice.textContent = message;
  notice.className = `notice${type ? ` ${type}` : ""}`;
}

function updateMode() {
  const hasImages = selectedFiles.length > 0;
  modePill.textContent = hasImages ? t("modeImageEdit") : t("modeTextToImage");
}

function renderReferences() {
  referenceStrip.innerHTML = "";
  referencePreview.classList.toggle("hidden", selectedFiles.length === 0);

  selectedFiles.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "reference-item";

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = file.name;
    img.onload = () => URL.revokeObjectURL(img.src);

    const meta = document.createElement("div");
    meta.className = "reference-meta";
    meta.innerHTML = `<strong>${file.name}</strong><span>${(file.size / 1024 / 1024).toFixed(2)}MB</span>`;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = t("remove");
    remove.addEventListener("click", () => {
      selectedFiles.splice(index, 1);
      syncInputFiles();
      renderReferences();
      updateMode();
    });

    item.append(img, meta, remove);
    referenceStrip.appendChild(item);
  });
}

function syncInputFiles() {
  const transfer = new DataTransfer();
  selectedFiles.forEach((file) => transfer.items.add(file));
  imageInput.files = transfer.files;
}

function addFiles(files) {
  const nextFiles = [...selectedFiles, ...Array.from(files)];
  const validFiles = nextFiles.filter((file) => {
    const validType = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
    const validSize = file.size <= 50 * 1024 * 1024;
    return validType && validSize;
  });

  selectedFiles = validFiles.slice(0, 16);
  syncInputFiles();
  renderReferences();
  updateMode();

  if (nextFiles.length !== validFiles.length) {
    showNotice(t("skippedFiles"), "error");
  } else if (nextFiles.length > 16) {
    showNotice(t("maxFiles"), "error");
  } else if (selectedFiles.length) {
    showNotice(t("referencesAdded"));
  }
}

function buildRequestBody() {
  const data = new FormData(form);
  data.delete("images");
  selectedFiles.forEach((file) => data.append("images", file));
  return data;
}

function displayResultSet(images) {
  resultGallery.innerHTML = "";

  images.forEach((image, index) => {
    const card = document.createElement("article");
    card.className = "result-card";

    const img = document.createElement("img");
    img.src = `${image.url}?v=${Date.now()}`;
    img.alt = `生成图片 ${index + 1}`;

    const footer = document.createElement("div");
    footer.className = "result-card-footer";

    const label = document.createElement("span");
    label.textContent = `${t("imageLabel")} ${index + 1}`;

    const link = document.createElement("a");
    link.href = image.url;
    link.download = image.filename || `ken-image-${index + 1}.png`;
    link.textContent = t("download");

    footer.append(label, link);
    card.append(img, footer);
    resultGallery.appendChild(card);
  });

  emptyState.classList.add("hidden");
  resultGallery.classList.remove("hidden");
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
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
}

function cleanupHistory(history) {
  const cutoff = Date.now() - HISTORY_TTL_DAYS * 24 * 60 * 60 * 1000;
  const cleaned = history.filter((item) => item && item.createdAtMs >= cutoff);
  if (cleaned.length !== history.length) {
    writeHistory(cleaned);
  }
  return cleaned;
}

function formatHistoryTime(createdAtMs) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(createdAtMs));
}

function saveHistoryItem(result, images) {
  const record = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    prompt: promptInput.value.trim(),
    mode: result.mode || (selectedFiles.length ? "edit" : "generate"),
    size: document.querySelector("#size").value,
    quality: document.querySelector("#quality").value,
    model: result.model || "-",
    remaining: result.remaining,
    expiresInHours: result.expiresInHours || 168,
    images,
    createdAtMs: Date.now(),
  };

  const history = readHistory();
  writeHistory([record, ...history]);
  renderHistory();
}

function restoreHistoryItem(item) {
  if (!item || !Array.isArray(item.images) || !item.images.length) return;

  displayResultSet(item.images);
  downloadLink.href = item.images[0].url;
  downloadLink.download = item.images[0].filename || "ken-image.png";
  downloadLink.classList.remove("hidden");

  metadata.classList.remove("hidden");
  modelName.textContent = item.model || "-";
  resultMode.textContent = item.mode === "edit" ? "图片编辑" : "文本生成";
  remainingCount.textContent = typeof item.remaining === "number" ? `${item.remaining}${t("perHour")}` : "-";
  expiresIn.textContent = `${item.expiresInHours || 168} ${t("hours")}`;

  if (item.prompt) {
    promptInput.value = item.prompt;
  }
  showNotice(t("restoredHistory"), "success");
}

function deleteHistoryItem(id) {
  const history = readHistory().filter((item) => item.id !== id);
  writeHistory(history);
  renderHistory();
}

function renderHistory() {
  const history = readHistory();
  historyList.innerHTML = "";

  if (!history.length) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = t("emptyHistory");
    historyList.appendChild(empty);
    return;
  }

  history.forEach((item) => {
    const card = document.createElement("article");
    card.className = "history-item";

    const preview = document.createElement("button");
    preview.className = "history-preview";
    preview.type = "button";
    preview.addEventListener("click", () => restoreHistoryItem(item));

    const img = document.createElement("img");
    img.src = item.images?.[0]?.url || "";
    img.alt = "历史生成图";
    preview.appendChild(img);

    const body = document.createElement("button");
    body.className = "history-body";
    body.type = "button";
    body.addEventListener("click", () => restoreHistoryItem(item));

    const title = document.createElement("strong");
    title.textContent = item.prompt || t("unnamed");

    const meta = document.createElement("span");
    meta.textContent = `${formatHistoryTime(item.createdAtMs)} · ${
      item.mode === "edit" ? t("imageEdit") : t("textGenerate")
    }`;

    body.append(title, meta);

    const remove = document.createElement("button");
    remove.className = "history-remove";
    remove.type = "button";
    remove.textContent = t("delete");
    remove.addEventListener("click", () => deleteHistoryItem(item.id));

    card.append(preview, body, remove);
    historyList.appendChild(card);
  });
}

pickImagesButton.addEventListener("click", () => imageInput.click());

clearImagesButton.addEventListener("click", () => {
  selectedFiles = [];
  syncInputFiles();
  renderReferences();
  updateMode();
  showNotice(t("referencesCleared"));
});

clearHistoryButton.addEventListener("click", () => {
  writeHistory([]);
  renderHistory();
  showNotice(t("historyCleared"));
});

languageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentLanguage = button.dataset.lang;
    localStorage.setItem(LANGUAGE_KEY, currentLanguage);
    applyLanguage();
  });
});

imageInput.addEventListener("change", () => {
  addFiles(imageInput.files);
});

uploadCard.addEventListener("dragover", (event) => {
  event.preventDefault();
  uploadCard.classList.add("is-dragging");
});

uploadCard.addEventListener("dragleave", () => {
  uploadCard.classList.remove("is-dragging");
});

uploadCard.addEventListener("drop", (event) => {
  event.preventDefault();
  uploadCard.classList.remove("is-dragging");
  addFiles(event.dataTransfer.files);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!promptInput.value.trim()) {
    promptInput.focus();
    showNotice(t("enterPrompt"), "error");
    return;
  }

  setBusy(true);
  showNotice(selectedFiles.length ? t("submittingEdit") : t("submittingGenerate"));

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      body: buildRequestBody(),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || t("generateFailed"));
    }

    const images = Array.isArray(result.images) ? result.images : [{ url: result.imageUrl, filename: result.filename }];
    displayResultSet(images);

    const firstImage = images[0];
    downloadLink.href = firstImage.url;
    downloadLink.download = firstImage.filename || "ken-image.png";
    downloadLink.classList.remove("hidden");

    metadata.classList.remove("hidden");
    modelName.textContent = result.model || "-";
    resultMode.textContent = result.mode === "edit" ? t("imageEdit") : t("textGenerate");
    remainingCount.textContent =
      typeof result.remaining === "number" ? `${result.remaining}${t("perHour")}` : "-";
    expiresIn.textContent = `${result.expiresInHours || 168} ${t("hours")}`;

    showNotice(t("generateDone"), "success");
    saveHistoryItem(result, images);
  } catch (error) {
    emptyState.classList.remove("hidden");
    showNotice(error.message || t("generateFailed"), "error");
  } finally {
    setBusy(false);
    loader.classList.add("hidden");
  }
});

applyLanguage();
