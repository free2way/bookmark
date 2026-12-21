import translations from './translations.json' with { type: 'json' }
import { palette } from './core.js'

export const locales = { zh: 'zh-CN', en: 'en-US', ja: 'ja-JP' }
export function chooseLanguage(saved, browser) {
  if (Object.hasOwn(locales, saved)) return saved
  const base = browser?.split('-')[0].toLowerCase()
  return Object.hasOwn(locales, base) ? base : 'zh'
}
export let lang = 'zh'
export function setLanguage(value) {
  lang = chooseLanguage(value)
}

// The original Simplified Chinese strings double as keys. Never translate arbitrary user input.
export function t(key, ...values) {
  const pair = Object.hasOwn(translations, key) ? translations[key] : null
  const template = lang === 'zh' || !pair ? key : pair[lang === 'en' ? 0 : 1]
  return values.length ? template.replace(/\{(\d+)\}/g, (_, i) => values[i]) : template
}
export const category = (key) => (Object.hasOwn(palette, key) ? t(key) : key)
export function reasonLabel(value) {
  const [label, ...detail] = value.split(' · ')
  return [t(label), ...detail].join(' · ')
}
export function sourceLabel(source) {
  if (source === '合并的书签库' || source === '当前浏览器') return t(source)
  return source.replace(
    /^(Chrome|Edge|Brave|Chromium) · (默认配置|Profile \d+)( · 账号书签)?$/,
    (_, name, profile, account) => [name, t(profile), ...(account ? [t('账号书签')] : [])].join(' · '),
  )
}
