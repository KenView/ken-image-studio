const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const GENERATED_DIR = path.join(PUBLIC_DIR, "generated");

loadEnvFile(path.join(ROOT, ".env"));

const PORT = Number(process.env.PORT || 3000);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(
  /\/+$/,
  "",
);
const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1.5";
const IMAGE_GENERATION_PATH = process.env.IMAGE_GENERATION_PATH || "/images/generations";
const IMAGE_EDIT_PATH = process.env.IMAGE_EDIT_PATH || "/images";
const IMAGE_EDIT_FIELD_NAME = process.env.IMAGE_EDIT_FIELD_NAME || "image";
const RATE_LIMIT_PER_HOUR = Number(process.env.RATE_LIMIT_PER_HOUR || 10);
const IMAGE_TTL_HOURS = Number(process.env.IMAGE_TTL_HOURS || 24);
const MAX_PROMPT_LENGTH = Number(process.env.MAX_PROMPT_LENGTH || 32000);
const MAX_UPLOAD_IMAGES = Number(process.env.MAX_UPLOAD_IMAGES || 16);
const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 50 * 1024 * 1024);
const MAX_REQUEST_BYTES = Number(process.env.MAX_REQUEST_BYTES || 120 * 1024 * 1024);
const API_TIMEOUT_MS = Number(process.env.API_TIMEOUT_MS || 120000);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const ALLOWED_UPLOAD_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);
const rateBuckets = new Map();

fs.mkdirSync(GENERATED_DIR, { recursive: true });

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) continue;

    const key = trimmed.slice(0, equalsIndex).trim();
    let value = trimmed.slice(equalsIndex + 1).trim();

    if (!key || process.env[key] !== undefined) continue;

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(body);
}

function readBuffer(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("请求体过大，请减少上传图片数量或压缩图片。"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress || "unknown";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const current = rateBuckets.get(ip);

  if (!current || now > current.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + hour });
    return { allowed: true, remaining: Math.max(RATE_LIMIT_PER_HOUR - 1, 0) };
  }

  if (current.count >= RATE_LIMIT_PER_HOUR) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((current.resetAt - now) / 1000),
    };
  }

  current.count += 1;
  return { allowed: true, remaining: Math.max(RATE_LIMIT_PER_HOUR - current.count, 0) };
}

function parseContentDisposition(value) {
  const result = {};
  for (const part of value.split(";")) {
    const [rawKey, ...rawValue] = part.trim().split("=");
    if (!rawKey || !rawValue.length) continue;
    result[rawKey] = rawValue.join("=").replace(/^"|"$/g, "");
  }
  return result;
}

function parseMultipart(req, body) {
  const contentType = req.headers["content-type"] || "";
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundaryMatch) {
    throw new Error("上传请求缺少 multipart boundary。");
  }

  const boundary = Buffer.from(`--${boundaryMatch[1] || boundaryMatch[2]}`);
  const fields = {};
  const files = [];
  let start = body.indexOf(boundary);

  while (start !== -1) {
    start += boundary.length;
    if (body.slice(start, start + 2).toString() === "--") break;
    if (body.slice(start, start + 2).toString() === "\r\n") start += 2;

    const next = body.indexOf(boundary, start);
    if (next === -1) break;

    const part = body.slice(start, next - 2);
    const headerEnd = part.indexOf(Buffer.from("\r\n\r\n"));
    if (headerEnd === -1) {
      start = next;
      continue;
    }

    const rawHeaders = part.slice(0, headerEnd).toString("utf8");
    const content = part.slice(headerEnd + 4);
    const headers = {};
    for (const headerLine of rawHeaders.split("\r\n")) {
      const colon = headerLine.indexOf(":");
      if (colon === -1) continue;
      headers[headerLine.slice(0, colon).toLowerCase()] = headerLine.slice(colon + 1).trim();
    }

    const disposition = parseContentDisposition(headers["content-disposition"] || "");
    if (disposition.filename) {
      files.push({
        name: disposition.name || "images",
        filename: path.basename(disposition.filename),
        contentType: headers["content-type"] || "application/octet-stream",
        buffer: content,
      });
    } else if (disposition.name) {
      fields[disposition.name] = content.toString("utf8");
    }

    start = next;
  }

  return { fields, files };
}

async function parseRequestInput(req) {
  const contentType = req.headers["content-type"] || "";
  const body = await readBuffer(req, MAX_REQUEST_BYTES);

  if (contentType.includes("multipart/form-data")) {
    const { fields, files } = parseMultipart(req, body);
    return { raw: fields, files: files.filter((file) => file.buffer.length > 0) };
  }

  if (contentType.includes("application/json")) {
    const raw = JSON.parse(body.toString("utf8") || "{}");
    return { raw, files: [] };
  }

  throw new Error("请求格式无效，请使用 JSON 或 multipart/form-data。");
}

function normalizeGenerationInput(raw, files) {
  const prompt = String(raw.prompt || "").trim();
  const size = String(raw.size || "1024x1024");
  const quality = String(raw.quality || "high");
  const outputFormat = String(raw.outputFormat || "png");
  const background = String(raw.background || "auto");
  const inputFidelity = String(raw.inputFidelity || "high");
  const moderation = String(raw.moderation || "auto");
  const imageCount = Number(raw.imageCount || 1);
  const outputCompression = Number(raw.outputCompression || 100);

  const allowedSizes = new Set(["auto", "1024x1024", "1024x1536", "1536x1024"]);
  const allowedQualities = new Set(["auto", "low", "medium", "high"]);
  const allowedFormats = new Set(["png", "jpeg", "webp"]);
  const allowedBackgrounds = new Set(["auto", "opaque", "transparent"]);
  const allowedFidelity = new Set(["low", "high"]);
  const allowedModeration = new Set(["auto", "low"]);

  if (!prompt) {
    throw new Error("请输入图片描述。");
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new Error(`图片描述不能超过 ${MAX_PROMPT_LENGTH} 个字符。`);
  }
  if (!allowedSizes.has(size)) {
    throw new Error("图片尺寸参数无效。");
  }
  if (!allowedQualities.has(quality)) {
    throw new Error("图片质量参数无效。");
  }
  if (!allowedFormats.has(outputFormat)) {
    throw new Error("图片格式参数无效。");
  }
  if (!allowedBackgrounds.has(background)) {
    throw new Error("背景参数无效。");
  }
  if (!allowedFidelity.has(inputFidelity)) {
    throw new Error("参考图保真度参数无效。");
  }
  if (!allowedModeration.has(moderation)) {
    throw new Error("内容审核参数无效。");
  }
  if (background === "transparent" && outputFormat === "jpeg") {
    throw new Error("透明背景需要使用 PNG 或 WebP 格式。");
  }
  if (!Number.isInteger(imageCount) || imageCount < 1 || imageCount > 4) {
    throw new Error("单次生成数量必须在 1 到 4 之间。");
  }
  if (!Number.isInteger(outputCompression) || outputCompression < 0 || outputCompression > 100) {
    throw new Error("输出压缩参数必须在 0 到 100 之间。");
  }

  if (files.length > MAX_UPLOAD_IMAGES) {
    throw new Error(`最多只能上传 ${MAX_UPLOAD_IMAGES} 张参考图。`);
  }

  for (const file of files) {
    const type = file.contentType.toLowerCase();
    if (!ALLOWED_UPLOAD_TYPES.has(type)) {
      throw new Error("参考图仅支持 PNG、JPG、JPEG 或 WebP。");
    }
    if (file.buffer.length > MAX_UPLOAD_BYTES) {
      throw new Error(`单张参考图不能超过 ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)}MB。`);
    }
  }

  return {
    prompt,
    size,
    quality,
    outputFormat,
    background,
    inputFidelity,
    moderation,
    imageCount,
    outputCompression,
  };
}

function addImageOptionsToForm(form, input) {
  form.append("model", IMAGE_MODEL);
  form.append("prompt", input.prompt);
  form.append("size", input.size);
  form.append("quality", input.quality);
  form.append("output_format", input.outputFormat);
  form.append("background", input.background);
  form.append("moderation", input.moderation);

  if (input.outputFormat === "jpeg" || input.outputFormat === "webp") {
    form.append("output_compression", String(input.outputCompression));
  }
}

function generationPayload(input) {
  const payload = {
    model: IMAGE_MODEL,
    prompt: input.prompt,
    response_format: "b64_json",
    size: input.size,
    quality: input.quality,
    n: input.imageCount,
    output_format: input.outputFormat,
    background: input.background,
    moderation: input.moderation,
  };

  if (input.outputFormat === "jpeg" || input.outputFormat === "webp") {
    payload.output_compression = input.outputCompression;
  }

  return payload;
}

async function callOpenAI(endpoint, options) {
  let response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    response = await fetch(endpoint, {
      ...options,
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${OPENAI_API_KEY}`,
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(`图片 API 请求超时，请检查中转站是否可用，或稍后再试。`);
    }
    throw new Error(`无法连接图片 API 服务：${error.message || "fetch failed"}`);
  } finally {
    clearTimeout(timeout);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      payload?.error?.message ||
      payload?.message ||
      `OpenAI API request failed with status ${response.status}.`;
    if (/insufficient\s+balance/i.test(message)) {
      throw new Error("中转站余额不足，请先到 xlabapi 后台充值或检查 gpt-image 分组额度。");
    }
    if (/upstream service temporarily unavailable/i.test(message)) {
      throw new Error(
        "中转站图片编辑上游暂时不可用，或当前 Key/分组不支持上传改图接口。请稍后再试，或向 xlabapi 确认是否支持 /v1/images/edits。",
      );
    }
    throw new Error(message);
  }

  return payload;
}

async function generateImage(input) {
  return callOpenAI(`${OPENAI_BASE_URL}${IMAGE_GENERATION_PATH}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(generationPayload(input)),
  });
}

async function editImage(input, files) {
  const form = new FormData();
  addImageOptionsToForm(form, input);

  for (const file of files) {
    const blob = new Blob([file.buffer], { type: file.contentType });
    form.append(IMAGE_EDIT_FIELD_NAME, blob, file.filename || "reference.png");
  }

  return callOpenAI(`${OPENAI_BASE_URL}${IMAGE_EDIT_PATH}`, {
    method: "POST",
    body: form,
  });
}

function saveImage(base64Data, format) {
  const extension = format === "jpeg" ? "jpg" : format;
  const filename = `${new Date().toISOString().replace(/[:.]/g, "-")}-${crypto
    .randomBytes(6)
    .toString("hex")}.${extension}`;
  const target = path.join(GENERATED_DIR, filename);

  fs.writeFileSync(target, Buffer.from(base64Data, "base64"));

  return {
    filename,
    url: `/generated/${filename}`,
  };
}

function cleanupExpiredImages() {
  const ttlMs = IMAGE_TTL_HOURS * 60 * 60 * 1000;
  const cutoff = Date.now() - ttlMs;

  for (const entry of fs.readdirSync(GENERATED_DIR, { withFileTypes: true })) {
    if (!entry.isFile()) continue;

    const filePath = path.join(GENERATED_DIR, entry.name);
    const stats = fs.statSync(filePath);
    if (stats.mtimeMs < cutoff) {
      fs.rmSync(filePath, { force: true });
    }
  }
}

function normalizeOpenAIImages(payload, outputFormat) {
  const data = Array.isArray(payload?.data) ? payload.data : [];
  const images = data
    .map((item) => item?.b64_json)
    .filter(Boolean)
    .map((b64) => saveImage(b64, outputFormat));

  if (!images.length) {
    throw new Error("OpenAI API 没有返回图片数据。");
  }

  return images;
}

async function handleGenerate(req, res) {
  if (!OPENAI_API_KEY) {
    json(res, 500, {
      error: "服务器还没有配置 OPENAI_API_KEY。",
    });
    return;
  }

  const limit = checkRateLimit(clientIp(req));
  if (!limit.allowed) {
    res.writeHead(429, {
      "content-type": "application/json; charset=utf-8",
      "retry-after": String(limit.retryAfterSeconds),
      "cache-control": "no-store",
    });
    res.end(
      JSON.stringify({
        error: `请求太频繁，请 ${Math.ceil(limit.retryAfterSeconds / 60)} 分钟后再试。`,
      }),
    );
    return;
  }

  try {
    const { raw, files } = await parseRequestInput(req);
    const input = normalizeGenerationInput(raw, files);
    const mode = files.length ? "edit" : "generate";
    const payload = mode === "edit" ? await editImage(input, files) : await generateImage(input);
    const images = normalizeOpenAIImages(payload, input.outputFormat);

    json(res, 200, {
      mode,
      images,
      imageUrl: images[0].url,
      filename: images[0].filename,
      model: IMAGE_MODEL,
      uploadedImages: files.length,
      remaining: limit.remaining,
      expiresInHours: IMAGE_TTL_HOURS,
      usage: payload.usage || payload.data?.[0]?.usage || null,
      revisedPrompt: payload.data?.[0]?.revised_prompt || null,
    });
  } catch (error) {
    json(res, 400, {
      error: error.message || "图片生成失败。",
    });
  }
}

function serveStatic(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);
  const cleanPath = decodeURIComponent(requestUrl.pathname);
  const requestedPath = cleanPath === "/" ? "/index.html" : cleanPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, requestedPath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const cacheControl = requestedPath.startsWith("/generated/")
      ? "public, max-age=86400"
      : "no-cache";

    res.writeHead(200, {
      "content-type": contentType,
      "cache-control": cacheControl,
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "POST" && requestUrl.pathname === "/api/generate") {
    handleGenerate(req, res);
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    serveStatic(req, res);
    return;
  }

  json(res, 405, { error: "Method not allowed." });
});

cleanupExpiredImages();
setInterval(cleanupExpiredImages, 60 * 60 * 1000).unref();

server.listen(PORT, () => {
  console.log(`Ken Image Studio is running at http://localhost:${PORT}`);
});
