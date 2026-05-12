# Ken Image Studio

无需登录的 Image 2.0 图片工作台。前端支持文本生成、上传参考图、基于图片编辑/改图；后端统一代调用 OpenAI Images API，API Key 只保存在服务器环境变量里。

## 功能

- 文本生成图片
- 上传 PNG/JPG/WebP 参考图后自动进入图片编辑模式
- 最多 16 张参考图，单张默认 50MB 内
- 支持尺寸、质量、格式、背景、数量、参考图保真度、JPEG/WebP 压缩
- 多结果画廊和下载
- 生成图片临时保存到 `public/generated`
- IP 小时级限流
- 自动清理过期图片
- 支持 Docker 部署

## 本地运行

复制环境变量文件：

```bash
cp .env.example .env
```

编辑 `.env`：

```bash
OPENAI_API_KEY=你的 OpenAI API Key
OPENAI_BASE_URL=https://ai.bututrip.fun/v1
OPENAI_IMAGE_MODEL=gpt-image-2
IMAGE_GENERATION_PATH=/images/generations
IMAGE_EDIT_PATH=/images/edits
IMAGE_EDIT_FIELD_NAME=image
PORT=3000
RATE_LIMIT_PER_HOUR=10
IMAGE_TTL_HOURS=168
```

启动：

```bash
node server.js
```

访问：

```text
http://localhost:3000
```

## Docker 部署

```bash
docker compose up -d --build
```

如果服务器前面有 Nginx，把域名反向代理到：

```text
http://127.0.0.1:3000
```

## Nginx 示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    client_max_body_size 120m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

生产环境建议配置 HTTPS，并根据预算调整 `RATE_LIMIT_PER_HOUR`、`MAX_REQUEST_BYTES` 和 `IMAGE_TTL_HOURS`。

如果页面显示 `fetch failed`，通常是后端无法连接图片 API 服务，或服务未重启到最新代码。先检查 `.env` 的 `OPENAI_BASE_URL` 和 `OPENAI_API_KEY`，再重启 `node server.js`。
