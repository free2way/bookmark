import { readdir, open, lstat } from 'node:fs/promises'
import { constants } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chromiumRows } from './src/chromium.js'

export function browserDirs(platform = process.platform, home = homedir()) {
  const names = {
    darwin: ['Google/Chrome', 'Microsoft Edge', 'BraveSoftware/Brave-Browser', 'Chromium'],
    win32: [
      'Google/Chrome/User Data',
      'Microsoft/Edge/User Data',
      'BraveSoftware/Brave-Browser/User Data',
      'Chromium/User Data',
    ],
    linux: ['google-chrome', 'microsoft-edge', 'BraveSoftware/Brave-Browser', 'chromium'],
  }
  const root =
    platform === 'darwin'
      ? join(home, 'Library', 'Application Support')
      : platform === 'win32'
        ? process.env.LOCALAPPDATA || join(home, 'AppData', 'Local')
        : process.env.XDG_CONFIG_HOME || join(home, '.config')
  return (names[platform] || []).map((path, i) => ({
    browser: ['Chrome', 'Edge', 'Brave', 'Chromium'][i],
    base: join(root, path),
  }))
}

export async function discover(dirs = browserDirs()) {
  const sources = []
  for (const { browser, base } of dirs) {
    let entries
    try {
      entries = await readdir(base, { withFileTypes: true })
    } catch (err) {
      if (err.code === 'ENOENT' || err.code === 'ENOTDIR') continue
      if (['EPERM', 'EACCES'].includes(err.code)) continue
      throw err
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))) {
      if (!entry.isDirectory() || !/^(Default|Profile [0-9]+)$/.test(entry.name)) continue
      const profile = entry.name === 'Default' ? '默认配置' : entry.name
      for (const filename of ['Bookmarks', 'AccountBookmarks']) {
        const file = join(base, entry.name, filename)
        const info = await lstat(file).catch(() => null)
        if (!info?.isFile()) continue
        const suffix = filename === 'Bookmarks' ? '' : ' · 账号书签'
        sources.push({
          id: [browser, entry.name.replace(' ', '-'), filename].join('-'),
          label: browser + ' · ' + profile + suffix,
          file,
        })
      }
    }
  }
  return sources
}

// Input only selects an entry from the server's own list. No client file paths.
export async function readSource(source) {
  const handle = await open(source.file, constants.O_RDONLY | (constants.O_NOFOLLOW || 0))
  try {
    if (!(await handle.stat()).isFile()) throw Error('非书签文件')
    return chromiumRows(JSON.parse(await handle.readFile('utf8')))
  } finally {
    await handle.close()
  }
}
