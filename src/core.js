import { Parser } from 'htmlparser2'

export const pending = '待确认'
export const palette = {
  'AI 工具': ['#8650d8', '#f2ecff'],
  开发编程: ['#3872cf', '#eaf2ff'],
  设计素材: ['#d95184', '#ffedf4'],
  效率办公: ['#14886a', '#e4f7ef'],
  学习教育: ['#bf7715', '#fff4da'],
  云服务与运维: ['#218699', '#e3f6fb'],
  金融投资: ['#537d34', '#eef7dd'],
  影音娱乐: ['#db5b44', '#ffede8'],
  资讯社区: ['#6066ce', '#efefff'],
  网络工具: ['#0b8998', '#e9f8f9'],
  生活服务: ['#c36e31', '#fff1e5'],
  实用工具: ['#597387', '#edf4f9'],
  待确认: ['#776f66', '#f2f1ef'],
}

// Domain rules use suffix boundaries, never arbitrary substrings.
const domains = {
  'AI 工具':
    'openai.com chatgpt.com claude.ai anthropic.com gemini.google.com ai.google.dev copilot.microsoft.com aistudio.google.com notebooklm.google huggingface.co deepseek.com midjourney.com grok.com x.ai perplexity.ai doubao.com kimi.ai kimi.com poe.com coze.cn coze.com tongyi.aliyun.com qwen.ai yuanbao.tencent.com suno.com runwayml.com replicate.com openrouter.ai ollama.com cursor.com dify.ai jimeng.jianying.com',
  开发编程:
    'stackoverflow.com developer.mozilla.org npmjs.com dev.to codepen.io w3schools.com leetcode.cn leetcode.com rust-lang.org go.dev react.dev vuejs.org python.org postman.com juejin.cn csdn.net segmentfault.com cnblogs.com animejs.com v2ex.com',
  设计素材:
    'figma.com canva.com canva.cn dribbble.com pinterest.com behance.net unsplash.com pexels.com pixabay.com iconfont.cn adobe.com freepik.com flaticon.com coolors.co fontawesome.com fonts.google.com framer.com',
  效率办公:
    'notion.so notion.com docs.google.com drive.google.com calendar.google.com mail.google.com outlook.live.com outlook.office.com office.com office365.com microsoft365.com teams.microsoft.com feishu.cn dingtalk.com slack.com trello.com linear.app zoom.us wolai.com yuque.com wps.cn docs.qq.com mail.qq.com evernote.com obsidian.md todoist.com ticktick.com xmind.app dropbox.com',
  学习教育:
    'deeplearning.ai coursera.org udemy.com edx.org imooc.com khanacademy.org icourse163.org duolingo.com arxiv.org scholar.google.com wikipedia.org open.163.com ted.com mooc.cn medium.com researchgate.net',
  云服务与运维:
    'aws.amazon.com amazonaws.com cloud.google.com azure.microsoft.com cloudflare.com vercel.com netlify.com railway.app aliyun.com huaweicloud.com cloud.tencent.com docker.com kubernetes.io oracle.com modb.pro digitalocean.com supabase.com mongodb.com mysql.com postgresql.org render.com',
  金融投资:
    'polymarket.com tradingview.com finance.yahoo.com xueqiu.com eastmoney.com investing.com 10jqka.com.cn futunn.com cninfo.com.cn binance.com coinmarketcap.com coingecko.com okx.com nasdaq.com finance.sina.com.cn moomoo.com',
  影音娱乐:
    'youtube.com youtu.be bilibili.com spotify.com netflix.com v.qq.com iqiyi.com youku.com douyin.com music.163.com music.apple.com twitch.tv steampowered.com imdb.com movie.douban.com',
  资讯社区:
    'news.google.com x.com twitter.com reddit.com facebook.com instagram.com linkedin.com weibo.com weibo.cn zhihu.com douban.com xiaohongshu.com bbc.com cnn.com reuters.com news.ycombinator.com 36kr.com theverge.com sspai.com t.me discord.com mp.weixin.qq.com',
  网络工具:
    'ipcheck.ing ipinfo.io speedtest.net fast.com whatismyip.com whois.com dnschecker.org ip.sb test-ipv6.com',
  生活服务:
    'maps.google.com taobao.com jd.com tmall.com amazon.com pinduoduo.com meituan.com dianping.com trip.com ctrip.com booking.com airbnb.com 12306.cn paypal.com amap.com',
  实用工具:
    'google.com bing.com baidu.com translate.google.com deepl.com ilovepdf.com smallpdf.com convertio.co tinypng.com linkding.link bitwarden.com archive.org',
}
const hostRules = Object.entries(domains)
  .flatMap(([cat, sites]) => sites.split(' ').map((site) => [site, cat]))
  .sort((a, b) => b[0].length - a[0].length)

const signals = [
  [
    '学习教育',
    /learner dashboard|coursera|deeplearning\.ai|在线课程|オンライン講座|オンライン授業|英語学習|学術論文|大学講義|学習教材|网课|公开课|慕课|英语学习|考研|大学课程|教育平台|在线学习|学术论文|英语听力|\b(?:mooc|udemy|courses?|academy|curriculum|university)\b/i,
  ],
  [
    '金融投资',
    /财经|株式|株価|投資|証券|仮想通貨|暗号資産|決算情報|证券|股票|股市|投资|财报|交易所|选股|基金|量化交易|美股|港股|[aA]股|加密货币|比特币|\b(?:stocks?|etf|trading|crypto|bitcoin|forex|polymarket|finance)\b/i,
  ],
  [
    '云服务与运维',
    /数据库|データベース|クラウド|サーバー管理|運用監視|云服务器|云主机|云计算|容器部署|运维|负载均衡|\b(?:oracle|goldengate|pgsavvy|postgres(?:ql)?|mysql|redis|mongodb|sqlite|sql server|aws|azure|k8s|kubernetes|docker|nginx|vmware|linux|vps|devops|cloudflare|vercel|database)\b/i,
  ],
  [
    '网络工具',
    /网络测速|通信速度|ネットワーク診断|ドメイン検索|プロキシ|网络诊断|网络代理|小火箭|域名查询|证书查询|ip地址|\b(?:ipcheck|ip address|ip leak|dns|whois|vpn|proxy|shadowrocket|speedtest|esim|certsafari|router)\b/i,
  ],
  [
    'AI 工具',
    /人工智能|人工知能|機械学習|生成AI|深層学習|プロンプト|大模型|智能体|机器学习|深度学习|提示词|小云雀|文生图|图生视频|文心一言|通义千问|豆包|chatgpt|openai|claude|crewai|deepseek|midjourney|stable diffusion|hugging.?face|comfyui|\b(?:ai|aigc|llms?|gpt\w*|codex|gemini|copilot|langchain|ollama|mcp|prompts?|machine learning|rag|qwen)\b/i,
  ],
  [
    '设计素材',
    /素材|图片库|デザイン|イラスト|フォント|アイコン|壁紙|壁纸|原型设计|配色|图标库|字体|摄影|设计灵感|插画|\b(?:wallpapers?|stock photos|figma|icons?|fonts?|mockups?|design|illustrations?|photoshop|ux|ui kit)\b/i,
  ],
  [
    '效率办公',
    /表格|仕事効率化|タスク管理|共同編集|メール|カレンダー|云文档|邮件|办公|笔记|协作|任务管理|日程|思维导图|邮箱|\b(?:notion|outlook|mail|gmail|excel|powerpoint|onenote|calendar|trello|todo|kanban|office|obsidian|productivity)\b/i,
  ],
  [
    '影音娱乐',
    /电影|映画|音楽|動画配信|アニメ|ゲーム|影音|影视|电视剧|动漫|音乐|游戏|追剧|视频播放|硬核指南|\b(?:movies?|anime|netflix|spotify|music|games?|gaming|cinema|streaming)\b/i,
  ],
  [
    '实用工具',
    /书签管理|ブックマーク管理|パスワード管理|翻訳|ファイル変換|画像圧縮|转换器|密码管理|翻译|二维码|在线工具|文件转换|图片压缩|\b(?:pdf|linkding|bookmarks?|converter|translator|calculator|ocr|password manager)\b/i,
  ],
  [
    '开发编程',
    /前端|プログラミング|開発者|ソースコード|アルゴリズム|后端|开发者|编程|源代码|开源项目|算法|代码库|程序设计|\b(?:javascript|typescript|python|java|golang|react|vue|css|html|apis?|developer|sdk|framework|programming|rust|swift|compiler|web development)\b/i,
  ],
  [
    '生活服务',
    /购物|買い物|ホテル|天気|地図|航空券|レストラン|外卖|旅行|酒店|天气|地图|出行|机票|餐厅|淘宝|京东|\b(?:travel|weather|shopping|store|maps?|hotel|flights?)\b/i,
  ],
  [
    '资讯社区',
    /新闻|ニュース|ブログ|掲示板|コミュニティ|ポッドキャスト|日报|博客|论坛|社区|资讯|播客|\b(?:news|forum|blog|podcast|community)\b/i,
  ],
]

export function getURL(raw) {
  try {
    return new URL(raw)
  } catch {
    return null
  }
}
export function classify({ url, title, folder = '' }) {
  const parsed = getURL(url)
  if (!parsed || !['https:', 'http:'].includes(parsed.protocol))
    return { cat: pending, reason: '特殊地址，请手动检查' }
  const host = parsed.hostname.replace(/\.$/, '')
  const site = hostRules.find(([name]) => host === name || host.endsWith('.' + name))
  const mixed =
    /(^|\.)(github\.com|gitlab\.com|gitee\.com|youtube\.com|bilibili\.com|zhihu\.com|csdn\.net|modb\.pro|reddit\.com|medium\.com|cnblogs\.com|weixin\.qq\.com|cloud\.tencent\.com|aliyun\.com|google\.com|amazon\.com)$/.test(
      host,
    )
  if (
    site &&
    (!mixed ||
      (site[0].split('.').length > 2 && !['cloud.tencent.com', 'mp.weixin.qq.com'].includes(site[0])))
  ) {
    return { cat: site[1], reason: '网站域名 · ' + site[0] }
  }
  let path = parsed.pathname
  try {
    path = decodeURIComponent(path)
  } catch {}
  for (const [label, value] of [
    ['标题', title],
    ['网址', host + ' ' + path],
  ]) {
    const tokens = value.replaceAll('_', ' ')
    for (const [cat, re] of signals) {
      const match = tokens.match(re)
      if (match) return { cat, reason: label + '关键词 · ' + match[0] }
    }
  }
  if (site) return { cat: site[1], reason: '网站域名 · ' + site[0] }
  if (/(^|\.)(github\.com|gitee\.com|gitlab\.com)$/.test(host))
    return { cat: '开发编程', reason: '代码托管平台 · ' + host }
  for (const name of Object.keys(palette)) {
    if (folder.split(' / ').includes(name)) return { cat: name, reason: '原文件夹 · ' + name }
  }
  for (const [cat, re] of signals)
    if (re.test(folder)) return { cat, reason: '原文件夹关键词 · ' + folder.match(re)[0] }
  return { cat: pending, reason: '没有足够的用途信息' }
}

export function parseBookmarks(html) {
  const items = [],
    path = []
  let heading, current
  // Tokenize inertly. No user markup is mounted, even in an offscreen document.
  const parser = new Parser({
    onopentag(tag, attrs) {
      if (tag === 'h3' || tag === 'a') current = { tag, attrs, text: '' }
      if (tag === 'dl') {
        path.push(heading)
        heading = undefined
      }
    },
    ontext(text) {
      if (current) current.text += text
    },
    onclosetag(tag) {
      if (tag === 'dl') path.pop()
      if (current?.tag !== tag) return
      const { attrs, text } = current
      current = null
      if (tag === 'h3') {
        const key = attrs['data-shiqian-key']
        heading = {
          name: text.trim(),
          category: attrs['data-shiqian'] === 'category',
          key: Object.hasOwn(palette, key) ? key : undefined,
        }
        return
      }
      if (!attrs.href?.trim()) return
      const url = attrs.href.trim()
      const item = {
        id: items.length + 1,
        url,
        title: text.trim() || url,
        date: /^\d{1,11}$/.test(attrs.add_date) ? Number(attrs.add_date) : 0,
        folder: path
          .map((p) => p?.name)
          .filter(Boolean)
          .join(' / '),
        star: false,
        icon: /^data:image\/(?:png|gif|x-icon|jpeg|webp|vnd\.microsoft\.icon);base64,[a-z0-9+/=]+$/i.test(
          attrs.icon || '',
        )
          ? attrs.icon
          : '',
      }
      const parent = path.at(-1)
      const assignment =
        parent?.category && parent.name && parent.name.length <= 32
          ? { cat: parent.key ?? parent.name, reason: '拾签导出分类' }
          : classify(item)
      items.push({ ...item, ...assignment })
    },
  })
  parser.end(html)
  if (!items.length || !/<dl[\s>]/i.test(html))
    throw new Error('未找到书签，请选择从 Chrome 书签管理器导出的 HTML 文件。')
  return items
}

export function duplicateKey(url) {
  const u = getURL(url)
  if (!u || !['https:', 'http:'].includes(u.protocol)) return url
  return u.href
}
export function duplicates(items) {
  const groups = new Map()
  for (const item of items) {
    const k = duplicateKey(item.url)
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(item)
  }
  return [...groups.values()].filter((g) => g.length > 1)
}
export function newBookmarks(existing, incoming) {
  const seen = new Set(existing.map((i) => duplicateKey(i.url)))
  let id = existing.reduce((max, i) => Math.max(max, i.id), 0)
  const result = []
  for (const item of incoming) {
    const key = duplicateKey(item.url)
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ ...item, id: ++id })
  }
  return result
}
// A rule is a literal phrase, not a regular expression. Manual moves take priority.
export function applyRules(items, rules) {
  let changed = 0
  for (const item of items) {
    if (item.reason === '手动指定' || item.reason === '拾签导出分类') continue
    const haystack = (item.title + '\n' + item.url).toLowerCase()
    const rule = rules.find((r) => haystack.includes(r.term.toLowerCase()))
    if (!rule && !item.reason.startsWith('自定义关键词')) continue
    const assignment = rule ? { cat: rule.cat, reason: '自定义关键词 · ' + rule.term } : classify(item)
    if (item.cat !== assignment.cat) changed++
    Object.assign(item, assignment)
  }
  return changed
}
export const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export function toHTML(items, root = '拾签整理', categoryLabel = (name) => name) {
  const lines = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>Bookmarks</TITLE>',
    '<H1>Bookmarks</H1>',
    '<DL><p>',
  ]
  const groups = new Map()
  for (const item of items) {
    if (!groups.has(item.cat)) groups.set(item.cat, [])
    groups.get(item.cat).push(item)
  }
  const now = Math.floor(Date.now() / 1000)
  const folder = (name, key) =>
    '<DT><H3 ADD_DATE="' +
    now +
    '" LAST_MODIFIED="' +
    now +
    '"' +
    (key ? ' DATA-SHIQIAN="category"' : '') +
    (Object.hasOwn(palette, key) ? ' DATA-SHIQIAN-KEY="' + esc(key) + '"' : '') +
    '>' +
    esc(name) +
    '</H3>'
  lines.push('    ' + folder(root), '    <DL><p>')
  for (const [name, list] of groups) {
    lines.push('        ' + folder(categoryLabel(name), name), '        <DL><p>')
    for (const item of list) {
      const attr =
        (item.date ? ' ADD_DATE="' + item.date + '"' : '') +
        (item.icon ? ' ICON="' + esc(item.icon) + '"' : '')
      lines.push(
        '            <DT><A HREF="' +
          esc(item.url) +
          '"' +
          attr +
          '>' +
          esc(item.title.replace(/[\r\n]+/g, ' ')) +
          '</A>',
      )
    }
    lines.push('        </DL><p>')
  }
  lines.push('    </DL><p>', '</DL><p>', '')
  return lines.join('\r\n')
}
