import { classify } from './core.js'
import { t } from './i18n.js'
const rows = [
  ['GitHub · 全球开发者社区', 'github.com', '开发', true],
  ['Figma · 协作式界面设计工具', 'figma.com', '设计', false],
  ['Claude · AI 智能助手', 'claude.ai', '常用', true],
  ['Notion · 一站式工作空间', 'notion.so', '工作'],
  ['Dribbble · 发现优秀设计作品', 'dribbble.com', '设计'],
  ['Coursera · 在线课程与专业证书', 'coursera.org', '学习', true],
  ['Vercel · 前端部署平台', 'vercel.com', '开发'],
  ['YouTube · 视频分享平台', 'youtube.com', '其他书签'],
  ['DeepSeek · 探索未至之境', 'deepseek.com', '常用'],
  ['Stack Overflow', 'stackoverflow.com', '开发'],
  ['TradingView · 金融市场图表', 'tradingview.com', '投资'],
  ['Hugging Face', 'huggingface.co', '开发'],
  ['Linear · 项目管理', 'linear.app', '工作'],
  ['Unsplash · 免费摄影素材', 'unsplash.com', '设计'],
  ['Cloudflare', 'cloudflare.com', '开发'],
  ['Docker · 容器平台', 'docker.com', '开发'],
  ['MDN Web Docs', 'developer.mozilla.org', '学习'],
  ['Reddit', 'reddit.com', '其他书签'],
  ['Medium', 'medium.com', '其他书签'],
  ['Spotify · 在线音乐', 'spotify.com', '其他书签'],
  ['哔哩哔哩', 'bilibili.com', '其他书签'],
  ['Pexels · 免费图片素材', 'pexels.com', '设计'],
  ['GitHub', 'github.com', '其他书签'],
  ['Duolingo · 多邻国', 'duolingo.com', '学习'],
  ['Postman · API 开发平台', 'postman.com', '工作'],
  ['个人主页', 'example.com', '其他书签'],
  ['Notion', 'notion.so', '常用'],
  ['项目导航', 'example.org', '常用'],
]
export const sample = rows.map(([title, site, folder, star], i) => {
  const info = {
    id: i + 1,
    url: 'https://' + site + '/',
    title,
    folder,
    star: !!star,
    date: Math.floor(Date.now() / 1000) - 86400 * (i + 1),
  }
  return { ...info, ...classify(info) }
})

// Only sample rows have a stable correspondence with the built-in translation keys.
export function translateSample(items) {
  for (const item of items) {
    const original = sample[item.id - 1]
    if (!item.editedTitle) item.title = t(original.title)
    item.folder = t(original.folder)
    if (item.reason !== '手动指定' && !item.reason.startsWith('自定义关键词 · ')) {
      const match = classify(item)
      if (match.cat === item.cat) item.reason = match.reason
    }
  }
}
