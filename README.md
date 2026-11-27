# 火塘 FIRESIDE — 随机点餐

中英双语的预算点餐建议工具，包含主菜单与上新菜品、菜品随机轮播、按人数和预算生成组合，以及重新搭配和复制菜单功能。

## 部署到 Vercel

导入此 GitHub 仓库，使用 `main` 分支。

- Root Directory：仓库根目录（不要选择 dist）
- Framework Preset：Other
- Build Command：留空，无需构建
- Output Directory：dist
- 无需环境变量、数据库或 API Key

仓库中的 `vercel.json` 已配置静态输出目录。网站在浏览器内运行，不接收订单或支付。

## 本地预览

安装 Python 后在仓库根目录运行：

```sh
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

打开 http://127.0.0.1:8765 。不要直接双击 index.html，浏览器需要通过 HTTP 加载 JavaScript 模块。

## 文件说明

- `dist/index.html`：页面结构和文案
- `dist/style.css`：品牌配色及响应式布局
- `dist/menu.mjs`：菜名、价格、份量和图片映射，金额以澳分存储
- `dist/engine.mjs`：预算搭配逻辑
- `dist/app.mjs`：表单、结果、复制等交互
- `dist/carousel.mjs`、`dist/carousel-data.mjs`：菜品轮播
- `dist/images/`：46 张菜品图片
- `verify.mjs`：搭配逻辑验证，安装 Node.js 后执行 `node verify.mjs`

菜品数据依据提供的 2026.11.13 主菜单和上新海报；调整店内菜单时也需更新此数据。白米饭和 Lunch Set 不参与搭配。

## 现有二维码

现有海报二维码指向 https://fireside-menu-shuffle.emeraldbox1.chatgpt.site 。
推送到 GitHub 或部署到 Vercel，不会改变已制作二维码的目标。若改用 Vercel 域名，需要另行更新二维码或配置旧入口跳转。当前仓库不包含海报设计稿。
