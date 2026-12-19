import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, mkdir, readFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromiumRows } from '../src/chromium.js'
import { classify, newBookmarks, toHTML, parseBookmarks } from '../src/core.js'
import { discover, readSource } from '../browser-source.mjs'
import { createApp } from '../server.mjs'

const folder = (name, ...children) => ({ type: 'folder', name, children })
const link = (name, url) => ({
  type: 'url',
  name,
  url,
  date_added: '13344473600000000',
  meta_info: { extra: 'private' },
})
const fixture = {
  roots: {
    bookmark_bar: folder('书签栏', folder('研发 & 学习', link('GitHub', 'https://github.com/a/b?x=1&y=2'))),
    other: folder('其他', link('', 'https://figma.com'), { type: 'url', url: '' }),
    synced: folder('移动设备', { ...link('课程', 'https://coursera.org'), date_added: '0' }),
  },
}
async function setup(t) {
  const base = await mkdtemp(join(tmpdir(), 'shiqian-'))
  t.after(() => rm(base, { recursive: true, force: true }))
  const file = join(base, 'Default', 'Bookmarks')
  await mkdir(join(base, 'Default'))
  await writeFile(file, JSON.stringify(fixture))
  return { base, file, dirs: [{ browser: 'Chrome', base }] }
}
test('原生书签保留目录、顺序和时间，可继续分类、追加和往返 HTML', () => {
  const rows = chromiumRows(fixture)
  assert.deepEqual(
    rows.map((r) => r.folder),
    ['书签栏 / 研发 & 学习', '其他', '移动设备'],
  )
  assert.deepEqual(
    rows.map((r) => r.date),
    [1700000000, 1700000000, 0],
  )
  assert.equal(rows[1].title, rows[1].url)
  assert.deepEqual(Object.keys(rows[0]).sort(), ['date', 'folder', 'title', 'url'])
  const items = rows.map((row, i) => ({ ...row, id: i + 1, ...classify(row) }))
  assert.deepEqual(
    items.map((i) => i.cat),
    ['开发编程', '设计素材', '学习教育'],
  )
  assert.equal(newBookmarks(items, items).length, 0)
  assert.deepEqual(
    parseBookmarks(toHTML(items)).map((i) => i.url),
    rows.map((r) => r.url),
  )
  assert.deepEqual(chromiumRows({ roots: { other: folder('空目录') } }), [])
  assert.throws(() => chromiumRows({}))
})
test('只读取标准配置中的书签，排除备份、无关目录和文件链接', async (t) => {
  const { base, file, dirs } = await setup(t)
  await writeFile(file + '.bak', '{}')
  await mkdir(join(base, 'Profile 2'))
  await writeFile(join(base, 'Profile 2', 'Bookmarks'), JSON.stringify(fixture))
  await mkdir(join(base, 'Unrelated'))
  await writeFile(join(base, 'Unrelated', 'Bookmarks'), '{}')
  await symlink(file, join(base, 'Default', 'AccountBookmarks'))
  const sources = await discover(dirs)
  assert.deepEqual(
    sources.map((s) => s.label),
    ['Chrome · 默认配置', 'Chrome · Profile 2'],
  )
  const before = await readFile(file, 'utf8')
  assert.equal((await readSource(sources[0])).length, 3)
  assert.equal(await readFile(file, 'utf8'), before)
  await writeFile(file, 'not JSON')
  await assert.rejects(readSource(sources[0]))
})
test('本机接口只响应同源读取，返回书签必要字段并拒绝其他路径', async (t) => {
  const { base, dirs } = await setup(t)
  const server = createApp(dirs)
  await new Promise((resolve, reject) => server.on('error', reject).listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const post = (key, headers = {}) =>
    fetch(origin + '/api/browser/' + key, {
      method: 'POST',
      headers: { 'X-Shiqian': 'read', Origin: origin, ...headers },
    })
  assert.equal((await post('profiles', { Origin: 'https://example.org' })).status, 403)
  assert.equal((await post('profiles', { 'X-Shiqian': '' })).status, 403)
  assert.equal((await fetch(origin + '/api/browser/profiles')).status, 403)
  assert.equal((await post('missing')).status, 404)
  assert.equal((await post('Chrome-Default-Bookmarks%2fother')).status, 404)
  const { profiles } = await (await post('profiles')).json()
  assert.equal(profiles.length, 1)
  assert.equal(JSON.stringify(profiles).includes(base), false)
  const response = await post(profiles[0].id)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual((await response.json()).rows, chromiumRows(fixture))
})
