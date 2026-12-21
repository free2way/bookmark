import { getURL } from './core.js'

// Bridge only inside our own extension page. No content scripts or web messaging.
export const bookmarks =
  globalThis.location?.protocol === 'chrome-extension:' ? globalThis.chrome?.bookmarks : null

export async function readBookmarks(api) {
  const [tree] = await api.getTree()
  const rows = []
  function visit(node, path) {
    if (node.url) {
      rows.push({
        url: node.url,
        title: node.title || node.url,
        folder: path.join(' / '),
        date: Math.floor((node.dateAdded || 0) / 1000),
      })
    } else {
      const next = node.title ? [...path, node.title] : path
      for (const child of node.children || []) visit(child, next)
    }
  }
  visit(tree, [])
  return rows
}

export async function destinations(api) {
  return (await api.getChildren('0')).filter(
    (node) => !node.url && !node.unmodifiable && node.folderType !== 'managed',
  )
}

export function planWrite(items, label) {
  const folders = new Map()
  let total = 0
  for (const item of items) {
    const url = getURL(item.url)
    if (!url || !['http:', 'https:'].includes(url.protocol)) continue
    if (!folders.has(item.cat)) folders.set(item.cat, { title: label(item.cat), links: [] })
    folders.get(item.cat).links.push({ title: item.title, url: url.href })
    total++
  }
  return { folders: [...folders.values()], total, skipped: items.length - total }
}

// Only ever create nodes. If a browser rejects a write, report the partial result
// without deleting folders which may now contain the user's own changes.
export async function writeBookmarks(api, parentId, title, plan, onProgress) {
  let created = false
  let written = 0
  try {
    if (!title.trim() || !plan.total || !(await destinations(api)).some((node) => node.id === parentId))
      return { status: 'failed', written }
    const children = await api.getChildren(parentId)
    if (children.some((node) => !node.url && node.title === title)) return { status: 'conflict', written }
    const root = await api.create({ parentId, title })
    created = true
    for (const folder of plan.folders) {
      const group = await api.create({ parentId: root.id, title: folder.title })
      for (const link of folder.links) {
        await api.create({ parentId: group.id, ...link })
        written++
        onProgress?.(written)
      }
    }
    return { status: 'done', written }
  } catch {
    return { status: created ? 'partial' : 'failed', written }
  }
}
