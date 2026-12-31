// file: 下图片与 HTML 可能属于不同源，导致 Canvas 读不出图集像素。
// 仅向本机无头浏览器提供清单中的测试文件，不启动开发服务器。
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { siteTypes } from './siteAssets.mjs'

export async function testSite(dir) {
  const server = createServer((req, res) => {
    const path = req.url.slice(1).split('?')[0] || 'index.html'
    const type = siteTypes.get(path)
    if (type) {
      try {
        const data = readFileSync(join(dir, path))
        res.writeHead(200, { 'Content-Type': type }).end(data)
        return
      } catch {}
    }
    res.writeHead(404).end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url: 'http://127.0.0.1:' + server.address().port + '/',
    close() {
      server.close()
      server.closeAllConnections()
    },
  }
}
