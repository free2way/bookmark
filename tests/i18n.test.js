import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { classify, palette, parseBookmarks, toHTML } from '../src/core.js'
import { category, chooseLanguage, reasonLabel, setLanguage, sourceLabel, t } from '../src/i18n.js'
import { sample, translateSample } from '../src/sample.js'
import translations from '../src/translations.json' with { type: 'json' }

test('优先使用保存的语言，其次使用浏览器语言，其他情况回退到简体中文', () => {
  assert.equal(chooseLanguage('zh', 'ja-JP'), 'zh')
  assert.equal(chooseLanguage('bad', 'en-GB'), 'en')
  assert.equal(chooseLanguage(null, 'ja'), 'ja')
  assert.equal(chooseLanguage(null, 'zh-Hant'), 'zh')
  assert.equal(chooseLanguage('constructor', 'fr-FR'), 'zh')
})

test('页面、分类和示例的翻译完整，英日文保留所有插值参数', () => {
  const read = (file) => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
  const page = read('page.html')
  const keys = [
    ...Object.keys(palette),
    ...sample.flatMap((item) => [item.title, item.folder]),
    ...Array.from(page.matchAll(/(?:data-i18n>|<title>)([^<]+)/g), (m) => m[1]),
    ...Array.from(page.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g), (m) => m[1]),
    ...Array.from(read('main.js').matchAll(/\b(?:t|showStatus)\('([^']+)'/g), (m) => m[1]),
  ]
  for (const key of keys) {
    if (/\p{Script=Han}/u.test(key)) assert.ok(Object.hasOwn(translations, key), key)
  }
  const slots = (text) => (text.match(/\{\d+\}/g) || []).sort()
  for (const [key, pair] of Object.entries(translations)) {
    assert.equal(pair.length, 2)
    for (const label of pair) {
      assert.ok(label.trim(), key)
      assert.deepEqual(slots(label), slots(key), key)
    }
  }
})

test('切换语言时仅改变内置标签，保留自定义内容、关键词和已编辑的示例标题', () => {
  const rows = structuredClone(sample)
  rows[1].title = '个人主页'
  rows[1].editedTitle = true
  setLanguage('en')
  translateSample(rows)
  assert.equal(rows[0].title, 'GitHub · Developer community')
  assert.equal(rows[1].title, '个人主页')
  assert.equal(category('分类规则'), '分类规则')
  assert.equal(reasonLabel('自定义关键词 · 学习 · 工作'), 'Custom keyword · 学习 · 工作')
  assert.equal(sourceLabel('Chrome · 默认配置 · 账号书签'), 'Chrome · Default · Account bookmarks')
  assert.equal(t('选择 {0}', '$& {1}'), 'Select $& {1}')
  setLanguage('ja')
  translateSample(rows)
  assert.equal(rows[0].folder, '開発')
  assert.equal(rows[1].title, '个人主页')
  assert.equal(category('设计素材'), 'デザイン')
  assert.equal(sourceLabel('学习.html'), '学习.html')
})

test('按当前语言导出分类，跨语言导入还原内置分类和自定义文件夹', () => {
  const rows = [...Object.keys(palette), '设计 & Work'].map((cat, n) => ({
    cat,
    title: '个人主页',
    url: 'https://example.org/' + n,
  }))
  for (const lang of ['zh', 'en', 'ja']) {
    setLanguage(lang)
    const exported = toHTML(rows, 'Test', category)
    const folders = rows.map((row) => 'Test / ' + category(row.cat))
    setLanguage('zh')
    const result = parseBookmarks(exported)
    assert.deepEqual(
      result.map((row) => row.folder),
      folders,
    )
    assert.deepEqual(
      result.map((row) => row.cat),
      rows.map((row) => row.cat),
    )
    assert.ok(result.every((row) => row.title === '个人主页'))
  }
})

test('日文标题及文件夹参与自动分类', () => {
  const url = 'https://example.org/'
  assert.equal(classify({ url, title: '機械学習の入門' }).cat, 'AI 工具')
  assert.equal(classify({ url, title: 'トップ', folder: 'プログラミング' }).cat, '开发编程')
  assert.equal(classify({ url, title: '株式投資' }).cat, '金融投资')
})
