import { bookmarks, destinations, planWrite, readBookmarks, writeBookmarks } from './bookmarks.js'
import { t, category, reasonLabel, sourceLabel, lang, locales, setLanguage, chooseLanguage } from './i18n.js'
import {
  palette,
  classify,
  pending,
  getURL,
  parseBookmarks,
  duplicates,
  newBookmarks,
  applyRules,
  toHTML,
  esc as e,
} from './core.js'
import { chromiumRows } from './chromium.js'
import { sample, translateSample } from './sample.js'
const $ = (s) => document.querySelector(s)
const icons = ICONS,
  logos = LOGOS
function icon(name, size = 17) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name] || ''}</svg>`
}
document.querySelectorAll('[data-i]').forEach((i) => (i.outerHTML = icon(i.dataset.i)))
if (!/Mac/.test(navigator.platform)) $('kbd').textContent = 'Ctrl K'
const menu = $('#popup'),
  modal = $('#modal'),
  search = $('#search')
const sorts = ['默认排序', '最新收藏', '最早收藏', '名称排序', '分类排序']
let data = { items: structuredClone(sample), custom: [], file: '' },
  backup,
  view = 'all',
  sort = 0,
  grid = false,
  page = 1,
  selected = new Set()
let groups, filtered, visible, categories, counts, timer
const pageSize = 50
const isDemo = () => !data.file
const colors = (name) => (palette[name] instanceof Array ? palette[name] : ['#64739c', '#edf1fa'])
const find = (id) => data.items.find((i) => i.id === Number(id))
// Capture only the original page labels, before any imported content is mounted.
const labels = [...document.querySelectorAll('title, [data-i18n]')].map((el) => [el, el.textContent])
const attributes = ['aria-label', 'placeholder', 'title'].flatMap((attr) =>
  [...document.querySelectorAll('[' + attr + ']')].map((el) => [el, attr, el.getAttribute(attr)]),
)
const languageKey = 'shiqian-language'
let statusKey = '仅在本地处理'
function showStatus(key) {
  statusKey = key
  $('#save').textContent = t(key)
}
function applyLanguage(value) {
  setLanguage(value)
  document.documentElement.lang = locales[lang]
  $('#language').value = lang
  for (const [el, key] of labels) el.textContent = t(key)
  for (const [el, attr, key] of attributes) el.setAttribute(attr, t(key))
  showStatus(statusKey)
  if (isDemo()) {
    translateSample(data.items)
    if (backup) translateSample(backup.items)
  }
  menu.hidden = true
  if (!$('#toast').hidden) renderToast()
}
$('#language').onchange = (ev) => {
  applyLanguage(ev.target.value)
  try {
    localStorage.setItem(languageKey, lang)
  } catch {
    // The language still applies to this page when storage is disabled.
  }
  render()
}
let renderToast
function toast(message, undo = false) {
  clearTimeout(timer)
  renderToast = () => {
    $('#toast').innerHTML = e(message()) + (undo ? ` <button data-act="undo">${t('撤销')}</button>` : '')
  }
  renderToast()
  $('#toast').hidden = false
  timer = setTimeout(() => {
    $('#toast').hidden = true
    renderToast = null
  }, 5200)
}
function validationError(message) {
  let error = modal.querySelector('.error')
  if (!error) {
    error = document.createElement('p')
    error.className = 'error'
    error.role = 'alert'
    modal.querySelector('footer').before(error)
  }
  error.textContent = message
  return false
}
function dialog(title, content, btn = '', submit = () => {}) {
  modal.innerHTML = `<form><div class="modalhead"><h2>${e(title)}</h2><button class="square" data-act="cancel" type="button" aria-label="${t('关闭')}">${icon('x')}</button></div>${content}
  ${btn ? `<footer><button type="button" class="btn" data-act="cancel">${t('取消')}</button><button class="btn orange">${e(btn)}</button></footer>` : ''}</form>`
  modal.querySelector('form').onsubmit = (ev) => {
    ev.preventDefault()
    const values = Object.fromEntries(new FormData(ev.target))
    if (submit(values) !== false) modal.close()
  }
  modal.showModal()
  modal.querySelector('input[type=text]')?.select()
}
function pop(anchor, html) {
  menu.innerHTML = html
  menu.hidden = false
  const r = anchor.getBoundingClientRect()
  menu.style.left =
    Math.max(8, Math.min(r.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 8)) + 'px'
  menu.style.top =
    (r.bottom + menu.offsetHeight + 8 < innerHeight
      ? r.bottom + 5
      : Math.max(6, r.top - menu.offsetHeight - 4)) + 'px'
  menu.scrollTop = 0
}
const action = (act, text, glyph, id = '') =>
  `<button data-act="${act}" data-id="${e(id)}">${icon(glyph, 16)}${e(text)}</button>`
const byName = (a, b) => a.localeCompare(b, locales[lang])
const db = new Promise((resolve, reject) => {
  const req = indexedDB.open('shiqian-1', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('library')
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error)
})
async function storage(method, value) {
  const base = await db
  return new Promise((resolve, reject) => {
    const tx = base.transaction('library', method === 'get' ? 'readonly' : 'readwrite')
    const store = tx.objectStore('library')
    const r = method === 'put' ? store.put(value, 'data') : store[method]('data')
    tx.oncomplete = () => resolve(r.result)
    tx.onabort = () => reject(tx.error)
  })
}
async function save() {
  if (isDemo()) return
  try {
    await storage('put', data)
    showStatus('已保存在此浏览器')
  } catch {
    showStatus('无法保存，请及时导出')
  }
}
function change(message, fn) {
  backup = {
    ...data,
    items: data.items.map((i) => ({ ...i })),
    custom: [...data.custom],
    rules: (data.rules || []).map((r) => ({ ...r })),
  }
  fn()
  if (
    view.startsWith('cat:') &&
    !data.items.some((i) => i.cat === view.slice(4)) &&
    !data.custom.includes(view.slice(4))
  )
    view = 'all'
  selected.clear()
  render()
  save()
  toast(message, true)
}
function navButton(key, name, glyph, n, folder = false) {
  return `<button class="nav ${view === key ? 'active' : ''}" data-act="view" data-id="${e(key)}"><span class="${folder ? 'tint' : ''}" style="color:${folder ? colors(name)[0] : 'inherit'}">${icon(glyph, 18)}</span><span class="cut">${e(folder || key === 'pending' ? category(name) : name)}</span><small>${n}</small></button>`
}
function renderNav() {
  $('#nav').innerHTML =
    navButton('all', t('全部书签'), 'bookmark', data.items.length) +
    navButton('star', t('星标书签'), 'star', data.items.filter((i) => i.star).length) +
    navButton('pending', pending, 'inbox', counts.get(pending) || 0) +
    navButton('dups', t('重复书签'), 'copy', groups.length) +
    `<div class="subhead">${t('书签分类')}<button class="square" aria-label="${t('新建分类')}" title="${t('新建分类')}" data-act="new">${icon('plus', 16)}</button></div>` +
    categories.map((c) => navButton('cat:' + c, c, 'folder', counts.get(c) || 0, true)).join('')
}
function logo(i, host) {
  if (i.icon) return `<img class="favicon" alt="" src="${e(i.icon)}">`
  const key = host === 'developer.mozilla.org' ? 'mdnwebdocs' : host.replace(/^www\./, '').split('.')[0]
  const svg = (inner) => `<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`
  if (key === 'figma')
    return svg(
      '<path fill="#f24e1e" d="M12 0H8a4 4 0 0 0 0 8h4Z"/><path fill="#ff7262" d="M12 0h4a4 4 0 0 1 0 8h-4Z"/><path fill="#a259ff" d="M12 8H8a4 4 0 0 0 0 8h4Z"/><circle fill="#1abcfe" cx="16" cy="12" r="4"/><path fill="#0acf83" d="M12 16H8a4 4 0 1 0 4 4Z"/>',
    )
  if (Object.hasOwn(logos, key)) {
    const [hex, path] = logos[key]
    return svg(`<path fill="#${hex}" d="${path}"/>`)
  }
  return `<span class="letter" style="color:${colors(i.cat)[0]};background:${colors(i.cat)[1]}">${e((host || i.title)[0]?.toUpperCase() || '?')}</span>`
}
function checkbox(id, checked, label) {
  return `<input type="checkbox" aria-label="${e(label)}" data-check="${id}" ${checked ? 'checked' : ''}>`
}
function row(i) {
  const url = getURL(i.url),
    host = url?.hostname.replace(/^www\./, '') || url?.protocol || i.url
  const [fg, bg] = colors(i.cat)
  const date = i.date ? new Date(i.date * 1000).toLocaleDateString(locales[lang]) : '—'
  const link = ['https:', 'http:'].includes(url?.protocol)
    ? `<a class="cut" href="${e(i.url)}" title="${e(i.title + ' · ' + i.url)}" target="_blank" rel="noopener noreferrer">${e(i.title)}</a>`
    : `<button class="cut" data-act="edit" data-id="${i.id}">${e(i.title)}</button>`
  return `<div class="row ${selected.has(i.id) ? 'marked' : ''}" data-row="${i.id}">
    ${checkbox(i.id, selected.has(i.id), t('选择 {0}', i.title))}
    <div class="site">${logo(i, host)}<div>${link}<span class="cut" title="${e(i.url)}">${e(view === 'dups' ? i.url : host)}</span></div></div>
    <div class="category"><button class="chip" data-act="move" data-id="${i.id}" style="color:${fg};background:${bg}" title="${e(reasonLabel(i.reason))} · ${t('点击调整')}"><span class="cut">${e(category(i.cat))}</span>${icon('chevron-down', 12)}</button></div>
    <span class="origin" title="${e(i.folder)}">${icon('folder', 15)}<span class="cut">${e(i.folder.split(' / ').at(-1) || t('根目录'))}</span></span>
    <span class="date">${date}</span>
    <div class="tools"><button class="square ${i.star ? 'star' : ''}" data-act="star" data-id="${i.id}" aria-label="${i.star ? t('取消星标') : t('添加星标')}" title="${i.star ? t('取消星标') : t('添加星标')}">${icon('star', 17)}</button><button class="square" data-act="more" data-id="${i.id}" aria-label="${t('更多操作')}">${icon('ellipsis', 19)}</button></div>
  </div>`
}
function render() {
  const { items } = data
  counts = new Map()
  for (const i of items) counts.set(i.cat, (counts.get(i.cat) || 0) + 1)
  categories = [
    ...new Set([...Object.keys(palette).filter((c) => c !== pending && counts.has(c)), ...data.custom]),
  ]
  groups = duplicates(items)
  renderNav()
  const q = search.value.toLowerCase().trim()
  const names = { all: t('全部书签'), star: t('星标书签'), pending, dups: t('重复书签') }
  const title = names[view] || view.slice(4)
  const list =
    view === 'dups'
      ? groups.flat()
      : items.filter(
          (i) =>
            view === 'all' ||
            (view === 'pending' && i.cat === pending) ||
            (view === 'star' && i.star) ||
            view === 'cat:' + i.cat,
        )
  filtered = q
    ? list.filter((i) => [i.title, i.url, i.folder, category(i.cat)].some((t) => t.toLowerCase().includes(q)))
    : list
  if (sort && view !== 'dups')
    filtered.sort(
      [
        null,
        (a, b) => b.date - a.date,
        (a, b) => (a.date || Infinity) - (b.date || Infinity),
        (a, b) => byName(a.title, b.title),
        (a, b) => byName(category(a.cat), category(b.cat)),
      ][sort],
    )
  page = Math.max(1, Math.min(page, Math.ceil(filtered.length / pageSize)))
  visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  $('#hero').hidden = !isDemo() || view !== 'all' || !!q
  $('#summary').innerHTML =
    view === 'dups'
      ? `<div class="notice">${t('共 {0} 组相同网址 · 保留星标优先，其次保留最早导入的一条。', groups.length)}${groups.length ? `<button class="btn" data-act="dedup">${t('一键去重')}</button>` : ''}</div>`
      : view === 'pending'
        ? `<div class="notice">${t('这些书签的用途暂时不明确。点击分类标签即可调整，未处理的书签会保留在「待确认」。')}</div>`
        : !isDemo() && view === 'all' && !q
          ? `<div class="notice">${icon('circle-check', 18)}<span class="cut" title="${e(sourceLabel(data.file))}">${e(sourceLabel(data.file))}</span><span>${t('已分类 {0} 条', items.length - (counts.get(pending) || 0))}</span><button data-act="view" data-id="pending">${t('待确认 {0} 条', counts.get(pending) || 0)}</button><button data-act="view" data-id="dups">${t('重复 {0} 组', groups.length)}</button><button class="clear" data-act="clear">${t('清空本地数据')}</button></div>`
          : ''
  $('#heading').innerHTML =
    `<h2 class="cut">${e(category(title))}</h2><span class="count">${filtered.length}</span>${isDemo() ? `<span class="demo">${t('示例数据')}</span>` : ''}${view.startsWith('cat:') ? `<button class="square" data-act="rename" title="${t('重命名分类')}">` + icon('pencil', 15) + '</button>' : ''}`
  $('.sort').hidden = view === 'dups'
  $('#sort').textContent = t(sorts[sort])
  for (const b of document.querySelectorAll('.switch button'))
    b.classList.toggle('on', b.dataset.act === (grid ? 'grid' : 'list'))
  const all = visible.length && visible.every((i) => selected.has(i.id))
  $('#batch').innerHTML = selected.size
    ? `<div class="notice">${t('已选择 {0} 条', selected.size)}<button data-act="move">${t('移动分类')}</button><button data-act="remove">${t('移除')}</button><button data-act="deselect">${t('取消选择')}</button></div>`
    : ''
  $('#results').className = grid ? 'grid' : 'table'
  $('#results').innerHTML = visible.length
    ? `<div class="columns">${checkbox('all', all, t('选择本页'))}<span>${t('书签名称')}</span><span>${t('分类')}</span><span class="origin">${t('原文件夹')}</span><span class="date">${t('收藏日期')}</span><span></span></div>` +
      visible.map(row).join('')
    : `<div class="empty">${icon('inbox', 32)}${q ? t('没有匹配的书签') : view === 'dups' ? t('没有重复的网址') : view === 'pending' ? t('所有书签都已分类') : t('这里还没有书签')}<button data-act="view" data-id="all">${t('查看全部书签')}</button></div>`
  $('#pages').innerHTML =
    filtered.length > pageSize
      ? `<button class="btn" data-act="prev" ${page === 1 ? 'disabled' : ''}>${t('上一页')}</button> ${page} / ${Math.ceil(filtered.length / pageSize)} <button class="btn" data-act="next" ${page * pageSize >= filtered.length ? 'disabled' : ''}>${t('下一页')}</button>`
      : ''
}
function resetView(key = 'all') {
  view = key
  page = 1
  search.value = ''
  selected.clear()
  document.body.classList.remove('show-nav')
  render()
  window.scrollTo(0, 0)
}
function moveTo(ids, name) {
  change(
    () => t('已移至「{0}」', category(name)),
    () => {
      if (!Object.hasOwn(palette, name) && !data.custom.includes(name)) data.custom.push(name)
      for (const item of data.items)
        if (ids.has(item.id)) {
          item.cat = name
          item.reason = '手动指定'
        }
    },
  )
}
function categoryDialog(ids, rename = false) {
  const old = rename ? view.slice(4) : ''
  dialog(
    rename ? t('重命名分类') : t('新建分类'),
    `<label>${t('分类名称')}<input name="name" type="text" value="${e(category(old))}" required maxlength="32" placeholder="${t('例如：旅行计划')}"></label>`,
    t('确定'),
    ({ name }) => {
      name = name.trim()
      if (name === category(old) && rename) return
      if (!name || Object.hasOwn(palette, name) || allCats().some((c) => category(c) === name))
        return validationError(t('请输入未使用的分类名称'))
      if (rename) {
        change(
          () => t('分类已重命名'),
          () => {
            data.custom = data.custom.filter((c) => c !== old).concat(name)
            for (const rule of data.rules || []) if (rule.cat === old) rule.cat = name
            for (const i of data.items)
              if (i.cat === old) {
                i.cat = name
                i.reason = '手动指定'
              }
            view = 'cat:' + name
          },
        )
      } else if (ids?.size) moveTo(ids, name)
      else {
        change(
          () => t('已新建分类'),
          () => data.custom.push(name),
        )
        document.body.classList.remove('show-nav')
      }
    },
  )
}
const allCats = () => [...new Set([...categories, ...Object.keys(palette)])]
function ruleDialog() {
  const rules = (data.rules || []).map((r) => ({ ...r }))
  const options = allCats()
    .filter((c) => c !== pending)
    .map((c) => `<option value="${e(c)}">${e(category(c))}</option>`)
    .join('')
  dialog(
    t('分类规则'),
    `<p>${t('标题或网址包含关键词时，优先放入指定分类。多条匹配时采用最上方的规则。手动指定和拾签文件中已有的分类会保留。')}</p>
    <div class="rule-fields"><input aria-label="${t('关键词')}" maxlength="80" placeholder="${t('例如 Oracle')}"><select aria-label="${t('目标分类')}">${options}</select><button type="button" class="btn" id="add-rule">${t('添加')}</button></div>
    <div id="rules"></div><p id="effect"></p>`,
    t('应用规则'),
    () => {
      if ($('#modal input').value.trim()) return validationError(t('请先点击「添加」或清空关键词。'))
      change(
        () => t('已应用分类规则'),
        () => {
          data.rules = rules
          applyRules(data.items, rules)
        },
      )
      document.body.classList.remove('show-nav')
    },
  )
  function preview() {
    $('#rules').innerHTML = rules
      .map(
        (r, i) =>
          `<div><span class="cut">${e(r.term)}</span>${icon('move-right', 14)}<span class="cut">${e(category(r.cat))}</span><button class="square" type="button" aria-label="${t('删除规则')}" data-index="${i}">${icon('x', 15)}</button></div>`,
      )
      .join('')
    const changed = applyRules(
      data.items.map((i) => ({ ...i })),
      rules,
    )
    $('#effect').textContent =
      t('将调整 {0} 条书签。', changed) +
      (isDemo() ? t('示例模式下的规则仅供试用。') : t('规则保存在当前书签库，并适用于以后追加的网址。'))
    modal.querySelector('.error')?.remove()
  }
  $('#rules').onclick = (ev) => {
    const b = ev.target.closest('button')
    if (b) {
      rules.splice(Number(b.dataset.index), 1)
      preview()
    }
  }
  $('#add-rule').onclick = () => {
    const input = $('#modal input'),
      term = input.value.trim()
    if (!term || rules.some((r) => r.term.toLowerCase() === term.toLowerCase()))
      return validationError(t('请输入新的关键词'))
    rules.unshift({ term, cat: $('#modal select').value })
    input.value = ''
    preview()
  }
  $('#modal input').onkeydown = (ev) => {
    if (ev.key === 'Enter' && !ev.isComposing) {
      ev.preventDefault()
      $('#add-rule').click()
    }
  }
  preview()
}
function edit(item) {
  const options = allCats()
    .map((c) => `<option value="${e(c)}" ${c === item.cat ? 'selected' : ''}>${e(category(c))}</option>`)
    .join('')
  dialog(
    t('编辑书签'),
    `<label>${t('书签名称')}<input type="text" name="title" required value="${e(item.title)}"></label>
  <label>${t('网址')}<input name="url" required value="${e(item.url)}"></label><label>${t('分类')}<select name="cat">${options}</select></label>
  <p>${t('分类依据')} · ${e(reasonLabel(item.reason))}<br>${t('原文件夹')} · ${e(item.folder || t('根目录'))}</p>`,
    t('保存'),
    ({ title, url, cat }) => {
      title = title.trim()
      url = url.trim()
      if (!title || (!getURL(url) && url !== item.url)) return validationError(t('请填写名称和完整网址'))
      change(
        () => t('已保存'),
        () =>
          Object.assign(item, {
            ...(isDemo() && title !== item.title ? { editedTitle: true } : {}),
            title,
            url,
            cat,
            reason: cat === item.cat && url === item.url && title === item.title ? item.reason : '手动指定',
            icon: item.url === url ? item.icon : '',
          }),
      )
    },
  )
}
function downloadHTML(root) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([toHTML(data.items, root, category)], { type: 'text/html;charset=utf-8' }),
  )
  a.download = 'bookmarks-' + (isDemo() ? 'demo-' : '') + new Date().toLocaleDateString('sv-SE') + '.html'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  toast(() => t('已生成 HTML · 共 {0} 条书签', data.items.length))
}

function exportDialog() {
  if (!data.items.length) return toast(() => t('没有可导出的书签'))
  const plan = planWrite(data.items, category)
  const duplicateCount = plan.skipped
    ? duplicates(data.items.filter((i) => ['http:', 'https:'].includes(getURL(i.url)?.protocol))).length
    : groups.length
  const htmlFolders = [...counts].map(([c, n]) => [category(c), n])
  const writeFolders = plan.folders.map((f) => [f.title, f.links.length])
  const preview = (folders) =>
    folders.map(([title, n]) => `<div>${icon('folder', 15)}${e(title)}<small>${n}</small></div>`).join('')
  dialog(
    t('导出书签'),
    `<div class="export-modes">
      <button type="button" id="to-browser">${icon('panels-top-left')}${t('写入浏览器')}</button>
      <button type="button" id="to-html">${icon('file-down')}${t('下载 HTML')}</button>
    </div>
    ${isDemo() ? `<p class="demo-note">${t('当前为示例数据。')}</p>` : ''}
    <div id="extension-help" hidden>
      <h3>${t('请使用拾签扩展版')}</h3>
      <p>${t('普通网页没有书签写入权限。请在 Chrome 扩展程序页面开启开发者模式，加载项目中的 extension 文件夹。')}</p>
      <p>${t('点击扩展图标打开拾签，即可直接读取和写入。要沿用本次整理结果，请先下载 HTML，再将文件拖入扩展版。')}</p>
      <a href="https://github.com/free2way/bookmark#readme" target="_blank" rel="noopener noreferrer">${t('查看安装说明')}</a>
    </div>
    <div id="export-details">
      <div id="write-options">
        <p>${t('将在当前浏览器配置中新建分类文件夹，保留原书签。已开启同步时，新增书签也可能同步到其他设备。')}</p>
        <label>${t('保存位置')}<select name="parent" required></select></label>
        <p id="target-status" role="status"></p>
      </div>
      <label>${t('顶层文件夹名称')}<input type="text" name="root" maxlength="80" value="${isDemo() ? t('拾签示例') : t('拾签整理')}" required></label>
      <p id="export-count"></p>
      <div class="preview"></div>
      <p id="duplicate-count"></p>
      <p id="special"></p>
      <p id="html-tip">${t('在 Chrome 书签管理器右上角选择「导入书签」。建议先保留原备份，核对新目录后再处理旧书签。')}</p>
    </div>`,
    t('下载 HTML'),
    ({ root, parent }) => {
      if (!root?.trim()) return validationError(t('请输入文件夹名称'))
      if (!direct) return downloadHTML(root.trim())
      if (!bookmarks || !parent || !plan.total || submit.disabled) return false
      confirmWrite(parent, target.selectedOptions[0].textContent, root.trim(), plan)
      return false
    },
  )
  const target = $('#modal [name=parent]')
  const submit = $('#modal footer .orange')
  const status = $('#target-status')
  let direct
  function selectMode(write) {
    direct = write
    modal.querySelector('.error')?.remove()
    $('#to-browser').setAttribute('aria-pressed', String(write))
    $('#to-html').setAttribute('aria-pressed', String(!write))
    $('#extension-help').hidden = !write || !!bookmarks
    $('#export-details').hidden = write && !bookmarks
    $('#write-options').hidden = !write
    $('#html-tip').hidden = write
    target.disabled = !write || !target.options.length
    submit.hidden = write && !bookmarks
    submit.disabled = write && (!target.value || !plan.total)
    submit.textContent = write ? t('核对写入') : t('下载 HTML')
    $('#export-count').textContent = write
      ? t('将写入 {0} 条书签，共 {1} 个分类。', plan.total, writeFolders.length)
      : t(
          '将导出全部 {0} 条书签，按 {1} 个分类建立文件夹。星标和分类规则仅保存在本地。',
          data.items.length,
          counts.size,
        )
    $('#modal .preview').innerHTML = preview(write ? writeFolders : htmlFolders)
    const duplicatesShown = write ? duplicateCount : groups.length
    $('#duplicate-count').textContent = duplicatesShown
      ? t('包含 {0} 组重复网址，默认全部保留。', duplicatesShown)
      : ''
    $('#special').textContent = !plan.skipped
      ? ''
      : write
        ? t('仅写入 HTTP 和 HTTPS 链接，跳过 {0} 条特殊地址。', plan.skipped)
        : t('包含 {0} 条特殊地址。Chrome 可能跳过部分地址，请勿运行来源不明的脚本书签。', plan.skipped)
  }
  $('#to-browser').onclick = () => selectMode(true)
  $('#to-html').onclick = () => selectMode(false)
  selectMode(!!bookmarks && !isDemo())
  if (!bookmarks) return
  status.textContent = t('正在读取保存位置…')
  destinations(bookmarks)
    .catch(() => [])
    .then((nodes) => {
      if (!target.isConnected) return
      for (const node of nodes) {
        const suffix = node.syncing === undefined ? '' : node.syncing ? t('同步') : t('本机')
        target.add(new Option([node.title, suffix].filter(Boolean).join(' · '), node.id))
      }
      status.textContent = nodes.length ? '' : t('没有可写入的位置，请改用 HTML。')
      selectMode(direct)
    })
}

function confirmWrite(parent, locationName, root, plan) {
  dialog(
    t('确认写入浏览器？'),
    `<div class="browser-preview"><strong>${e(locationName)} → ${e(root)}</strong>
      <span>${t('将写入 {0} 条书签，共 {1} 个分类。', plan.total, plan.folders.length)}</span></div>
      <p>${isDemo() ? t('当前为示例数据。') : ''}${t('只会新建文件夹和书签，不会覆盖或删除原书签。')}</p>
      <p id="write-status" role="status"></p>`,
    t('确认写入'),
    () => {
      const status = $('#write-status')
      const form = modal.querySelector('form')
      if (form.dataset.writing) return false
      form.dataset.writing = 'true'
      for (const button of form.querySelectorAll('button')) button.disabled = true
      const preventClose = (ev) => ev.preventDefault()
      modal.addEventListener('cancel', preventClose)
      window.addEventListener('beforeunload', preventClose)
      const progress = (n) => (status.textContent = t('正在写入 {0} / {1}，请勿关闭此页。', n, plan.total))
      progress(0)
      writeBookmarks(bookmarks, parent, root, plan, progress).then((result) => {
        modal.removeEventListener('cancel', preventClose)
        window.removeEventListener('beforeunload', preventClose)
        const message = {
          done: t('已写入 {0} 条书签。', result.written),
          conflict: t('已存在同名文件夹。请更换名称后再写入。'),
          failed: t('无法写入，请检查书签权限和保存位置。'),
          partial: t('写入中断，已添加 {0} 条。请先检查新文件夹，避免重复添加。', result.written),
        }[result.status]
        dialog(
          result.status === 'done' ? t('写入完成') : t('未完成写入'),
          `<p>${e(message)}</p><p>${e(locationName)} → ${e(root)}</p>${result.status === 'conflict' ? `<button type="button" class="btn" data-act="export">${t('重新选择')}</button>` : ''}`,
        )
      })
      return false
    },
  )
}
function importItems(items, source, fromBrowser = false) {
  const customNames = (rows) => rows.map((i) => i.cat).filter((c) => !Object.hasOwn(palette, c))
  function replace() {
    data = { file: source, items, custom: [...new Set(customNames(items))] }
    backup = null
    sort = 0
    resetView()
    save()
    toast(() => t('已导入 {0} 条书签', items.length))
  }
  if (isDemo() && !fromBrowser) return replace()
  const fresh = isDemo() ? null : newBookmarks(data.items, items)
  const summary = fromBrowser
    ? `<div class="browser-preview"><strong>${e(sourceLabel(source))}</strong>
        <span>${t('共 {0} 条书签 · {1} 组重复网址 · {2} 条待确认', items.length, duplicates(items).length, items.filter((i) => i.cat === pending).length)}</span></div>
        <p>${t('只读取本机书签。导入后将在拾签中整理，浏览器原书签保持不变。')}</p>`
    : `<p>${t('文件「{0}」有 {1} 条书签。', e(source), items.length)}</p>`
  if (!fresh) {
    dialog(t('读取浏览器书签'), summary, t('导入 {0} 条书签', items.length), replace)
    return
  }
  dialog(
    fromBrowser ? t('读取浏览器书签') : t('导入书签'),
    summary +
      `<label>${t('导入方式')}<select name="mode">
      <option value="append">${t('只追加新网址（{0} 条）', fresh.length)}</option>
      <option value="replace">${t('替换整个书签库（{0} 条）', items.length)}</option></select></label>
      <p>${t('追加保留已有分类、规则和星标，跳过重复网址。替换会清除应用内原有的 {0} 条书签、规则和手动调整，请先导出备份。', data.items.length)}</p>`,
    t('确认导入'),
    ({ mode }) => {
      if (mode === 'replace') return replace()
      if (!fresh.length) return toast(() => t('没有新网址，保留原书签库'))
      change(
        () => t('已追加 {0} 条新书签', fresh.length),
        () => {
          applyRules(fresh, data.rules || [])
          data.items = data.items.concat(fresh)
          data.custom = [...new Set([...data.custom, ...customNames(fresh)])]
          data.file = '合并的书签库'
        },
      )
      resetView()
    },
  )
}
async function loadFile(file) {
  if (!file) return
  try {
    if (!/\.html?$/i.test(file.name)) throw Error('请选择 HTML 格式的书签文件')
    importItems(parseBookmarks(await file.text()), file.name)
  } catch (error) {
    dialog(t('无法导入'), '<p>' + e(t(error.message)) + '</p>')
  }
}
function importBrowserRows(rows, source) {
  if (!rows.length) return browserFallback(t('此配置没有可用书签，当前书签库保持不变。'))
  const items = rows.map((row, index) => ({
    ...row,
    id: index + 1,
    icon: '',
    star: false,
    ...classify(row),
  }))
  importItems(items, source, true)
}
function browserFallback(message) {
  const localLink =
    location.protocol === 'file:'
      ? `<p><a href="http://127.0.0.1:4391/" target="_blank" rel="noopener">${t('打开本机版拾签')}</a>${t(' 可自动查找浏览器。在 Mac 上双击「启动拾签.command」，或在项目目录运行 npm start。')}</p>`
      : ''
  dialog(
    t('读取浏览器书签'),
    `<p>${e(message)}</p>${localLink}
    <p>${t('也可以手动选择 Chrome 配置目录中无扩展名的 Bookmarks 文件。Mac 默认路径为')}</p>
    <p><code>~/Library/Application Support/Google/Chrome/Default/Bookmarks</code></p>
    <div class="browser-actions">
    <button type="button" class="btn orange" data-act="native-file">${t('选择 Bookmarks 文件')}</button>
    <button type="button" class="btn" data-act="import">${t('导入 HTML')}</button></div>`,
  )
}
async function browserAPI(id) {
  const response = await fetch('/api/browser/' + encodeURIComponent(id), {
    method: 'POST',
    mode: 'same-origin',
    referrerPolicy: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'X-Shiqian': 'read' },
    signal: AbortSignal.timeout(15000),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error()
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}
async function readBrowser(profile) {
  if (!bookmarks && (location.protocol !== 'http:' || location.hostname !== '127.0.0.1')) {
    return browserFallback(t('当前为独立文件模式。你可以选择本机书签文件，无需先从 Chrome 导出。'))
  }
  dialog(t('读取浏览器书签'), `<p id="reading" role="status">${t('正在读取本机书签…')}</p>`)
  const reading = $('#reading')
  const active = () => modal.open && reading.isConnected
  try {
    if (bookmarks) {
      const rows = await readBookmarks(bookmarks)
      if (active()) importBrowserRows(rows, '当前浏览器')
      return
    }
    if (!profile) {
      const { profiles } = await browserAPI('profiles')
      if (!active()) return
      if (!profiles.length) return browserFallback(t('未找到可读取的浏览器配置，请检查配置目录和本机权限。'))
      if (profiles.length > 1) {
        dialog(
          t('选择浏览器'),
          `<label>${t('浏览器配置')}<select name="profile">${profiles
            .map((p, i) => '<option value="' + i + '">' + e(sourceLabel(p.label)) + '</option>')
            .join('')}</select></label>
          <p>${t('仅读取所选配置中的书签，下一步可预览数量。')}</p>`,
          t('读取书签'),
          ({ profile }) => {
            readBrowser(profiles[Number(profile)])
            return false
          },
        )
        return
      }
      profile = profiles[0]
    }
    const { rows } = await browserAPI(profile.id)
    if (active()) importBrowserRows(rows, profile.label)
  } catch (err) {
    if (active())
      browserFallback(
        bookmarks
          ? t('无法读取，请检查扩展的书签权限。')
          : t('本机读取服务不可用，请检查拾签服务是否已启动。'),
      )
  }
}
$('#native-file').onchange = async (ev) => {
  const file = ev.target.files[0]
  ev.target.value = ''
  if (!file) return
  try {
    importBrowserRows(chromiumRows(JSON.parse(await file.text())), file.name)
  } catch {
    browserFallback(t('文件无法读取，请选择浏览器的 Bookmarks 文件。'))
  }
}
function dedup() {
  const remove = new Set()
  for (const group of groups) {
    const keep = group.find((i) => i.star) || group[0]
    for (const i of group) if (i !== keep) remove.add(i.id)
  }
  dialog(
    t('合并重复书签？'),
    `<p>${t('整理 {0} 组重复网址，移除 {1} 条。优先保留每组第一条星标书签，否则保留最早导入的一条。', groups.length, remove.size)}</p><p>${t('网址参数、锚点或协议不同的链接会分别保留。')}</p>`,
    t('确认去重'),
    () =>
      change(
        () => t('已去除 {0} 条重复书签', remove.size),
        () => (data.items = data.items.filter((i) => !remove.has(i.id))),
      ),
  )
}
function guide() {
  dialog(
    t('使用指南'),
    `<h3>${t('1. 获取浏览器书签')}</h3>
<p>${t('点击「读取浏览器书签」并确认数量。读取和整理不会更改原书签。')}</p>
<p>${t('也可以在 Chrome 书签管理器的 ⋮ 菜单中选择「导出书签」。')}</p>
<h3>${t('2. 导入并整理')}</h3>
<p>${t('拖入 HTML 或点击「导入 HTML」。拾签按域名、标题、路径和原文件夹分类，不访问网站。点击分类标签调整分类，编辑时可查看依据。勾选多条可批量移动。')}</p>
<h3>${t('3. 导回 Chrome')}</h3>
<p>${t('检查「待确认」和「重复书签」，点击「导出」。扩展版可以直接写入新文件夹，也可以下载 HTML 后在浏览器中导入。')}</p>
<h3>${t('4. 下次只整理新增的网址')}</h3>
<p>${t('再次读取浏览器或导入文件时，选择「只追加新网址」，保留已有分类和星标。')}</p>
<h3>${t('隐私和存储')}</h3>
<p>${t('书签仅保存在当前浏览器。移动应用文件、清理浏览器数据或退出隐私模式可能导致本地数据不可用。请及时导出备份。点击链接会打开目标网站。')}</p>
`,
  )
}

document.addEventListener('click', async (ev) => {
  const btn = ev.target.closest('[data-act]')
  if (!menu.contains(ev.target)) menu.hidden = true
  if (!btn) return
  if (btn.tagName === 'BUTTON') ev.preventDefault()
  const { act, id } = btn.dataset
  const ids = id ? new Set([Number(id)]) : new Set(selected)
  const item = find(id)
  menu.hidden = true
  switch (act) {
    case 'nav':
      document.body.classList.add('show-nav')
      break
    case 'close-nav':
      document.body.classList.remove('show-nav')
      break
    case 'view':
      resetView(id)
      break
    case 'cancel':
      modal.close()
      break
    case 'help':
      guide()
      break
    case 'rules':
      ruleDialog()
      break
    case 'browser':
      readBrowser()
      break
    case 'native-file':
      modal.close()
      $('#native-file').click()
      break
    case 'import':
      if (modal.open) modal.close()
      $('#file').click()
      break
    case 'export':
      exportDialog()
      break
    case 'clear':
      dialog(
        t('清空应用中的书签？'),
        `<p>${t('本地保存的书签和调整将被清空，页面会回到示例模式。此操作无法撤销，不影响 Chrome 和已下载的文件。')}</p>`,
        t('清空本地数据'),
        async () => {
          try {
            await storage('delete')
          } catch {
            toast(() => t('本地存储不可用，清空失败'))
            return
          }
          data = { items: structuredClone(sample), custom: [], file: '' }
          translateSample(data.items)
          backup = null
          showStatus('仅在本地处理')
          sort = 0
          resetView()
          toast(() => t('已清空本地数据'))
        },
      )
      break
    case 'list':
    case 'grid':
      grid = act === 'grid'
      render()
      break
    case 'sort':
      pop(btn, sorts.map((s, n) => action('sort-by', t(s), n === sort ? 'check' : '', n)).join(''))
      break
    case 'sort-by':
      sort = Number(id)
      page = 1
      render()
      break
    case 'star':
      change(
        () => (item.star ? t('已添加星标') : t('已取消星标')),
        () => {
          item.star = !item.star
        },
      )
      break
    case 'new':
      categoryDialog()
      break
    case 'rename':
      categoryDialog(null, true)
      break
    case 'move':
      pop(
        btn,
        action('new-move', t('新建分类'), 'plus', id || '') +
          allCats()
            .map(
              (name) =>
                `<button data-act="assign" data-id="${id || ''}" data-name="${e(name)}"><span class="dot" style="background:${colors(name)[0]}"></span><span class="cut">${e(category(name))}</span>${item?.cat === name ? icon('check', 14) : ''}</button>`,
            )
            .join(''),
      )
      break
    case 'assign':
      moveTo(ids, btn.dataset.name)
      break
    case 'new-move':
      categoryDialog(ids)
      break
    case 'more':
      pop(
        btn,
        action('edit', t('编辑书签'), 'pencil', id) +
          action('copy', t('复制网址'), 'link-2', id) +
          action('remove', t('移除书签'), 'trash-2', id),
      )
      break
    case 'edit':
      edit(item)
      break
    case 'copy':
      try {
        await navigator.clipboard.writeText(item.url)
        toast(() => t('网址已复制'))
      } catch {
        dialog(t('复制网址'), '<input type="text" readonly value="' + e(item.url) + '">')
      }
      break
    case 'deselect':
      selected.clear()
      render()
      break
    case 'remove':
      dialog(
        t('移除书签？'),
        `<p>${t('从应用中移除选中的 {0} 条书签，不影响 Chrome 原书签。', ids.size)}</p>`,
        t('移除'),
        () =>
          change(
            () => t('已移除 {0} 条书签', ids.size),
            () => (data.items = data.items.filter((i) => !ids.has(i.id))),
          ),
      )
      break
    case 'undo':
      if (backup) {
        data = backup
        backup = null
        resetView()
        save()
        toast(() => t('已撤销'))
      }
      break
    case 'dedup':
      dedup()
      break
    case 'prev':
    case 'next':
      page += act === 'prev' ? -1 : 1
      render()
      $('.toolbar').scrollIntoView({ block: 'start' })
      break
  }
})
document.addEventListener('change', (ev) => {
  const key = ev.target.dataset.check
  if (!key) return
  for (const id of key === 'all' ? visible.map((i) => i.id) : [Number(key)])
    ev.target.checked ? selected.add(id) : selected.delete(id)
  render()
})
search.oninput = () => {
  selected.clear()
  page = 1
  menu.hidden = true
  render()
}
$('#file').onchange = (ev) => {
  loadFile(ev.target.files[0])
  ev.target.value = ''
}
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    menu.hidden = true
    document.body.classList.remove('show-nav')
    $('#drop').style.display = 'none'
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k' && !modal.open) {
    ev.preventDefault()
    search.focus()
    search.select()
  }
})
window.addEventListener('resize', () => (menu.hidden = true))
document.addEventListener(
  'scroll',
  (ev) => {
    if (ev.target !== menu) menu.hidden = true
  },
  true,
)
window.ondragover = (ev) => {
  ev.preventDefault()
  if (!modal.open && ev.dataTransfer.types.includes('Files')) $('#drop').style.display = 'flex'
}
window.ondragleave = (ev) => {
  if (!ev.relatedTarget) $('#drop').style.display = 'none'
}
window.ondrop = (ev) => {
  ev.preventDefault()
  $('#drop').style.display = 'none'
  if (!modal.open) loadFile(ev.dataTransfer.files[0])
}
async function init() {
  let preference
  try {
    preference = localStorage.getItem(languageKey)
  } catch {}
  applyLanguage(chooseLanguage(preference, navigator.language))
  try {
    const saved = await storage('get')
    if (saved) {
      data = saved
      showStatus('已保存在此浏览器')
    }
  } catch {
    showStatus('临时模式，请及时导出')
  }
  render()
}
init()
