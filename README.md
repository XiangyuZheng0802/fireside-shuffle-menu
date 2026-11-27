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

## 当前线上地址

https://fireside-shuffle-menu.vercel.app/

本次改版保持 Vercel 地址不变，指向此地址的二维码可以继续使用。仓库不包含海报设计稿。

## 手机端操作

- 开屏保留中英主题，5 秒后自动开始纸张燃烧过渡，也可以点击入席；系统开启减少动态效果时使用淡出。
- 大图菜品轮播支持左右按钮和滑动，不显示播放按钮或计数。
- 通过下拉菜单选择 1–10 人，一次生成三套默认展开的搭配；下滑后重摇按钮吸顶，重摇后回到页面顶部。
- 约 $20 / $40 / $60 人均档对应实际人均 $16–20 / $32–40 / $48–60。每档均不超过上限，实际整桌金额和人均由菜品价格及数量计算。
- “按人数和预算搭配”展开原有预算模式；人数在两种模式间同步，改变人数会清除旧结果。
- 右上角切换中文/英文，记住语言选择。

新增模块：`tiers.mjs` 管理三档规则，`menu-worker.mjs` 在后台计算搭配，`i18n.mjs` 负责语言，`intro.mjs` 负责开屏与过渡。均位于 `dist/`。

验证命令：`node verify.mjs`、`node verify-tiers.mjs`。后者覆盖 1–12 人、5 次重摇，共 180 套结果的金额区间、份数、原菜单价格及排除规则。

字体采用本地加载的 Manrope 与 Noto Sans SC 子集（400–700 字重），授权文件位于 `dist/fonts/`。修改中文文案时需重新生成字体子集，未收录字符会使用系统后备字体。详细预算按钮使用棕红色及间歇轻摇，尊重减少动态效果设置。
