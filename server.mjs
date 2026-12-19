import http from 'node:http'
import fs from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { discover, readSource } from './browser-source.mjs'

export function createApp(dirs) {
  return http.createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'")
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    function json(status, payload) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(payload))
    }
    if (req.headers.host !== host) return json(403, { error: '仅支持本机访问' })
    try {
      if (req.method === 'GET' && ['/', '/index.html'].includes(req.url)) {
        const html = await fs.readFile(new URL('index.html', import.meta.url))
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        return res.end(html)
      }
      const match = /^\/api\/browser\/(profiles|[A-Za-z0-9-]+)$/.exec(req.url)
      if (!match) return json(404, { error: '未找到页面' })
      if (
        req.method !== 'POST' ||
        req.headers.origin !== 'http://' + host ||
        req.headers['x-shiqian'] !== 'read' ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
      ) {
        return json(403, { error: '请从本机拾签页面读取书签。' })
      }
      const sources = await discover(dirs)
      if (match[1] === 'profiles') {
        return json(200, { profiles: sources.map(({ id, label }) => ({ id, label })) })
      }
      const source = sources.find((s) => s.id === match[1])
      if (!source) return json(404, { error: '未找到这个浏览器配置，请重新选择。' })
      const rows = await readSource(source)
      return json(200, { rows })
    } catch {
      return json(500, { error: '无法读取本机书签，请检查文件权限或改用 HTML 导入。' })
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 4391)
  createApp().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
