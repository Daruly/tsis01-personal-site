// Render every Mermaid diagram of the project to SVG with headless Edge/Chrome over CDP.
// Sources: docs/diagrams/*.mmd and the ```mermaid blocks in docs/design.md.
// Output: docs/diagrams/rendered/<name>.svg. Uses the local mermaid package only (no network).
// Usage: node tools/render-diagrams.mjs
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..')
const outDir = path.join(root, 'docs', 'diagrams', 'rendered')
const browsers = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
]
const browser = process.env.BROWSER || browsers.find((p) => fs.existsSync(p))
if (!browser) throw new Error('No Edge or Chrome found; set BROWSER to a Chromium executable')

// Collect diagram sources.
const sources = []
for (const f of fs.readdirSync(path.join(root, 'docs', 'diagrams')).filter((f) => f.endsWith('.mmd')).sort()) {
  sources.push({ name: f.replace(/\.mmd$/, ''), code: fs.readFileSync(path.join(root, 'docs', 'diagrams', f), 'utf8') })
}
const design = fs.readFileSync(path.join(root, 'docs', 'design.md'), 'utf8')
let n = 0
for (const m of design.matchAll(/```mermaid\r?\n([\s\S]*?)```/g)) sources.push({ name: `design-${++n}`, code: m[1] })

// A throwaway page that loads mermaid from node_modules. The temporary browser profile lives in the
// git-ignored .tmp/ folder of the project, not in %TEMP%.
fs.mkdirSync(path.join(root, '.tmp'), { recursive: true })
const tmp = fs.mkdtempSync(path.join(root, '.tmp', 'mmd-'))
const mermaidUrl = pathToFileURL(path.join(root, 'node_modules', 'mermaid', 'dist', 'mermaid.min.js')).href
fs.writeFileSync(path.join(tmp, 'page.html'), `<!doctype html><meta charset="utf-8"><script src="${mermaidUrl}"></script><body></body>`)

const port = 9334
const proc = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, 'profile')}`,
  '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws
try {
  for (let i = 0; i < 75 && !ws; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) ws = new WebSocket(page.webSocketDebuggerUrl)
    } catch {}
    if (!ws) await sleep(200)
  }
  if (!ws) throw new Error('browser did not start')
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  await send('Page.navigate', { url: pathToFileURL(path.join(tmp, 'page.html')).href })
  await sleep(2500)
  await send('Runtime.evaluate', { expression: "mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict' })" })
  fs.mkdirSync(outDir, { recursive: true })
  let failed = 0
  for (const s of sources) {
    const expr = `mermaid.render(${JSON.stringify('d_' + s.name.replace(/\W/g, '_'))}, ${JSON.stringify(s.code)}).then(r => r.svg)`
    const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
    const svg = res.result?.result?.value
    if (typeof svg === 'string' && svg.startsWith('<svg')) {
      fs.writeFileSync(path.join(outDir, `${s.name}.svg`), svg)
      console.log(`ok   ${s.name}.svg (${svg.length} bytes)`)
    } else {
      failed++
      console.error(`FAIL ${s.name}: ${res.result?.exceptionDetails?.exception?.description ?? 'no SVG returned'}`)
    }
  }
  process.exitCode = failed ? 1 : 0
  // A graceful close stops all helper processes; killing only the main one leaves them holding the profile.
  ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
} finally {
  // Wait for the browser to exit so it releases the profile before the folder is removed.
  const exited = new Promise((r) => proc.once('exit', r))
  await Promise.race([exited, sleep(5000)])
  try { proc.kill() } catch {}
  await sleep(1500)
  try {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  } catch (err) {
    console.warn(`could not remove ${tmp}: ${err.code}`)
  }
}
