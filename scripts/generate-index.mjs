#!/usr/bin/env node
import { promises as fs } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const projectRoot = resolve(__dirname, "..")

const URLS_FILE = resolve(projectRoot, "src/assets/urls.txt")
const INDEX_HTML = resolve(projectRoot, "index.html")
const PUBLIC_DIR = resolve(projectRoot, "public")
const SITEMAP_XML = resolve(PUBLIC_DIR, "sitemap.xml")
const ROBOTS_TXT = resolve(PUBLIC_DIR, "robots.txt")

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function isLikelyUrl(line) {
  return /^(https?:)?\/\//i.test(line) || /^(?:\/|\.\/|\.\.\/)/.test(line)
}

function toAbsoluteUrl(url) {
  // 保持 http/https 绝对地址；相对地址原样输出到列表与 sitemap 的 <loc> 会被爬虫按站点根解析
  return url
}

// 目前不做分页，保持单页纯 HTML，利于爬虫抓取

async function ensureDir(path) {
  await fs.mkdir(path, { recursive: true })
}

async function readUrls() {
  const raw = await fs.readFile(URLS_FILE, "utf8")
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  const urls = []
  for (const line of lines) {
    if (line.startsWith("#")) continue
    if (!isLikelyUrl(line)) continue
    urls.push(toAbsoluteUrl(line))
  }
  // 去重保持顺序
  const seen = new Set()
  const deduped = []
  for (const u of urls) {
    if (seen.has(u)) continue
    seen.add(u)
    deduped.push(u)
  }
  return deduped
}

function buildIndexHtmlList(urls) {
  const items = urls
    .map(
      (u) =>
        `      <li class=\"leading-6\"><a class=\"text-blue-600 hover:text-blue-700 hover:underline url-text\" href=\"${escapeHtml(
          u
        )}\">${escapeHtml(u)}</a></li>`
    )
    .join("\n")
  return `\n<section id=\"doc-index-section\" class=\"container mx-auto max-w-screen-2xl px-4 py-8\">\n  <header class=\"mb-6\">\n    <h1 class=\"text-2xl font-semibold text-slate-900\">HarmonyOS 文档索引</h1>\n    <p class=\"text-sm text-slate-600 mt-1\">共 ${
    urls.length
  } 条链接 · 生成时间：${new Date().toISOString()}\n    </p>\n  </header>\n  <nav aria-label=\"链接列表\">\n    <ul class=\"mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-2\">\n${items}\n    </ul>\n  </nav>\n</section>\n`
}

function buildSitemapXml(urls) {
  const urlset = urls
    .map((u) => {
      const loc = escapeHtml(u)
      return `  <url>\n    <loc>${loc}</loc>\n  </url>`
    })
    .join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlset}\n</urlset>\n`
}

async function injectIndex(htmlPath, htmlBlock) {
  let html = await fs.readFile(htmlPath, "utf8")
  const startTag = "<!-- INDEX:START -->"
  const endTag = "<!-- INDEX:END -->"
  const startIdx = html.indexOf(startTag)
  const endIdx = html.indexOf(endTag)
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = html.slice(0, startIdx + startTag.length)
    const after = html.slice(endIdx)
    html = `${before}\n${htmlBlock}${after}`
  } else {
    // 如果占位不存在，则在 <main id="doc-index"> 内部或 <body> 顶部插入
    const mainMatch = html.match(/<main[^>]*id=["']doc-index["'][^>]*>/i)
    if (mainMatch) {
      const idx = mainMatch.index + mainMatch[0].length
      html = html.slice(0, idx) + `\n${startTag}\n${htmlBlock}${endTag}` + html.slice(idx)
    } else {
      const bodyIdx = html.indexOf("<body>")
      const insertIdx = bodyIdx !== -1 ? bodyIdx + "<body>".length : 0
      html =
        html.slice(0, insertIdx) +
        `\n<main id=\"doc-index\">\n${startTag}\n${htmlBlock}${endTag}\n</main>` +
        html.slice(insertIdx)
    }
  }
  await fs.writeFile(htmlPath, html)
}

async function writeRobotsTxt() {
  const content = `User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n`
  await fs.writeFile(ROBOTS_TXT, content)
}

async function main() {
  const urls = await readUrls()
  if (!urls.length) {
    console.warn("未从 src/assets/urls.txt 读取到有效链接")
  }

  await ensureDir(PUBLIC_DIR)

  // 注入静态索引到 index.html（便于爬虫抓取）
  const htmlBlock = buildIndexHtmlList(urls)
  await injectIndex(INDEX_HTML, htmlBlock)

  // 生成 sitemap.xml
  const sitemap = buildSitemapXml(urls)
  await fs.writeFile(SITEMAP_XML, sitemap)

  // 生成 robots.txt
  await writeRobotsTxt()

  console.log(`生成完成：${urls.length} 条链接 -> index.html 静态索引、public/sitemap.xml、public/robots.txt`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
