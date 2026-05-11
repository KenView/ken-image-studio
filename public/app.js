const form = document.querySelector("#generateForm");
const promptInput = document.querySelector("#prompt");
const imageInput = document.querySelector("#imageInput");
const uploadCard = document.querySelector("#uploadCard");
const pickImagesButton = document.querySelector("#pickImagesButton");
const clearImagesButton = document.querySelector("#clearImagesButton");
const referencePreview = document.querySelector("#referencePreview");
const referenceStrip = document.querySelector("#referenceStrip");
const generateButton = document.querySelector("#generateButton");
const notificationButton = document.querySelector("#notificationButton");
const notificationPopover = document.querySelector("#notificationPopover");
const notificationBackdrop = document.querySelector("#notificationBackdrop");
const notificationCloseButton = document.querySelector("#notificationCloseButton");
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
const clearHistoryButton = document.querySelector("#clearHistoryButton");
const languageButtons = document.querySelectorAll(".language-button");
const templateGrid = document.querySelector("#templateGrid");

let selectedFiles = [];
const HISTORY_KEY = "ken-image-studio-history";
const LANGUAGE_KEY = "ken-image-studio-language";
const PENDING_PROMPT_KEY = "ken-image-studio-pending-prompt";
const MAX_HISTORY_ITEMS = 30;
const HISTORY_TTL_DAYS = 7;

const i18n = {
  zh: {
    navStudio: "创作台",
    navTemplates: "提示模板",
    navHistory: "历史记录",
    sideCardLabel: "当前模式",
    heroTitle: "用 GPT Image 快速生成可用视觉",
    metricOneLabel: "生成方式",
    metricOneValue: "文生图 / 图生图",
    metricTwoLabel: "输出比例",
    metricThreeLabel: "工作流",
    metricThreeValue: "模板 + 参考图 + 历史",
    createEyebrow: "Create",
    createTitle: "创作参数",
    promptLabel: "提示词",
    promptPlaceholder:
      "描述你想生成或修改的画面。上传参考图后，可以写：保留主体姿态和服装，把背景改成蓝色科技展厅，增强商业海报质感。",
    templateEyebrow: "Templates",
    templateTitle: "常用模板",
    uploadTitle: "参考图 / 原图",
    uploadHint: "拖入图片或选择文件，支持 PNG、JPG、WebP",
    chooseImage: "选择图片",
    referenceEyebrow: "Reference",
    referenceTitle: "参考图预览",
    clear: "清空",
    sizeLabel: "图片尺寸",
    qualityLabel: "图片质量",
    startGenerate: "开始生成",
    generating: "生成中",
    noticeDefault:
      "上传图片后会自动进入图生图/编辑模式；未上传图片时使用文生图。生成结果默认临时保留 7 天。",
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
    modeTextToImage: "文生图",
    modeImageEdit: "图像编辑",
    ready: "Ready",
    working: "Working",
    remove: "移除",
    delete: "删除",
    download: "下载",
    imageLabel: "图片",
    textGenerate: "文生图",
    imageEdit: "图像编辑",
    perHour: " / 小时",
    hours: "小时",
    unnamed: "未命名生成",
    enterPrompt: "请输入图片描述。",
    skippedFiles: "部分文件已跳过：仅支持 PNG、JPG、WebP，单张不超过 50MB。",
    maxFiles: "最多保留前 16 张参考图。",
    referencesAdded: "参考图已添加，当前会使用图像编辑模式。",
    referencesCleared: "已清空参考图，当前会使用文生图模式。",
    historyCleared: "历史记录已清空。",
    submittingEdit: "正在提交图像编辑任务。",
    submittingGenerate: "正在提交文生图任务。",
    generateFailed: "图片生成失败。",
    generateDone: "生成完成。图片已临时保存到服务器。",
    restoredHistory: "已恢复历史记录。",
  },
  en: {
    navStudio: "Studio",
    navTemplates: "Templates",
    navHistory: "History",
    sideCardLabel: "Current mode",
    heroTitle: "Create production-ready visuals with GPT Image",
    metricOneLabel: "Modes",
    metricOneValue: "Text / Image edit",
    metricTwoLabel: "Ratios",
    metricThreeLabel: "Workflow",
    metricThreeValue: "Templates + References + History",
    createEyebrow: "Create",
    createTitle: "Generation Settings",
    promptLabel: "Prompt",
    promptPlaceholder:
      "Describe the image you want to create or edit. After uploading a reference, try: keep the subject and outfit, change the background to a blue tech showroom, make it feel like a polished ad poster.",
    templateEyebrow: "Templates",
    templateTitle: "Prompt Templates",
    uploadTitle: "Reference / Source",
    uploadHint: "Drop images here or choose files. PNG, JPG, and WebP are supported.",
    chooseImage: "Choose Image",
    referenceEyebrow: "Reference",
    referenceTitle: "Reference Preview",
    clear: "Clear",
    sizeLabel: "Image Size",
    qualityLabel: "Image Quality",
    startGenerate: "Generate",
    generating: "Generating",
    noticeDefault:
      "Upload an image to switch into image-edit mode. Without uploads, text-to-image is used. Results are kept temporarily for 7 days.",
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

const promptTemplates = {
  zh: [
    {
      title: "微缩电商广告",
      source: "Case 151",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/poster_case151/output.jpg",
      summary: "把产品放进微缩工地场景，适合护肤、香氛、饮品等电商主图。",
      prompt:
        "生成一张超写实微缩场景产品广告：一个高端产品瓶/罐作为巨大主体，放在圆形展示台上。周围有微缩工作人员、脚手架、吊车、工具箱和施工细节，仿佛他们正在精心打造这个产品。整体为干净棚拍光、浅色高级背景、细节丰富、商业摄影质感、微缩移轴效果。请保留清晰产品标签区域，画面适合电商主图。",
    },
    {
      title: "美食广告分镜",
      source: "Case 163",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/ecommerce_case163/output.jpg",
      summary: "先出食品英雄图，再生成 9 宫格广告镜头板。",
      prompt:
        "生成一组高级食品广告视觉：第一部分是一张电影感食品英雄图，主体放在深色石质台面上，强调诱人的质地、热气、酱汁光泽、浅景深和温暖侧光。第二部分生成 9 宫格广告分镜板，表现从食材出现、组装、特写到最终英雄镜头的完整过程，加入运动箭头、镜头推进感、蒸汽和少量专业标注。整体风格为高端食品商业广告，无品牌水印。",
    },
    {
      title: "奢华腕表广告",
      source: "Case 144",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/poster_case144/output.jpg",
      summary: "深色棚拍、金属高光、赛车感配色的高端产品广告。",
      prompt:
        "生成一张戏剧化奢侈腕表广告：深色摄影棚背景，主体是一只精钢计时腕表，以三分之四角度立在画面前景。表盘有细腻刻度、红色点缀、皮革表带和金属高光；旁边放一个高级礼盒或品牌包装作为陪衬。画面使用黑、炭灰、银色、赛车红和少量白色，强对比商业灯光，金属反光清晰，整体像高端汽车运动品牌广告。",
    },
    {
      title: "角色设定卡",
      source: "Case 2",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/character_case2/output.jpg",
      summary: "把角色整理成官方设定资料卡，含三视图、表情和色板。",
      prompt:
        "基于角色描述或参考图，制作一张专业角色设定资料卡。画面包含正面、侧面、背面三视图，多个面部表情变化，服装与装备细节拆解，主色板和简短世界观说明。使用清晰排版、白色或浅色背景、概念艺术风格，高分辨率，适合作为角色设计交付稿。",
    },
    {
      title: "霓虹 UI 系统",
      source: "Case 38",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/ui_case38/output.jpg",
      summary: "一张图生成网页、移动端、卡片、按钮和控件规范。",
      prompt:
        "生成一套未来都市风格 UI 设计系统，灵感来自赛博朋克城市夜景。画面需要包含网页 Dashboard、移动端界面、卡片、按钮、表单控件、图标与配色规范。使用霓虹灯、玻璃反射、高对比光影，配色以蓝绿、紫、粉色霓虹为主，整体科技感强、层次清晰、适合产品视觉提案。",
    },
    {
      title: "食物博物剖面",
      source: "Case 68",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/case_case112/output.jpg",
      summary: "把食物做成黑丝绒背景上的科学摄影剖面图。",
      prompt:
        "生成一张博物学风格食物剖面海报：选择一种食物，一半保持完整外观，一半剖开至核心，展示真实内部结构和材质。背景为纯黑丝绒，使用戏剧化标本照明，像科学摄影与古典油画结合。添加贴近结构边缘的手写感标注、左上角主标题和短副标题。整体写实、细节极致、非卡通、非简化图解。",
    },
  ],
  en: [
    {
      title: "Miniature Product Ad",
      source: "Case 151",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/poster_case151/output.jpg",
      summary: "A product hero scene built like a tiny construction site.",
      prompt:
        "Create a hyper-realistic miniature product advertisement: an oversized premium bottle or package on a circular display platform, surrounded by tiny workers, scaffolding, cranes, tools, cones, and workshop details as if they are crafting the product. Use clean studio lighting, a refined pale background, rich miniature details, commercial photography polish, and a tilt-shift diorama feel. Keep a readable label area for the product.",
    },
    {
      title: "Food Ad Storyboard",
      source: "Case 163",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/ecommerce_case163/output.jpg",
      summary: "A cinematic food hero shot plus a 9-panel ad storyboard.",
      prompt:
        "Create a premium food advertising visual: first, a cinematic hero shot of the food on a dark stone surface with glossy texture, steam, sauce highlights, shallow depth of field, and warm side light. Then create a 9-panel commercial storyboard showing ingredients arriving, assembly, close-ups, motion arrows, camera push-ins, steam, and the final macro hero shot. Keep it polished, appetizing, and watermark-free.",
    },
    {
      title: "Luxury Watch Ad",
      source: "Case 144",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/poster_case144/output.jpg",
      summary: "Dark studio lighting, metal highlights, and motorsport color cues.",
      prompt:
        "Create a dramatic luxury wristwatch advertisement in a dark studio. Show a stainless-steel chronograph watch standing upright at a three-quarter angle, with refined markers, red accents, leather strap stitching, and crisp metal reflections. Place a premium presentation box nearby. Use black, charcoal, silver, racing red, and a touch of white. Lighting should feel high contrast, polished, and suitable for a luxury automotive campaign.",
    },
    {
      title: "Character Sheet",
      source: "Case 2",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/character_case2/output.jpg",
      summary: "A professional reference sheet with turnarounds, expressions, and palette.",
      prompt:
        "Based on a character description or reference image, create a professional character reference sheet. Include front, side, and back views, several facial expressions, clothing and equipment breakdowns, a color palette, and a short world-building note. Use an organized layout, light background, high-resolution concept art styling, and clear production-ready presentation.",
    },
    {
      title: "Neon UI System",
      source: "Case 38",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/ui_case38/output.jpg",
      summary: "A full UI design system board with web, mobile, cards, and controls.",
      prompt:
        "Create a futuristic city-inspired UI design system. Include a web dashboard, mobile screens, cards, buttons, form controls, icons, and a color/style guide. Use neon lighting, glass reflections, high-contrast shadows, and a palette of blue-green, purple, and pink neon. Make it layered, sharp, technical, and suitable for a product design pitch board.",
    },
    {
      title: "Food Specimen Cutaway",
      source: "Case 68",
      image:
        "https://raw.githubusercontent.com/EvoLinkAI/awesome-gpt-image-2-API-and-Prompts/main/images/case_case112/output.jpg",
      summary: "A museum-like scientific food cross-section on black velvet.",
      prompt:
        "Create a naturalist-style food cross-section poster. Choose one food item: one half remains intact, while the other half is cut open to reveal realistic internal structure and material texture. Place it on a pure black velvet background with dramatic specimen lighting, blending scientific photography and classical painting. Add handwritten annotations close to the structure, a title in the upper-left corner, and a short subtitle. Keep it realistic, detailed, and non-cartoon.",
    },
  ],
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

function renderTemplates() {
  if (!templateGrid) return;
  templateGrid.innerHTML = "";
  promptTemplates[currentLanguage].forEach((template) => {
    const button = document.createElement("button");
    button.className = "template-card";
    button.type = "button";
    button.innerHTML = `
      <img src="${template.image}" alt="${escapeHtml(template.title)}" loading="lazy" />
      <span class="template-source">${escapeHtml(template.source)}</span>
      <strong>${escapeHtml(template.title)}</strong>
      <small>${escapeHtml(template.summary)}</small>
      <em>${escapeHtml(template.prompt)}</em>
    `;
    button.addEventListener("click", () => {
      promptInput.value = template.prompt;
      promptInput.focus();
      showNotice(`${template.title} ${currentLanguage === "zh" ? "模板已填入提示词。" : "template loaded."}`);
    });
    templateGrid.appendChild(button);
  });
}

function setBusy(isBusy) {
  generateButton.disabled = isBusy;
  generateButton.querySelector("span").textContent = isBusy ? t("generating") : t("startGenerate");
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
    meta.innerHTML = `<strong>${escapeHtml(file.name)}</strong><span>${(file.size / 1024 / 1024).toFixed(
      2,
    )}MB</span>`;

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

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
    return entities[char];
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
    img.alt = `${t("imageLabel")} ${index + 1}`;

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
  const locale = currentLanguage === "en" ? "en-US" : "zh-CN";
  return new Intl.DateTimeFormat(locale, {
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
  resultMode.textContent = item.mode === "edit" ? t("imageEdit") : t("textGenerate");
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
  if (!historyList) return;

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
    img.alt = t("historyTitle");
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

if (clearHistoryButton) {
  clearHistoryButton.addEventListener("click", () => {
    writeHistory([]);
    renderHistory();
    showNotice(t("historyCleared"));
  });
}

function openNotifications() {
  notificationPopover?.classList.remove("hidden");
  document.body.classList.add("modal-open");
}

function closeNotifications() {
  notificationPopover?.classList.add("hidden");
  document.body.classList.remove("modal-open");
}

notificationButton?.addEventListener("click", openNotifications);
notificationBackdrop?.addEventListener("click", closeNotifications);
notificationCloseButton?.addEventListener("click", closeNotifications);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !notificationPopover?.classList.contains("hidden")) {
    closeNotifications();
  }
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

const pendingPrompt = localStorage.getItem(PENDING_PROMPT_KEY);
if (pendingPrompt) {
  promptInput.value = pendingPrompt;
  localStorage.removeItem(PENDING_PROMPT_KEY);
  showNotice(currentLanguage === "zh" ? "模板提示词已填入，可以直接生成。" : "Template prompt loaded. You can generate now.");
}
