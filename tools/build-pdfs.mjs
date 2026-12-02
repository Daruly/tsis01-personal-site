// Build the submission PDFs from the Markdown documents of this repository.
//   01_Report.pdf      <- docs/report/01_Report.md (with <!-- include: path --> directives)
//   03_AI_Evidence.pdf <- docs/ai-evidence/README.md + E*.prompt.md / E*.response.md + evaluation.md
// Output goes to submission/ (git-ignored). Requires the dev dependency `marked` and Edge or Chrome.
// Usage: node tools/build-pdfs.mjs [report|evidence|all]
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { marked } from 'marked'

const root = path.resolve(import.meta.dirname, '..')
const outDir = path.join(root, 'submission')
const tmpDir = path.join(root, '.tmp', 'pdf')
const which = process.argv[2] ?? 'all'
const browser = process.env.BROWSER || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => fs.existsSync(p))

const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n')
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Expand <!-- include: path [demote=N] [nofirsth1] --> recursively; demote headings of included files.
function expand(markdown, depth = 0) {
  if (depth > 3) throw new Error('include nesting too deep')
  return markdown.replace(/<!--\s*include:\s*(\S+)((?:\s+\w+(?:=\d+)?)*)\s*-->/g, (_, rel, opts) => {
    const demote = Number(/demote=(\d+)/.exec(opts)?.[1] ?? 1)
    let text = read(rel)
    if (/nofirsth1/.test(opts)) text = text.replace(/^# .*\n/, '')
    text = text.replace(/^(#{1,5}) /gm, (m, hashes) => '#'.repeat(Math.min(6, hashes.length + demote)) + ' ')
    return `\n${expand(text, depth + 1)}\n`
  })
}

const css = `
@page { size: A4; margin: 14mm 13mm; }
body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9.4pt; line-height: 1.42; color: #111; }
h1 { font-size: 16pt; border-bottom: 2px solid #333; padding-bottom: 4px; margin: 0 0 8px; }
h1.part { page-break-before: always; }
h2 { font-size: 12.5pt; margin-top: 16px; border-bottom: 1px solid #bbb; padding-bottom: 2px; page-break-after: avoid; }
h3 { font-size: 10.8pt; margin: 12px 0 4px; page-break-after: avoid; }
h4, h5, h6 { font-size: 10pt; margin: 10px 0 3px; page-break-after: avoid; }
p, li { margin: 3px 0; }
table { border-collapse: collapse; width: 100%; margin: 6px 0; }
tr { page-break-inside: avoid; }
td, th { border: 1px solid #999; padding: 2px 4px; vertical-align: top; font-size: 8.1pt; }
th { background: #eee; }
code { font-family: Consolas, monospace; font-size: 8.2pt; background: #f2f2f2; padding: 0 2px; }
pre { background: #f6f6f6; border: 1px solid #ddd; padding: 6px; font-size: 7.8pt; white-space: pre-wrap; word-break: break-word; }
pre code { background: none; }
blockquote { border-left: 3px solid #999; margin: 6px 0; padding: 2px 10px; color: #333; }
img { max-width: 100%; }
figure { margin: 8px 0; text-align: center; page-break-inside: avoid; }
figure img { border: 1px solid #ccc; max-height: 230mm; }
figcaption { font-size: 8pt; color: #444; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: start; }
.title { text-align: center; margin-top: 40mm; }
.title h1 { border: 0; font-size: 22pt; }
.title p { font-size: 11pt; }
.exchange { page-break-before: always; }
`

function toPdf(markdown, outName, title) {
  fs.mkdirSync(tmpDir, { recursive: true })
  fs.mkdirSync(outDir, { recursive: true })
  const body = marked.parse(markdown, { gfm: true })
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="${pathToFileURL(root).href}/">` +
    `<title>${escapeHtml(title)}</title><style>${css}</style></head><body>${body}</body></html>`
  const htmlFile = path.join(tmpDir, outName.replace(/\.pdf$/, '.html'))
  fs.writeFileSync(htmlFile, html)
  const pdf = path.join(outDir, outName)
  return new Promise((resolve, reject) => {
    const p = spawn(browser, ['--headless', '--disable-gpu', '--no-pdf-header-footer', '--allow-file-access-from-files',
      `--user-data-dir=${path.join(tmpDir, 'profile')}`, `--print-to-pdf=${pdf}`, pathToFileURL(htmlFile).href], { stdio: 'ignore' })
    p.on('exit', (code) => (code === 0 && fs.existsSync(pdf) ? resolve(pdf) : reject(new Error(`${outName}: browser exit ${code}`))))
  })
}

async function report() {
  // {{KEY}} placeholders come from docs/report/values.json; a missing value stops the build.
  const values = JSON.parse(read('docs/report/values.json'))
  let md = expand(read('docs/report/01_Report.md'))
  md = md.replace(/\{\{([A-Z_]+)\}\}/g, (m, key) => {
    if (!(key in values)) throw new Error(`report placeholder ${m} has no value in docs/report/values.json`)
    return values[key]
  })
  return toPdf(md, '01_Report.pdf', 'TSIS #01 Report - Aidaruly Ali')
}

async function evidence() {
  const dir = path.join(root, 'docs', 'ai-evidence')
  const ids = fs.readdirSync(dir).map((f) => /^(E\d+)-([\w-]+)\.prompt\.md$/.exec(f)).filter(Boolean)
    .sort((a, b) => Number(a[1].slice(1)) - Number(b[1].slice(1)))
  const parts = [read('docs/ai-evidence/README.md')]
  for (const [, id, topic] of ids) {
    const prompt = read(`docs/ai-evidence/${id}-${topic}.prompt.md`)
    const responseFile = `docs/ai-evidence/${id}-${topic}.response.md`
    const response = fs.existsSync(path.join(root, responseFile)) ? read(responseFile) : '(no response recorded)'
    // Prompts and responses are shown verbatim as preformatted text so nothing is reformatted.
    parts.push(`<div class="exchange"></div>\n\n## ${id} - ${topic}\n\n### Exact prompt (${id}-${topic}.prompt.md)\n\n` +
      `<pre>${escapeHtml(prompt)}</pre>\n\n### Complete response (${id}-${topic}.response.md)\n\n<pre>${escapeHtml(response)}</pre>\n`)
  }
  parts.push(`<div class="exchange"></div>\n\n${read('docs/ai-evidence/evaluation.md')}`)
  return toPdf(parts.join('\n\n'), '03_AI_Evidence.pdf', 'TSIS #01 AI evidence - Aidaruly Ali')
}

try {
  if (which === 'report' || which === 'all') console.log('built', await report())
  if (which === 'evidence' || which === 'all') console.log('built', await evidence())
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
}
