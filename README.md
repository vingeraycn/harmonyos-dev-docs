# HarmonyOS 文档索引（可爬取静态页）

本项目用于把 `src/assets/urls.txt` 内的文档链接生成一个可读、可爬取的静态索引页面（注入至 `index.html`），并自动生成 `public/sitemap.xml` 与 `public/robots.txt`，便于搜索引擎抓取。

### 特性

- 纯静态 HTML 索引：爬虫无需执行 JS 即可抓取全部链接。
- 自动生成 sitemap/robots：提高搜索引擎发现与索引效率。
- TailwindCSS 现代化样式：良好的排版与可读性，支持响应式网格与长 URL 自动换行。
- 构建前自动更新：每次构建前会从 `urls.txt` 重新生成索引与 sitemap。

---

## 快速开始

1. 安装依赖

```bash
npm i
```

2. 开发预览（自动注入静态索引）

```bash
npm run dev
```

3. 构建产物（构建前会重新生成索引与 sitemap）

```bash
npm run build
```

4. 仅生成/更新索引与 sitemap

```bash
npm run gen:index
```

---

## 目录与文件

- `src/assets/urls.txt`：文档链接来源（每行一个，支持 http/https 与相对路径）。
- `scripts/generate-index.mjs`：生成脚本，读取 `urls.txt` 并：
  - 在 `index.html` 的 `<!-- INDEX:START --> ... <!-- INDEX:END -->` 占位处注入静态索引块；
  - 生成 `public/sitemap.xml`；
  - 生成 `public/robots.txt`。
- `index.html`：包含静态索引的最终页面（React 仅作为脚手架存在，索引无需依赖 React 渲染）。
- `tailwind.config.js` / `postcss.config.js` / `src/index.css`：TailwindCSS 集成与样式入口。

---

## 脚本命令

- `npm run dev`：本地开发，Vite 服务器。
- `npm run gen:index`：仅生成索引与 sitemap/robots，不启动服务器。
- `npm run build`：构建静态站点（会先执行 `gen:index`）。
- `npm run preview`：本地预览构建产物。

---

## 爬虫友好设计

- 在 `index.html` 中直接嵌入大段 `<ul><li><a>>` 的纯 HTML 链接列表，爬虫可直接抓取；
- `robots.txt` 指向 `sitemap.xml`；
- 链接保持与 `urls.txt` 一致（相对路径由站点根解析），无需额外跳转；
- 页面启用基础的可访问性语义（`<main>`、`<nav>`、`aria-label` 等）。

提示：如果链接数量极大（本项目约万级），建议在部署层开启 gzip/Br 以加快传输（构建产物已很小的 gzip 体积）。

---

## 样式与可读性

- 使用 TailwindCSS 与 `@tailwindcss/typography` 提高可读性；
- 响应式网格展示（1/2/3/4 列自适应）；
- 长 URL 自动换行（`.url-text`）。

---

## 扩展（可选）

- 分页：为超大列表分页（保持每页为静态 HTML，便于爬虫）。
- 分组：按模块/关键词分组索引，提升人工浏览体验。
- 站内搜索：可生成静态 JSON 索引配合客户端搜索，但请确保核心链接仍以纯 HTML 形式可见。

---

## 部署

构建产物位于 `dist/`，可直接部署于任意静态托管（如 Nginx、Vercel、Netlify、静态对象存储等）。

Nginx 示例（启用 gzip）：

```nginx
gzip on;
gzip_types text/plain text/css application/javascript application/json application/xml;
location / {
  root /path/to/dist;
  try_files $uri /index.html;
}
```

---

## 维护

- 更新链接：编辑 `src/assets/urls.txt`，随后执行 `npm run gen:index` 或 `npm run build`。
- 如需自定义样式：在 `src/index.css` 或生成脚本中调整对应类名与布局。
