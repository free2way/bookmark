// Chromium stores microseconds since 1601-01-01. Preserve whole Unix seconds as in HTML.
function addedAt(value) {
  if (!/^\d{1,18}$/.test(value)) return 0
  const seconds = BigInt(value) / 1000000n - 11644473600n
  return seconds > 0n && seconds < 100000000000n ? Number(seconds) : 0
}

// Return only fields needed by the organizer, never the browser's metadata or identifiers.
export function chromiumRows(document) {
  if (!document?.roots || typeof document.roots !== 'object') throw Error('无法识别书签文件。')
  const rows = []
  const stack = Object.values(document.roots)
    .reverse()
    .map((node) => ({ node, folder: '' }))
  while (stack.length) {
    const { node, folder } = stack.pop()
    const name = typeof node?.name === 'string' ? node.name.trim() : ''
    if (node?.type === 'folder' && Array.isArray(node.children)) {
      const path = [folder, name].filter(Boolean).join(' / ')
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push({ node: node.children[i], folder: path })
      }
    } else if (node?.type === 'url' && typeof node.url === 'string' && node.url.trim()) {
      const url = node.url.trim()
      rows.push({ url, title: name || url, date: addedAt(node.date_added), folder })
    }
  }
  return rows
}
