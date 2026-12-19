import test from 'node:test'
import assert from 'node:assert/strict'
import { classify, parseBookmarks, duplicates, toHTML, newBookmarks, applyRules } from '../src/core.js'
const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE><H1>Bookmarks</H1>
<DL><p>
  <DT><H3 PERSONAL_TOOLBAR_FOLDER="true">书签栏</H3>
  <DL><p>
    <DT><A HREF="https://www.coursera.org/" ADD_DATE="1710098000" ICON="data:image/png;base64,aGVsbG8=">Coursera | 在线课程</A>
    <DT><H3>研发 &amp; 技术</H3>
    <DL><p>
      <DT><A HREF="https://github.com/abc/gpt_image_2?x=1&amp;y=2#test">示例 &lt;项目&gt; &amp; &quot;标题&quot;</A>
      <DT><A HREF="https://github.com/abc/test">AWS Local Emulator</A>
    </DL><p>
    <DT><A HREF="https://www.coursera.org">Learner Dashboard Page</A>
  </DL><p>
  <DT><A HREF="https://unknown.example/">首页</A>
</DL><p>`
test('Chrome 格式、嵌套回退、根目录、实体、日期和图标', () => {
  const rows = parseBookmarks(html)
  assert.equal(rows.length, 5)
  assert.deepEqual(
    rows.map((i) => i.folder),
    ['书签栏', '书签栏 / 研发 & 技术', '书签栏 / 研发 & 技术', '书签栏', ''],
  )
  assert.equal(rows[1].url, 'https://github.com/abc/gpt_image_2?x=1&y=2#test')
  assert.equal(rows[1].title, '示例 <项目> & "标题"')
  assert.equal(rows[0].date, 1710098000)
  assert.ok(rows[0].icon)
  assert.deepEqual(
    rows.map((i) => i.cat),
    ['学习教育', 'AI 工具', '云服务与运维', '学习教育', '待确认'],
  )
})
test('标题、URL、原始时间、图标完整往返，手动分类按新文件夹导出', () => {
  const rows = parseBookmarks(html)
  rows[1].cat = '我的 <AI> & 设计'
  const out = toHTML(rows, '整理 & 归档')
  assert.ok(out.startsWith('<!DOCTYPE NETSCAPE-Bookmark-file-1>'))
  const result = parseBookmarks(out)
  assert.equal(result.length, rows.length)
  for (const { title, url, icon, cat, date } of rows) {
    const x = result.find((i) => i.url === url)
    assert.equal(x.cat, cat)
    assert.deepEqual(
      [x.title, x.url, x.icon, x.date, x.folder],
      [title, url, icon, date, '整理 & 归档 / ' + cat],
    )
  }
})
test('相同网址归组，保留不同路径、协议、查询和锚点', () => {
  const items = [
    'https://Example.org',
    'https://example.org/',
    'https://example.org/?v=1',
    'https://example.org/#a',
    'http://example.org/',
    'https://example.org/a',
  ].map((url) => ({ url }))
  assert.deepEqual(duplicates(items), [items.slice(0, 2)])
})
test('平台内分流、已知域名边界和本地工具', () => {
  for (const [url, title, cat] of [
    ['github.com/a/b', 'Claude Code Tips', 'AI 工具'],
    ['github.com/a/b', 'Public APIs', '开发编程'],
    ['github.com/a/b', '美股监控 AI 翻译', '金融投资'],
    ['github.com/a/b', 'A PDF editor', '实用工具'],
    ['cloud.tencent.com', '大模型 API', 'AI 工具'],
    ['example.org', 'Oracle 19c ADG 搭建', '云服务与运维'],
    ['example.org', 'linkding', '实用工具'],
    ['www.pexels.com', 'Stock Photos', '设计素材'],
    ['ipcheck.ing', 'IPCheck', '网络工具'],
    ['outlook.office.com', 'Mail', '效率办公'],
    ['notgithub.com', '主页', '待确认'],
    ['github.com.example.com', '主页', '待确认'],
    ['www.deeplearning.ai', 'Start or Advance Your Career in AI', '学习教育'],
  ])
    assert.equal(classify({ url: 'https://' + url, title }).cat, cat, title)
})
test('不执行导入内容，拒绝非书签文件和外部图标', () => {
  assert.throws(() => parseBookmarks('<html><a href="https://example.com">news</a>'))
  assert.throws(() => parseBookmarks('<DL></DL>'))
  const [item] = parseBookmarks(
    '<DL><DT><A HREF="javascript:alert(1)" ICON="https://example.com/a.png">&lt;svg onload=alert(1)&gt;</A></DL>',
  )
  assert.equal(item.cat, '待确认')
  assert.equal(item.icon, '')
  assert.ok(!toHTML([item]).includes('<svg'))
})
test('批量导入与导出 5000 条', () => {
  const items = Array.from({ length: 5000 }, (_, id) => ({
    url: 'https://github.com/example/' + id,
    title: 'test ' + id,
    cat: '开发编程',
  }))
  const result = parseBookmarks(toHTML(items))
  assert.equal(result.length, 5000)
  assert.equal(result[4999].url, items[4999].url)
})
test('追加只取唯一新网址，保留已有分类、星标和不连续的编号', () => {
  const rows = parseBookmarks(html)
  const original = [{ ...rows[0], star: true, cat: '自定义', id: 8 }]
  const fresh = newBookmarks(original, rows.concat(rows))
  assert.deepEqual(
    fresh.map((i) => i.id),
    [9, 10, 11],
  )
  assert.deepEqual(
    fresh.map((i) => i.url),
    [rows[1].url, rows[2].url, rows[4].url],
  )
  assert.deepEqual(original, [{ ...rows[0], star: true, cat: '自定义', id: 8 }])
  assert.equal(newBookmarks(original.concat(fresh), rows).length, 0)
})
test('按优先级应用关键词规则，可删除回退，不覆盖手动调整或拾签文件', () => {
  const rows = parseBookmarks(html)
  const exported = parseBookmarks(toHTML(rows))[0]
  rows.push(exported)
  rows[1].reason = '手动指定'
  const rules = [
    { term: 'EMULATOR', cat: '模拟器' },
    { term: 'github.com', cat: '项目' },
    { term: 'coursera', cat: '课程' },
  ]
  assert.equal(applyRules(rows, rules), 3)
  assert.deepEqual(
    rows.map((i) => i.cat),
    ['课程', 'AI 工具', '模拟器', '课程', '待确认', '学习教育'],
  )
  assert.equal(applyRules(rows, []), 3)
  assert.equal(rows[2].cat, '云服务与运维')
})
