// Take the report screenshots with headless Edge/Chrome over CDP.
// Usage: BASE_URL=http://localhost:8091 node tools/screenshots.mjs <outDir> [set]
//   set = "report" (default, local draft build) or "launch" (deployed site, every language).
// The temporary browser profile lives in the git-ignored .tmp/ folder and is removed afterwards.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const [outDir, set = 'report'] = process.argv.slice(2)
const base = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '')
if (!outDir) throw new Error('usage: node tools/screenshots.mjs <outDir> [report|launch]')
const browser = process.env.BROWSER_PATH || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => fs.existsSync(p))

const SETS = {
  report: [
    { name: 'kk-home-desktop', path: '/kk/', width: 1280 },
    { name: 'ru-projects-desktop', path: '/ru/projects/', width: 1280 },
    { name: 'en-contact-mobile', path: '/en/contact/', width: 360, click: 'form button[type=submit]' },
    { name: 'kk-menu-mobile', path: '/kk/', width: 360, click: '.menu-button' },
  ],
  launch: ['kk', 'ru', 'en'].flatMap((l) => [
    { name: `live-${l}-home-desktop`, path: `/${l}/`, width: 1280 },
    { name: `live-${l}-home-mobile`, path: `/${l}/`, width: 360 },
    { name: `live-${l}-education-desktop`, path: `/${l}/education/`, width: 1280 },
    { name: `live-${l}-contact-mobile`, path: `/${l}/contact/`, width: 360 },
  ]).concat([{ name: 'live-root', path: '/', width: 1280 }, { name: 'live-404', path: '/en/no-such-page/', width: 1280 }]),
}
const shots = SETS[set]
if (!shots) throw new Error(`unknown set ${set}`)

fs.mkdirSync(outDir, { recursive: true })
fs.mkdirSync(path.join(root, '.tmp'), { recursive: true })
const profile = fs.mkdtempSync(path.join(root, '.tmp', 'shots-'))
const port = 9335
const proc = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws
let id = 0
try {
  for (let i = 0; i < 75 && !ws; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page')
      if (page) ws = new WebSocket(page.webSocketDebuggerUrl)
    } catch {}
    if (!ws) await sleep(200)
  }
  if (!ws) throw new Error('browser did not start')
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  const pending = new Map()
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value

  for (const s of shots) {
    await send('Emulation.setDeviceMetricsOverride', { width: s.width, height: s.width < 768 ? 740 : 900, deviceScaleFactor: 1, mobile: s.width < 768 })
    await send('Page.navigate', { url: base + s.path })
    await sleep(2500)
    if (s.click) {
      const ok = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(s.click)}); if (!el) return false; el.click(); return true })()`)
      if (!ok) throw new Error(`${s.name}: selector ${s.click} not found`)
      await sleep(600)
    }
    const height = await evaluate('Math.min(document.documentElement.scrollHeight, 6000)')
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: s.width, height, scale: 1 } })
    fs.writeFileSync(path.join(outDir, `${s.name}.png`), Buffer.from(shot.result.data, 'base64'))
    console.log(`ok ${s.name}.png ${s.width}x${height} ${await evaluate('document.documentElement.lang')} ${base + s.path}`)
  }
  ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
} finally {
  await Promise.race([new Promise((r) => proc.once('exit', r)), sleep(5000)])
  try { proc.kill() } catch {}
  await sleep(1000)
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
}
