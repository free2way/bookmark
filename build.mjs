import fs from 'node:fs'
import { build } from 'esbuild'
import * as simple from 'simple-icons'
const read = (path) => fs.readFileSync(path, 'utf8')
const nodes = JSON.parse(read('node_modules/lucide-static/icon-nodes.json'))
const icons = {}
for (const key of 'search bookmark bookmarks star copy files folder folder-plus plus chevron-right chevron-down chevron-left circle-help circle-question-mark ellipsis download upload file-up arrow-up-down list layout-grid pencil trash-2 external-link check x menu shield-check lock-keyhole settings-2 info undo-2 circle-check link-2 globe sparkles circle-alert move-right folder-input archive-restore rotate-ccw hard-drive inbox mouse-pointer-click tags folder-open file-down panels-top-left arrow-up-right clock-3 triangle-alert'.split(
  ' ',
)) {
  if (nodes[key])
    icons[key] = nodes[key]
      .map(
        ([tag, attrs]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(attrs)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('')
}
const logos = {}
for (const name of 'Github Claude Deepseek Notion Figma Dribbble Coursera Vercel Stackoverflow Mdnwebdocs Cloudflare Youtube Bilibili Tradingview Unsplash Reddit Medium Docker Pexels Linear Duolingo Huggingface Spotify Netflix Postman X Canva Behance Gitlab Zhihu Linkedin Pinterest Telegram Taobao Apple Tiktok Discord'.split(
  ' ',
)) {
  const icon = simple['si' + name]
  if (icon) logos[name.toLowerCase()] = [icon.hex, icon.path]
}
const js = (
  await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    target: 'chrome120',
    define: {
      ICONS: JSON.stringify(icons),
      LOGOS: JSON.stringify(logos),
    },
  })
).outputFiles[0].text
let html = read('src/page.html')
for (const [name, content] of Object.entries({
  hero: read('src/hero.svg'),
  styles: read('src/style.css'),
  script: js,
  licenses: ['lucide-static', 'htmlparser2', 'entities']
    .map((pkg) => read('node_modules/' + pkg + '/LICENSE'))
    .join('\n')
    .replace(/[ \t]+$/gm, ''),
}))
  html = html.replace('{{' + name + '}}', () => content)
fs.writeFileSync('index.html', html)
console.log('Built index.html', html.length)

// Manifest V3 requires packaged scripts. Both variants use the same UI and logic.
const extensionPage = html
  .replace("script-src 'unsafe-inline'", "script-src 'self'")
  .replace('<script>' + js + '</script>', '<script src="app.js"></script>')
if (extensionPage.includes('<script>')) throw Error('Unexpected inline extension script')
fs.writeFileSync('extension/index.html', extensionPage)
fs.writeFileSync('extension/app.js', js)
