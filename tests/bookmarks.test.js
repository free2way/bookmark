import test from 'node:test'
import assert from 'node:assert/strict'
import { destinations, planWrite, readBookmarks, writeBookmarks } from '../src/bookmarks.js'

const items = [
  { title: 'First', url: 'https://example.org/a?x=1#top', cat: 'A' },
  { title: 'Second', url: 'http://example.org', cat: 'B' },
  { title: 'Third', url: 'https://example.org/a?x=1#top', cat: 'A' },
  ...['javascript:alert(1)', 'data:text/html,test', 'file:///local', 'chrome://settings', 'invalid'].map(
    (url) => ({ title: 'Skipped', url, cat: 'Other' }),
  ),
]
const plan = planWrite(items, (name) => 'Category ' + name)
function fixture() {
  const tree = {
    id: '0',
    title: '',
    children: [
      {
        id: '11',
        title: 'Bookmarks',
        children: [
          {
            id: '12',
            title: 'Existing',
            children: [
              { id: '13', title: 'Original', url: 'https://example.com/', dateAdded: 1700000000123 },
            ],
          },
        ],
      },
      { id: '14', title: 'Policy', unmodifiable: 'managed', children: [] },
      { id: '15', title: 'Enterprise', folderType: 'managed', children: [] },
    ],
  }
  const all = [tree, ...tree.children]
  const api = {
    async getTree() {
      return [tree]
    },
    async getChildren(id) {
      return all.find((n) => n.id === id).children
    },
    async create(params) {
      const node = { id: String(all.length + 100), ...params }
      if (!node.url) node.children = []
      const children = await api.getChildren(node.parentId)
      children.push(node)
      all.push(node)
      return node
    },
  }
  return api
}

test('扩展按树序读取当前配置，过滤受管理的写入位置', async () => {
  const api = fixture()
  assert.deepEqual(
    (await destinations(api)).map((n) => n.id),
    ['11'],
  )
  assert.deepEqual(await readBookmarks(api), [
    { title: 'Original', url: 'https://example.com/', date: 1700000000, folder: 'Bookmarks / Existing' },
  ])
})

test('仅新建分类及 HTTP(S) 书签，保留原始数据、分类顺序和重复项', async () => {
  assert.equal(plan.skipped, 5)
  assert.equal(plan.total, 3)
  const api = fixture()
  const original = structuredClone((await api.getChildren('11'))[0])
  const progress = []
  const result = await writeBookmarks(api, '11', 'New', plan, (n) => progress.push(n))
  assert.deepEqual(result, { status: 'done', written: 3 })
  assert.deepEqual(progress, [1, 2, 3])
  const [previous, root] = await api.getChildren('11')
  assert.deepEqual(previous, original)
  assert.equal(root.title, 'New')
  assert.deepEqual(
    root.children.map((n) => n.title),
    ['Category A', 'Category B'],
  )
  assert.deepEqual(
    root.children[0].children.map((n) => n.title),
    ['First', 'Third'],
  )
  assert.equal(root.children[0].children[0].url, items[0].url)
})

test('无有效链接、位置失效、重名或无权限时不写入', async () => {
  const api = fixture()
  const before = structuredClone(await api.getTree())
  assert.equal((await writeBookmarks(api, '11', 'Existing', plan)).status, 'conflict')
  assert.equal((await writeBookmarks(api, '14', 'New', plan)).status, 'failed')
  assert.equal((await writeBookmarks(api, '11', 'New', planWrite([], String))).status, 'failed')
  api.create = async () => {
    throw Error('Permission denied')
  }
  assert.equal((await writeBookmarks(api, '11', 'New', plan)).status, 'failed')
  assert.deepEqual(await api.getTree(), before)
})

test('写入中断时报告实际完成数量，保留已有内容', async () => {
  const api = fixture()
  const create = api.create
  api.create = async (params) => {
    if (params.title === 'Third') throw Error('Unavailable')
    return create(params)
  }
  assert.deepEqual(await writeBookmarks(api, '11', 'New', plan), { status: 'partial', written: 1 })
  assert.equal((await api.getChildren('11'))[1].children[0].children.length, 1)
})
