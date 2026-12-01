import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = fileURLToPath(new URL('../public', import.meta.url))
const lan = process.argv.includes('--lan')
const port = Number(process.env.PORT ?? 8000)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
}

function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!match || (!match[1] && !match[2])) return null
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  return start <= end && start < size ? { start, end } : null
}

const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  let file
  let info
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    file = resolve(directory, path === '/' ? 'index.html' : '.' + path)
    if (!file.startsWith(directory + sep) || !types[extname(file)]) throw new Error()
    info = await stat(file)
    if (!info.isFile()) throw new Error()
  } catch {
    response.writeHead(404).end()
    return
  }

  const headers = { 'Content-Type': types[extname(file)], 'Accept-Ranges': 'bytes' }
  const range = request.headers.range ? byteRange(request.headers.range, info.size) : null
  if (request.headers.range && !range) {
    response.writeHead(416, { ...headers, 'Content-Range': `bytes */${info.size}` }).end()
    return
  }

  if (range) headers['Content-Range'] = `bytes ${range.start}-${range.end}/${info.size}`
  headers['Content-Length'] = range ? range.end - range.start + 1 : info.size
  response.writeHead(range ? 206 : 200, headers)
  if (request.method === 'HEAD') {
    response.end()
    return
  }

  const stream = createReadStream(file, range ?? undefined)
  stream.on('error', () => response.destroy())
  response.on('close', () => stream.destroy())
  stream.pipe(response)
})

server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  const actualPort = server.address().port
  console.log(`http://127.0.0.1:${actualPort}`)
  if (lan) {
    for (const address of Object.values(networkInterfaces()).flat()) {
      if (address.family === 'IPv4' && !address.internal) console.log(`http://${address.address}:${actualPort}`)
    }
  }
})
