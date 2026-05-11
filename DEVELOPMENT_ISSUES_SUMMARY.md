# Ken Image Studio 开发与部署问题总结

本文档整理 Ken Image Studio 从本地开发、接口适配、前端调整，到阿里云宝塔部署过程中遇到的主要问题、原因和解决方式。

## 1. 项目目标

项目目标是制作一个无需登录的在线图片生成与图片编辑网站：

- 用户可以输入提示词生成图片
- 用户可以上传图片并进行图生图/图片修复/图片编辑
- 前端不暴露 API Key
- 后端统一调用中转站 GPT Image 接口
- 生成图片临时保存在服务器
- 项目可部署到服务器并多人访问

最终技术形态：

```text
浏览器前端
  ↓
Node.js 后端
  ↓
xlabapi 中转站
  ↓
gpt-image-2
  ↓
public/generated 临时图片目录
```

## 2. 本地开发阶段问题

### 2.1 本地目录为空

初始项目目录是空目录，因此从零创建了项目结构：

```text
server.js
package.json
public/index.html
public/styles.css
public/app.js
public/ken-logo.jpg
public/generated/
.env.example
Dockerfile
docker-compose.yml
README.md
```

### 2.2 本机没有 npm

本地环境能找到 Node，但没有 npm：

```text
npm : The term 'npm' is not recognized
```

因此项目被设计为零第三方依赖版本，只依赖 Node.js 原生能力：

- `http`
- `fs`
- `path`
- `crypto`
- Node 原生 `fetch`
- Node 原生 `FormData` / `Blob`

这样部署时只需要 Node.js，不需要安装 npm 依赖。

### 2.3 PowerShell profile 报错

本地 PowerShell 启动时出现：

```text
profile.ps1 cannot be loaded because running scripts is disabled
```

这个是 Windows 执行策略导致的 profile 加载问题，不影响项目运行。后续命令使用 `login=false` 避开了 profile。

## 3. 前端设计调整

### 3.1 品牌与视觉

用户要求：

- 标题改为 `Ken Image Studio`
- 左上角加入头像 logo
- 整体色调改为蓝色

最终实现：

- `public/ken-logo.jpg` 作为 logo
- 页面主标题：`Ken Image Studio`
- 视觉主题：蓝色系背景、按钮、卡片、状态标签

### 3.2 页面从简单生成器升级为 Image 2.0 工作台

初版只支持文本生成。后来需求升级为完整 Image 2.0 功能：

- 支持上传图片
- 支持图片预览
- 支持图生图/图片编辑
- 支持图片尺寸、图片质量选择
- 支持结果画廊和下载

最终前端结构：

```text
顶部品牌栏
创作控制台
  - 提示词
  - 上传参考图/编辑原图
  - 参考图预览
  - 图片尺寸
  - 图片质量
  - 开始生成
结果画廊
```

### 3.3 输出参数区域调整

根据参考图，图片尺寸和图片质量区域改为独立白色圆角卡片。

保留的可见参数：

```text
图片尺寸
图片质量
```

隐藏但仍传给后端的默认参数：

```text
outputFormat=png
background=auto
imageCount=1
inputFidelity=high
outputCompression=100
moderation=auto
```

### 3.4 上传图片预览被裁切

问题：

上传后的图片预览使用了 `object-fit: cover`，导致图片被裁切。

解决：

改为：

```css
object-fit: contain;
```

并增加浅色棋盘背景，确保横图、竖图、透明图都能完整显示。

## 4. API 适配问题

### 4.1 中转站基础配置

用户购买的是 xlabapi 中转站，示例配置：

```bash
curl https://xlabapi.com/v1/images/generations \
  -H 'Authorization: Bearer 用户key' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "gpt-image-2",
    "prompt": "a tiny orange cat astronaut",
    "response_format": "b64_json"
  }'
```

最终 `.env` 配置为：

```env
OPENAI_BASE_URL=https://xlabapi.com/v1
OPENAI_IMAGE_MODEL=gpt-image-2
IMAGE_GENERATION_PATH=/images/generations
IMAGE_EDIT_PATH=/images/edits
IMAGE_EDIT_FIELD_NAME=image
```

### 4.2 API Key 安全

API Key 被写入服务器 `.env`，不会出现在前端。

注意事项：

- `.env` 不要上传到公开仓库
- Key 曾经出现在聊天中，建议上线前重新生成新 Key
- 替换 Key 后重启 PM2 服务

### 4.3 insufficient balance

报错：

```text
insufficient balance
```

原因：

这是 xlabapi 中转站返回的余额不足或分组额度不足错误，不是项目代码错误。

需要检查：

- xlabapi 账户余额
- gpt-image 分组额度
- Key 是否属于正确分组
- 是否开通 gpt-image-2

### 4.4 fetch failed

页面曾显示：

```text
fetch failed
```

可能原因：

- 本地服务未启动
- 端口被旧进程占用
- 后端请求中转站超时
- 中转站上游临时不可用

处理方式：

- 增加 API 请求超时：

```env
API_TIMEOUT_MS=120000
```

- 后端增加更明确的中文错误提示
- 检查端口监听和服务日志

### 4.5 图生图接口路径确认

一开始尝试过：

```text
/v1/images
```

后来根据用户后台监控确认：

```text
/v1/images/edits
```

最终使用：

```env
IMAGE_EDIT_PATH=/images/edits
```

即完整请求：

```text
https://xlabapi.com/v1/images/edits
```

### 4.6 图生图字段调整

图生图接口最终使用：

```text
model
prompt
size
quality
output_format
background
moderation
image
```

移除过的字段：

```text
input_fidelity
response_format
n
```

原因：

中转站的 `gpt-image-2` 图片编辑接口对部分 OpenAI 官方字段不完全兼容。

### 4.7 直接接口测试结果

最终直接测试三层均成功：

1. xlabapi 文生图：

```text
POST https://xlabapi.com/v1/images/generations
返回 200，包含 b64_json
```

2. xlabapi 图生图：

```text
POST https://xlabapi.com/v1/images/edits
返回 200，包含 b64_json
```

3. 本地项目后端：

```text
POST http://127.0.0.1:3001/api/generate
返回 200，mode=edit
```

说明项目后端上传链路和中转站接口均已打通。

## 5. 本地端口与服务问题

### 5.1 3000 端口被旧进程占用

曾出现：

```text
EADDRINUSE: address already in use :::3000
```

原因：

旧 Node 进程占用了 3000。

处理：

临时切换到 3001：

```env
PORT=3001
```

并在浏览器访问：

```text
http://localhost:3001
```

### 5.2 杀进程权限不足

尝试关闭旧进程时出现：

```text
Access denied
```

原因：

旧进程需要更高权限才能关闭。

处理：

使用更高权限执行 `taskkill` 后关闭。

## 6. 服务器部署问题

### 6.1 服务器配置

服务器配置：

```text
轻量应用服务器
2 vCPU
4 GiB
```

结论：

够部署本项目。因为项目不在本地跑 AI 模型，只做：

- Web 页面
- Node 后端
- 图片上传转发
- API 调用
- 临时文件保存

建议限制：

```env
MAX_UPLOAD_IMAGES=4
MAX_UPLOAD_BYTES=10485760
MAX_REQUEST_BYTES=52428800
RATE_LIMIT_PER_HOUR=10
IMAGE_TTL_HOURS=24
```

### 6.2 Nginx 安装被 exclude 过滤

安装 Nginx 时出现：

```text
All matches were filtered out by exclude filtering for argument: nginx
```

原因：

系统配置中排除了 nginx：

```text
/etc/yum.conf:exclude=httpd nginx php mysql ...
/etc/dnf/dnf.conf:exclude=httpd nginx php mysql ...
```

解决：

```bash
sudo dnf install -y nginx --disableexcludes=all
```

也可以先跳过 Nginx，直接通过端口访问 Node 项目。

### 6.3 服务器访问 IP

阿里云 ECS 显示：

```text
公网 IP：8.146.233.213
私有 IP：172.20.56.223
```

外部访问必须使用公网 IP：

```text
http://8.146.233.213:3001
```

私有 IP 只能在服务器内网使用。

### 6.4 宝塔上传项目后访问 Not found

问题：

服务器上 `node server.js` 已启动，但访问：

```text
http://8.146.233.213:3001
```

显示：

```text
Not found
```

原因：

服务器缺少 `public` 文件夹。

项目必须包含：

```text
/www/wwwroot/server.js
/www/wwwroot/package.json
/www/wwwroot/.env
/www/wwwroot/public/index.html
/www/wwwroot/public/styles.css
/www/wwwroot/public/app.js
/www/wwwroot/public/ken-logo.jpg
/www/wwwroot/public/generated/
```

解决：

将本地完整 `public` 文件夹上传到服务器 `/www/wwwroot/public`。

## 7. 宝塔 PM2 常驻运行问题

### 7.1 宝塔 PM2 管理器找不到 pm2

报错：

```text
/bin/bash: line 9: pm2: command not found
```

原因：

服务器未安装 PM2，或 PM2 不在 PATH 中。

### 7.2 npm 源错误导致 PM2 安装失败

报错：

```text
404 Not Found - GET https://cdn.npmmirror.com/binaries/npm/pm2
```

原因：

npm registry 被配置成错误地址。

解决：

```bash
npm config set registry https://registry.npmmirror.com
npm install -g pm2
```

### 7.3 PM2 安装成功但命令找不到

报错：

```text
bash: pm2: command not found
```

原因：

宝塔 Node 环境安装的全局命令不在系统 PATH 中。

查找 PM2：

```bash
find /www/server/nodejs -name pm2 -type f
```

找到：

```text
/www/server/nodejs/v14.17.6/lib/node_modules/pm2/bin/pm2
```

创建软链接：

```bash
ln -sf /www/server/nodejs/v14.17.6/lib/node_modules/pm2/bin/pm2 /usr/local/bin/pm2
```

验证：

```bash
pm2 -v
```

### 7.4 宝塔 PM2 可视化配置

推荐填写：

```text
启动文件：/www/wwwroot/server.js
运行目录：/www/wwwroot
项目名称：ken-image-studio
负载实例数量：1
内存上限：1024
运行用户：www
文件监听：关闭
```

文件监听必须关闭，避免生成图片写入 `public/generated` 时触发项目重启。

### 7.5 PM2 常用命令

```bash
pm2 status
pm2 logs ken-image-studio
pm2 restart ken-image-studio
pm2 stop ken-image-studio
pm2 delete ken-image-studio
pm2 save
pm2 startup
```

## 8. 域名绑定

### 8.1 DNS 解析

添加 A 记录：

```text
类型：A
主机记录：@
记录值：8.146.233.213
```

如果使用二级域名：

```text
类型：A
主机记录：image
记录值：8.146.233.213
```

### 8.2 宝塔反向代理

在宝塔创建站点后添加反向代理：

```text
目标 URL：http://127.0.0.1:3001
发送域名：$host
```

### 8.3 上传大图配置

Nginx 站点配置建议加入：

```nginx
client_max_body_size 60m;
proxy_connect_timeout 120s;
proxy_send_timeout 120s;
proxy_read_timeout 120s;
```

### 8.4 HTTPS

宝塔站点设置中：

```text
SSL -> Let's Encrypt -> 申请证书 -> 开启强制 HTTPS
```

## 9. 当前推荐生产配置

服务器 `.env` 推荐：

```env
OPENAI_API_KEY=你的新xlabapi_key
OPENAI_BASE_URL=https://xlabapi.com/v1
OPENAI_IMAGE_MODEL=gpt-image-2
IMAGE_GENERATION_PATH=/images/generations
IMAGE_EDIT_PATH=/images/edits
IMAGE_EDIT_FIELD_NAME=image
PORT=3001
RATE_LIMIT_PER_HOUR=10
IMAGE_TTL_HOURS=24
MAX_PROMPT_LENGTH=32000
MAX_UPLOAD_IMAGES=4
MAX_UPLOAD_BYTES=10485760
MAX_REQUEST_BYTES=52428800
API_TIMEOUT_MS=120000
```

## 10. 上线后注意事项

### 10.1 安全

- 不要公开 `.env`
- API Key 建议重新生成
- 宝塔后台开启强密码和安全入口
- 阿里云安全组只开放必要端口

### 10.2 成本控制

- 设置 `RATE_LIMIT_PER_HOUR`
- 限制单张上传大小
- 限制上传图片数量
- 保持 `IMAGE_TTL_HOURS=24`

### 10.3 磁盘监控

查看生成图片目录大小：

```bash
du -sh /www/wwwroot/public/generated
```

### 10.4 日志查看

```bash
pm2 logs ken-image-studio
```

### 10.5 重启服务

修改 `.env` 或代码后：

```bash
pm2 restart ken-image-studio
```

## 11. 最终状态

目前项目已具备：

- 文生图
- 上传图片图生图
- 图片完整预览
- 蓝色品牌 UI
- xlabapi `gpt-image-2` 接口适配
- 本地测试通过
- 服务器宝塔部署路径明确
- PM2 常驻运行方案
- 域名绑定方案

核心访问方式：

```text
http://服务器IP:3001
```

绑定域名后：

```text
https://你的域名
```

