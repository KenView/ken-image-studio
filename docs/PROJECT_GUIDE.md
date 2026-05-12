# Ken Image Studio 项目介绍与开发文档

## 1. 项目概览

`Ken Image Studio` 是一个轻量级、免登录的图片生成 Web 应用。它把浏览器端的创作界面和服务端的图片 API 代理封装在同一个 Node.js 项目里，适合部署成一个独立站点。

项目支持两类核心工作流：

1. **文生图**
   - 用户输入 prompt。
   - 前端提交表单。
   - 后端转发到图片生成接口。
   - 返回图片并临时保存到本地静态目录。

2. **图像编辑 / 参考图生图**
   - 用户上传 1 到 16 张参考图。
   - 前端自动切换为“编辑模式”。
   - 后端以 `multipart/form-data` 调用图片编辑接口。
   - 返回编辑结果并写入本地生成目录。

除了生成主流程，项目还提供：

- 多语言切换，中英文共用一套页面逻辑。
- 模板库页面，支持查看模板、复制 prompt、回填到首页。
- 历史记录页面，基于浏览器 `localStorage` 展示最近生成任务。
- 本地临时文件清理。
- 基于 IP 的小时级请求限流。
- Docker 运行方式。

---

## 2. 技术栈与设计取向

### 2.1 技术栈

| 层级 | 方案 |
| --- | --- |
| 服务端 | Node.js 原生 `http` 模块 |
| 文件与路径 | `fs`、`path` |
| 加密随机文件名 | `crypto` |
| 网络请求 | Node 20+ 内置 `fetch` |
| 表单转发 | Node 20+ 内置 `FormData`、`Blob` |
| 前端 | 原生 HTML / CSS / JavaScript |
| 数据持久化 | 服务器本地文件 + 浏览器 `localStorage` |
| 部署 | 直接运行 Node 或 Docker Compose |

### 2.2 设计取向

这个项目不是“框架型工程”，而是一个**低依赖、单服务、易迁移**的完整应用：

- 没有数据库。
- 没有前端构建链。
- 没有 npm 第三方依赖。
- 后端与静态资源由同一个进程托管。
- 用环境变量适配不同图片服务提供方。

这种结构的优点是：

- 部署简单。
- 代码量小，理解成本低。
- 便于快速改版与私有化运行。

代价是：

- 服务端能力偏“手写”。
- 扩展性、可测试性和高并发能力有限。
- 文件、限流、历史记录都不是分布式设计。

---

## 3. 目录结构

```text
Ken GPT-Image Web/
├─ .env.example
├─ Dockerfile
├─ docker-compose.yml
├─ package.json
├─ README.md
├─ server.js
├─ docs/
│  └─ PROJECT_GUIDE.md
└─ public/
   ├─ index.html
   ├─ app.js
   ├─ history.html
   ├─ history.js
   ├─ templates.html
   ├─ templates.js
   ├─ templates-data.js
   ├─ styles.css
   ├─ ken-logo.jpg
   └─ template-images/
```

运行后服务端还会创建：

```text
public/generated/
```

这个目录用于存放 API 返回并落盘的图片结果。

---

## 4. 总体架构

```mermaid
flowchart LR
  U["浏览器用户"] --> FE["public/*.html + *.js"]
  FE --> API["POST /api/generate"]
  API --> SRV["server.js"]
  SRV --> IMG["图片 API 服务"]
  IMG --> SRV
  SRV --> FILE["public/generated"]
  SRV --> FE
  FE --> LS["localStorage 历史记录 / 语言 / 待回填 prompt"]
```

核心特点：

- 浏览器只和本项目后端通信，不直接暴露 API Key。
- 服务端统一处理生成、编辑、限流、存储、错误转换。
- 模板和历史页面不依赖额外接口，全部由静态资源与本地存储驱动。

---

## 5. 启动与部署

### 5.1 本地启动

项目要求：

- Node.js `>= 20`

启动步骤：

```bash
cp .env.example .env
node server.js
```

默认访问：

```text
http://localhost:3000
```

`package.json` 里也提供了：

```bash
npm start
```

### 5.2 Docker 启动

```bash
docker compose up -d --build
```

`docker-compose.yml` 会：

- 构建当前目录镜像。
- 暴露 `3000:3000`。
- 读取 `.env`。
- 把 `./public/generated` 挂载到容器 `/app/public/generated`。

这样可以避免容器重建后生成图片全部丢失。

---

## 6. 环境变量说明

项目通过 `server.js` 内置的 `loadEnvFile()` 读取 `.env`，且只在进程环境变量不存在时补充配置。

| 变量 | 作用 | 默认值 / 示例 |
| --- | --- | --- |
| `OPENAI_API_KEY` | 服务端调用图片 API 的密钥 | 必填 |
| `OPENAI_BASE_URL` | 图片服务根地址 | 默认 `https://api.openai.com/v1` |
| `OPENAI_IMAGE_MODEL` | 图片模型名 | `server.js` 默认 `gpt-image-1.5` |
| `IMAGE_GENERATION_PATH` | 文生图接口路径 | 默认 `/images/generations` |
| `IMAGE_EDIT_PATH` | 图片编辑接口路径 | `server.js` 默认 `/images` |
| `IMAGE_EDIT_FIELD_NAME` | 编辑接口中图片字段名 | 默认 `image` |
| `PORT` | Web 服务端口 | 默认 `3000` |
| `RATE_LIMIT_PER_HOUR` | 单 IP 每小时额度 | 默认 `10` |
| `IMAGE_TTL_HOURS` | 生成图片保留小时数 | 默认 `24` |
| `MAX_PROMPT_LENGTH` | prompt 最大字符数 | 默认 `32000` |
| `MAX_UPLOAD_IMAGES` | 最多上传参考图数量 | 默认 `16` |
| `MAX_UPLOAD_BYTES` | 单张参考图最大字节数 | 默认 `50MB` |
| `MAX_REQUEST_BYTES` | 单次请求体上限 | 默认 `120MB` |
| `API_TIMEOUT_MS` | 调用上游 API 超时时间 | 默认 `120000` |

### 6.1 需要特别注意的配置差异

仓库当前 `.env.example` 与 `server.js` 的默认值并不完全一致：

| 配置 | `.env.example` | `server.js` 默认 |
| --- | --- | --- |
| `OPENAI_IMAGE_MODEL` | `gpt-image-2` | `gpt-image-1.5` |
| `IMAGE_EDIT_PATH` | `/images/edits` | `/images` |
| `IMAGE_TTL_HOURS` | `168` | `24` |

如果开发者删除 `.env` 或漏配这些字段，程序行为会回退到 `server.js` 中的默认值，而不是 `.env.example` 的建议值。

---

## 7. 服务端结构详解

服务端代码全部集中在：

- `server.js`

可以按职责拆成 9 个区域来理解。

### 7.1 配置与初始化

启动时会完成：

1. 加载 `.env`
2. 解析所有环境变量
3. 建立 MIME 类型映射
4. 创建内存限流桶 `rateBuckets`
5. 创建 `public/generated`

### 7.2 请求响应辅助函数

关键函数：

- `json(res, status, payload)`
  - 统一输出 JSON。
  - 自动设置 `cache-control: no-store`。

- `readBuffer(req, maxBytes)`
  - 读取请求体。
  - 超过 `MAX_REQUEST_BYTES` 时中断连接。

- `clientIp(req)`
  - 优先取 `x-forwarded-for`。
  - 否则取 socket 地址。

### 7.3 限流逻辑

`checkRateLimit(ip)` 使用内存 `Map` 实现：

- 每个 IP 一个桶。
- 每小时自动重置。
- 超额时返回：
  - `allowed: false`
  - `retryAfterSeconds`

接口超限时响应：

- HTTP `429`
- 带 `retry-after` Header

### 7.4 请求解析

后端兼容两种请求：

1. `application/json`
2. `multipart/form-data`

核心函数：

- `parseRequestInput(req)`
- `parseMultipart(req, body)`

前端实际提交时走 `multipart/form-data`，因为首页统一通过 `FormData` 发送。

### 7.5 输入归一化与校验

`normalizeGenerationInput(raw, files)` 负责：

- 清洗 prompt、尺寸、质量、背景、压缩等字段。
- 校验允许值。
- 校验上传张数。
- 校验文件格式与大小。
- 校验透明背景不能输出 JPEG。

支持的主要字段：

| 字段 | 可选值 |
| --- | --- |
| `size` | `auto`、`1024x1024`、`1024x1536`、`1536x1024` |
| `quality` | `auto`、`low`、`medium`、`high` |
| `outputFormat` | `png`、`jpeg`、`webp` |
| `background` | `auto`、`opaque`、`transparent` |
| `inputFidelity` | `low`、`high` |
| `moderation` | `auto`、`low` |
| `imageCount` | `1` 到 `4` |
| `outputCompression` | `0` 到 `100` |

### 7.6 上游 API 调用

按是否上传图片分成两条路径：

1. `generateImage(input)`
   - 调用 `IMAGE_GENERATION_PATH`
   - JSON 请求体

2. `editImage(input, files)`
   - 调用 `IMAGE_EDIT_PATH`
   - `FormData`
   - 每张图片字段名由 `IMAGE_EDIT_FIELD_NAME` 控制

公共网络层：

- `callOpenAI(endpoint, options)`

负责：

- 添加 Bearer Token。
- 设置超时取消。
- 解析错误。
- 对某些错误做中文业务化提示。

### 7.7 图片落盘

`normalizeOpenAIImages(payload, outputFormat)` 会读取：

- `payload.data[].b64_json`

然后通过：

- `saveImage(base64Data, format)`

完成：

- 生成随机文件名。
- 把 Base64 写入 `public/generated/`。
- 返回可访问 URL。

图片访问 URL 形如：

```text
/generated/2026-05-12T11-20-30-123Z-ab12cd34ef56.png
```

### 7.8 图片清理

`cleanupExpiredImages()`：

- 读取 `public/generated/`
- 根据修改时间判断是否过期
- 删除超过 `IMAGE_TTL_HOURS` 的文件

触发时机：

- 服务启动时立即清理一次。
- 每小时定期执行一次。

### 7.9 路由

服务端只有两类入口：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/api/generate` | 图片生成 / 图片编辑 |
| `GET` / `HEAD` | 任意静态路径 | 从 `public/` 提供静态文件 |

其他方法返回：

- HTTP `405`

---

## 8. `/api/generate` 接口文档

### 8.1 请求模式

#### A. 文生图

可以用 `multipart/form-data` 或 JSON：

```json
{
  "prompt": "A premium perfume bottle on a reflective black table",
  "size": "1024x1024",
  "quality": "high",
  "outputFormat": "png",
  "background": "auto",
  "imageCount": 1,
  "inputFidelity": "high",
  "outputCompression": 100,
  "moderation": "auto"
}
```

#### B. 图像编辑

需要：

- 同样的参数字段
- 再追加一个或多个图片文件字段

前端默认文件字段名是：

```text
images
```

后端在接收后，会统一转发为配置项：

```text
IMAGE_EDIT_FIELD_NAME
```

默认值是：

```text
image
```

### 8.2 成功响应

```json
{
  "mode": "generate",
  "images": [
    {
      "filename": "2026-05-12T11-20-30-123Z-ab12cd34ef56.png",
      "url": "/generated/2026-05-12T11-20-30-123Z-ab12cd34ef56.png"
    }
  ],
  "imageUrl": "/generated/2026-05-12T11-20-30-123Z-ab12cd34ef56.png",
  "filename": "2026-05-12T11-20-30-123Z-ab12cd34ef56.png",
  "model": "gpt-image-2",
  "uploadedImages": 0,
  "remaining": 9,
  "expiresInHours": 168,
  "usage": null,
  "revisedPrompt": null
}
```

字段说明：

| 字段 | 说明 |
| --- | --- |
| `mode` | `generate` 或 `edit` |
| `images` | 全部返回图片 |
| `imageUrl` | 第一张图 URL，兼容旧前端逻辑 |
| `filename` | 第一张图文件名 |
| `model` | 实际调用的图片模型 |
| `uploadedImages` | 参考图数量 |
| `remaining` | 当前 IP 剩余额度 |
| `expiresInHours` | 服务器文件保留期 |
| `usage` | 上游透传的计量信息 |
| `revisedPrompt` | 上游若返回修订 prompt，则透传 |

### 8.3 失败响应

典型格式：

```json
{
  "error": "请输入图片描述。"
}
```

当前实现中，除限流和缺失 Key 之外，大多数错误都走 HTTP `400`。

---

## 9. 首页前端逻辑

首页文件：

- `public/index.html`
- `public/app.js`
- `public/styles.css`

### 9.1 首页主要功能

首页负责：

- prompt 输入
- 拖拽 / 选择参考图
- 展示参考图预览
- 生成请求提交
- 展示生成结果
- 下载图片
- 显示模型、模式、额度、保存时间
- 语言切换
- 通知弹窗

### 9.2 运行时状态

`app.js` 的核心内存状态：

- `selectedFiles`
  - 当前选中的参考图。

- `currentLanguage`
  - 当前语言。

### 9.3 首页提交流程

```mermaid
sequenceDiagram
  participant User as 用户
  participant UI as app.js
  participant API as /api/generate
  participant Server as server.js
  participant Image as 图片 API

  User->>UI: 输入 prompt / 选择图片
  UI->>UI: 判断 generate 或 edit
  UI->>API: FormData POST
  API->>Server: 解析 multipart
  Server->>Image: 调用生成或编辑接口
  Image-->>Server: 返回 b64 图片
  Server->>Server: 落盘到 public/generated
  Server-->>UI: 返回图片 URL 与元数据
  UI->>UI: 渲染结果并写入历史
```

### 9.4 首页生成结果与历史记录

成功返回后，首页会：

1. 渲染结果卡片。
2. 设置“下载首图”按钮。
3. 展示结果元信息。
4. 把本次任务写入历史记录。

历史记录不是由服务器保存，而是写在浏览器：

```text
localStorage["ken-image-studio-history"]
```

---

## 10. 模板库系统

模板相关文件：

- `public/templates.html`
- `public/templates.js`
- `public/templates-data.js`

### 10.1 数据来源

模板数据定义在：

```js
window.KEN_TEMPLATE_GROUPS
```

包含：

- `zh`
- `en`

两套模板数组。

每个模板对象包含：

| 字段 | 说明 |
| --- | --- |
| `id` | 模板标识 |
| `title` | 标题 |
| `source` | 来源 |
| `author` | 案例号 |
| `language` | 语言 |
| `views` / `likes` | 展示用统计 |
| `image` | 模板缩略图 |
| `description` | 模板简介 |
| `tags` | 标签 |
| `prompt` | 可复用提示词 |

### 10.2 页面能力

模板页支持：

- 卡片列表展示。
- 点击打开详情弹窗。
- 复制完整 prompt。
- 一键“使用提示词”跳回首页。

“使用提示词”并不是走接口，而是：

1. 写入：

```text
localStorage["ken-image-studio-pending-prompt"]
```

2. 跳转首页：

```text
/#studio
```

3. 首页初始化时读取并回填。

---

## 11. 历史记录系统

历史页文件：

- `public/history.html`
- `public/history.js`

### 11.1 数据来源

历史记录完全依赖浏览器：

```text
localStorage["ken-image-studio-history"]
```

### 11.2 单条历史记录结构

首页 `saveHistoryItem()` 写入的数据大致如下：

```json
{
  "id": "timestamp-random",
  "prompt": "用户输入的提示词",
  "mode": "generate",
  "size": "1024x1024",
  "quality": "medium",
  "model": "gpt-image-2",
  "remaining": 9,
  "expiresInHours": 168,
  "images": [
    {
      "url": "/generated/example.png",
      "filename": "example.png"
    }
  ],
  "createdAtMs": 1778584800000
}
```

### 11.3 生命周期

前端会把历史记录限制为：

- 最多 30 条。
- 只保留最近 7 天。

需要注意：

- 前端历史最多保留 7 天。
- 服务器图片保留时长由 `IMAGE_TTL_HOURS` 决定。

如果服务端图片先被清理，历史卡片仍可能保留，但图片 URL 会失效。

---

## 12. 静态资源服务

`serveStatic(req, res)` 会：

- 把 `/` 映射到 `/index.html`
- 从 `public/` 下读文件
- 防止路径跳出 `public/`
- 根据扩展名返回 MIME

缓存策略：

| 路径 | `cache-control` |
| --- | --- |
| `/generated/*` | `public, max-age=86400` |
| 其他静态资源 | `no-cache` |

---

## 13. 核心业务数据流

### 13.1 文生图

```text
index.html
  -> app.js
  -> POST /api/generate
  -> server.js parseRequestInput()
  -> normalizeGenerationInput()
  -> generateImage()
  -> 图片 API
  -> normalizeOpenAIImages()
  -> saveImage()
  -> 返回结果
  -> 前端渲染 + 本地历史入库
```

### 13.2 图像编辑

```text
index.html
  -> app.js 选择文件
  -> buildRequestBody()
  -> POST /api/generate
  -> server.js parseMultipart()
  -> normalizeGenerationInput()
  -> editImage()
  -> 图片 API
  -> normalizeOpenAIImages()
  -> saveImage()
  -> 返回结果
  -> 前端渲染 + 本地历史入库
```

---

## 14. 维护者视角下的关键约束

### 14.1 当前不是 Express 项目

虽然功能像常见 Express 应用，但这个项目完全使用 Node 原生 `http` 实现。

新增路由、上传逻辑、错误处理中间件时，需要直接在 `server.js` 修改。

### 14.2 `multipart/form-data` 是手写解析

`parseMultipart()` 是项目内自定义逻辑，不是成熟库。

这意味着：

- 当前场景够用。
- 但对更复杂的边界情况支持有限。
- 如果未来开放更复杂上传能力，建议引入成熟 multipart 解析方案。

### 14.3 限流是内存级

`rateBuckets`：

- 重启进程即丢失。
- 多实例部署时不共享。

如果未来上多副本、做正式生产环境，建议改成：

- Redis
- 数据库计数
- API 网关限流

### 14.4 生成文件是本地磁盘

当前设计适合：

- 单机
- Docker 单容器
- 小流量个人站点

如果要做多实例或大规模访问，需要考虑：

- 对象存储
- CDN
- 清理任务外置

---

## 15. 已发现的工程风险与注意事项

### 15.1 中文文本存在编码异常

在当前工作区中，多个文件显示出明显乱码，例如：

- `README.md`
- `public/index.html`
- `public/app.js`
- `public/templates.html`
- `public/templates.js`
- `public/history.html`
- `public/history.js`
- `server.js` 内部分中文错误文案

这类现象通常说明：

- 原文件编码是 UTF-8。
- 后续被错误地按其他编码查看或写回。

影响：

- 页面中文文案显示异常。
- 服务端报错文案显示异常。
- README 可读性下降。

维护建议：

1. 统一使用 UTF-8 无 BOM。
2. 编辑器显式固定 UTF-8。
3. 逐文件比对并恢复中文文案。
4. 修复后再整体搜索是否还有 `鍥`、`鎻`、`璇` 这类乱码特征。

### 15.2 前后端“历史保留”和“文件保留”不是同一个概念

- 历史记录保存在浏览器。
- 图片文件保存在服务器。

因此可能出现：

- 历史还在，图没了。
- 图还在，但浏览器历史清掉了。

### 15.3 上游错误状态被压扁

`handleGenerate()` 的 `catch` 最终统一返回 HTTP `400`。

这会模糊：

- 用户输入错误。
- 上游服务 500。
- 网络超时。
- 供应商配额不足。

如果后续要做更好的监控和前端提示，建议区分：

- `400`
- `401`
- `413`
- `429`
- `500`
- `502`
- `504`

### 15.4 图片结果依赖 `b64_json`

当前服务端只处理：

```js
payload.data[].b64_json
```

如果上游切换为 URL 返回格式，而非 Base64，代码会认为“没有返回图片数据”。

### 15.5 配置默认值与示例文件不一致

这会让“裸跑”与“按 `.env.example` 启动”的结果不同。

建议后续统一：

- 模型名
- 编辑路径
- 图片 TTL

---

## 16. 推荐的开发工作流

### 16.1 修改前端 UI

通常涉及：

- `public/index.html`
- `public/styles.css`
- `public/app.js`

建议检查：

1. 首页 PC 布局。
2. 首页移动端布局。
3. 生成中状态。
4. 有图 / 无图两种模式。
5. 多语言切换。

### 16.2 修改模板系统

通常涉及：

- `public/templates-data.js`
- `public/templates.js`
- `public/templates.html`

新增模板时需要：

1. 中英文数据结构保持同步。
2. 图片路径存在。
3. `id` 不重复。
4. 弹窗中的 prompt 文本可正常显示。

### 16.3 修改历史系统

通常涉及：

- `public/app.js`
- `public/history.js`
- `public/history.html`

要保证：

- 写入结构和读取结构一致。
- 删除、恢复、复用 prompt 都正常。
- 7 天清理逻辑不误删新数据。

### 16.4 修改 API 参数

通常涉及：

- `server.js`
- `public/index.html`
- `public/app.js`
- `.env.example`

新增字段时，需要同步：

1. 前端表单。
2. `buildRequestBody()`
3. `normalizeGenerationInput()`
4. `generationPayload()` 或 `addImageOptionsToForm()`
5. 开发文档与环境变量说明。

---

## 17. 手工测试清单

当前项目没有自动化测试脚本，建议每次改动后至少手工覆盖：

### 17.1 启动检查

- `node server.js` 能正常启动。
- 首页能打开。
- 模板页能打开。
- 历史页能打开。

### 17.2 文生图

- 空 prompt 会被前端拦截。
- 合法 prompt 能发起请求。
- 结果图展示正常。
- 下载按钮正常。
- 元数据展示正常。

### 17.3 图像编辑

- 上传 PNG/JPG/WebP 成功。
- 上传超大文件被拒。
- 上传非法格式被拒。
- 上传后模式切换为编辑。
- 清空参考图后切回文生图。

### 17.4 模板与历史

- 模板详情弹窗正常。
- 复制 prompt 正常。
- “使用提示词”能回首页回填。
- 历史入库正常。
- 历史详情弹窗正常。
- 删除单条与清空历史正常。

### 17.5 运营配置

- `RATE_LIMIT_PER_HOUR` 生效。
- `IMAGE_TTL_HOURS` 生效。
- API 超时提示正常。
- 未配置 `OPENAI_API_KEY` 时提示正常。

---

## 18. 后续演进建议

如果项目继续发展，优先级较高的改进建议是：

1. **修复中文编码问题**
   - 这是当前最直接影响用户体验的问题。

2. **整理配置默认值**
   - 让 `.env.example` 与运行默认行为一致。

3. **规范错误码**
   - 提升排障能力。

4. **替换手写 multipart 解析**
   - 提升上传兼容性和稳定性。

5. **为关键逻辑补测试**
   - 至少覆盖输入校验、限流、静态文件路径保护、历史结构转换。

6. **把生成文件迁移到对象存储**
   - 适合更正式的公网部署。

---

## 19. 一句话总结

这是一个“前后端同仓、无登录、低依赖”的 GPT 图片创作工作台：  
前端负责创作体验、模板与历史，后端负责密钥隔离、图片 API 代理、限流、临时文件落盘与清理。
