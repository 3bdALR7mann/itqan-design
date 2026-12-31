// Shared by design.mjs and check.mjs. Node 22+, no dependencies.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { spawn } from 'node:child_process'

export const HOME = process.env.ITQAN_DESIGN_HOME || join(homedir(), '.local/share/itqan-design')
export const toolPath = (...p) => join(HOME, 'tools', ...p)
export const PLAN = '.design/plan.json'

const WEB = ['web-react', 'web']
const ALL = ['web-react', 'web', 'expo', 'native']

// guide: advice and review tools. Everything else is a library that ends up in the code.
// read: the tool's own guides that design.mjs read prints. native: what replaces them outside the web.
// record: what design.mjs done needs besides --files and --note.
export const TOOLS = [
  { id: 'impeccable', name: 'Impeccable', on: ALL, guide: true, read: ['reference/craft-floor.md', 'reference/critique-rubric.md'], native: ['reference/audit.native.md', 'reference/ios.md', 'reference/android.md'] },
  { id: 'taste', name: 'Taste Skill', on: WEB, guide: true, read: ['SKILL.md'], record: '--items "<معرّف التكوين>"' },
  { id: 'unslop', name: 'unslop-anything', on: ALL, guide: true, read: ['reference/tells.md', 'reference/web.md', 'reference/report.md'], native: ['reference/ios.md', 'reference/android.md', 'reference/report.md'] },
  { id: 'ui-skills', name: 'UI Skills', on: ALL, guide: true },
  { id: 'feel-better', name: 'Make Interfaces Feel Better', on: ALL, guide: true, read: ['SKILL', 'interactions', 'feedback', 'surfaces', 'typography', 'animations', 'icons', 'performance'].map((n) => n + '.md') },
  { id: 'motion-design', name: 'Motion Design', on: ALL, guide: true, read: ['SKILL.md'] },
  { id: 'shadcn', name: 'shadcn/ui', on: ['web-react'], read: ['rules/styling.md', 'rules/composition.md', 'rules/forms.md', 'rules/icons.md'] },
  { id: 'lucide', name: 'Lucide', on: ['web-react', 'web', 'expo'] },
  { id: 'cult-ui', name: 'Cult UI', on: ['web-react'], record: '--items "@cult-ui/<name>"' },
  { id: 'react-bits', name: 'React Bits', on: ['web-react'], read: ['SKILL.md', 'references/art-direction.md'], record: '--items "@react-bits/<Name>-TS-TW"' },
  { id: 'galaxy', name: 'Galaxy', on: WEB, record: '--items "<Folder>/<file>.html"' },
  { id: 'embla', name: 'Embla Carousel', on: WEB },
  { id: 'motion', name: 'Motion', on: WEB, read: ['animate/SKILL.md', 'animate/css-or-motion.md', 'animate/react.md'] },
  { id: 'gsap', name: 'GSAP', on: WEB, read: ['gsap-react/SKILL.md', 'gsap-scrolltrigger/SKILL.md'] },
]

export function guidesOf(id) {
  const root = toolPath(id)
  if (!existsSync(root)) return []
  return readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => join(root, f))
}

// Text without marks, punctuation or case, so two copies of a sentence match however they were written.
export const plain = (text) => String(text ?? '').normalize('NFKD').replace(/[\p{M}\u0640]/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ') ?? ''

export const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

export const writeJson = (file, value) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
}

const SKIP_DIRS = /^(node_modules|dist|build|out|coverage|public|ios|android|Pods|vendor|__tests__|\..+)$/
const SOURCE = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|astro|css|scss|html|swift|kt|dart)$/

export function walk(dir, found = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.test(entry.name)) walk(join(dir, entry.name), found)
    } else if (SOURCE.test(entry.name) && !/\.(test|spec|stories|d)\.[a-z]+$/.test(entry.name)) {
      found.push(join(dir, entry.name))
    }
  }
  return found
}

export function detectPlatform(cwd) {
  const pkg = readJson(join(cwd, 'package.json'))
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies }
  if (deps['react-native'] || deps.expo) return 'expo'
  if (deps.react || deps.next) return 'web-react'
  if (['vue', 'nuxt', 'svelte', '@sveltejs/kit', 'astro', 'solid-js', '@angular/core', 'vite'].some((d) => deps[d])) return 'web'
  const names = readdirSync(cwd)
  if (names.some((n) => /\.(xcodeproj|xcworkspace)$|^(Package\.swift|pubspec\.yaml|build\.gradle(\.kts)?)$/.test(n))) return 'native'
  if (names.some((n) => n.endsWith('.html'))) return 'web'
  return null
}

// Apps inside a monorepo, so the agent can run from the right folder.
export function findApps(cwd, depth = 3, base = cwd, found = []) {
  if (depth < 0) return found
  const platform = cwd !== base && detectPlatform(cwd)
  if (platform === 'native' || (platform && existsSync(join(cwd, 'package.json')))) found.push(relative(base, cwd))
  for (const entry of readdirSync(cwd, { withFileTypes: true })) {
    if (entry.isDirectory() && !SKIP_DIRS.test(entry.name)) findApps(join(cwd, entry.name), depth - 1, base, found)
  }
  return found
}

const IMPORT = /(?:\b(?:import|export)\b[^'"`;]*?\bfrom\s*|\bimport\s*|\bimport\(\s*|\brequire\(\s*|@import\s+(?:url\()?\s*)['"]([^'"]+)['"]/g
const SCRIPT_SRC = /<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/g

function aliases(cwd) {
  const map = []
  for (const name of ['tsconfig.app.json', 'tsconfig.json', 'jsconfig.json']) {
    const file = join(cwd, name)
    if (!existsSync(file)) continue
    const text = readFileSync(file, 'utf8')
    const block = text.match(/"paths"\s*:\s*\{([\s\S]*?)\}/)?.[1] ?? ''
    const root = text.match(/"baseUrl"\s*:\s*"([^"]+)"/)?.[1] ?? '.'
    for (const [, from, to] of block.matchAll(/"([^"]+)\/\*"\s*:\s*\[\s*"([^"]+)\/\*"/g)) map.push([from + '/', resolve(cwd, root, to)])
  }
  map.push(['@/', existsSync(join(cwd, 'src')) ? join(cwd, 'src') : cwd])
  return map
}

// The files the app really loads, starting from its entry points.
// A component that was installed but never imported does not appear here.
export function sourceGraph(cwd) {
  const all = walk(cwd)
  const known = new Set(all)
  const alias = aliases(cwd)
  const find = (base) => {
    for (const end of ['', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.vue', '.svelte', '.astro', '.css', '/index.tsx', '/index.ts', '/index.jsx', '/index.js']) {
      if (known.has(base + end)) return base + end
    }
    return null
  }
  const rel = (f) => relative(cwd, f)
  const isEntry = (f) =>
    /\.html$/.test(f) ||
    /^(src\/)?(main|index|app|root|entry[.-]\w+)\.[a-z]+$/i.test(rel(f)) ||
    /^(src\/)?(app|pages|routes)\/(.*\/)?[^/]+\.(tsx?|jsx?|vue|svelte|astro)$/.test(rel(f))
  const nativeCode = all.filter((f) => /\.(swift|kt|dart)$/.test(f))
  const queue = all.filter(isEntry).concat(nativeCode)
  const files = new Map()
  while (queue.length) {
    const file = queue.pop()
    if (files.has(file)) continue
    const text = readFileSync(file, 'utf8')
    const imports = [...text.matchAll(IMPORT)].map((m) => m[1])
    if (extname(file) === '.html') imports.push(...[...text.matchAll(SCRIPT_SRC)].map((m) => m[1]))
    files.set(file, { path: rel(file), text, imports })
    for (const spec of imports) {
      let target = null
      if (spec.startsWith('.')) target = find(resolve(dirname(file), spec))
      else if (spec.startsWith('/')) target = find(join(cwd, spec))
      else {
        const hit = alias.find(([from]) => spec.startsWith(from))
        if (hit) target = find(join(hit[1], spec.slice(hit[0].length)))
        else if (extname(file) === '.html') target = find(resolve(dirname(file), spec))
      }
      if (target && !files.has(target)) queue.push(target)
    }
  }
  return { all: all.map(rel), files: [...files.values()] }
}

export function findBrowser() {
  const home = homedir()
  const fixed = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ]
  const cached = []
  for (const root of [join(home, 'Library/Caches/ms-playwright'), join(home, '.cache/ms-playwright')]) {
    if (!existsSync(root)) continue
    for (const name of readdirSync(root).filter((n) => /^chromium-\d+$/.test(n)).sort().reverse()) {
      for (const sub of readdirSync(join(root, name)).filter((n) => n.startsWith('chrome-'))) {
        const dir = join(root, name, sub)
        const app = readdirSync(dir).find((n) => n.endsWith('.app'))
        cached.push(app ? join(dir, app, 'Contents/MacOS', app.replace(/\.app$/, '')) : join(dir, 'chrome'))
      }
    }
  }
  const last = ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Helium.app/Contents/MacOS/Helium']
  return [...fixed, ...cached, ...last].find((p) => p && existsSync(p)) ?? null
}

// The same quiet, offline-friendly environment for every tool.
export const toolEnv = () => ({
  ...process.env,
  DO_NOT_TRACK: '1',
  IMPECCABLE_NO_UPDATE_CHECK: '1',
  IMPECCABLE_HOME: process.env.IMPECCABLE_HOME || join(HOME, 'impeccable'),
  ...(findBrowser() ? { CHROME_PATH: findBrowser() } : {}),
})

export function run(command, args, { cwd = process.cwd(), timeout = 240000 } = {}) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, env: toolEnv(), stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => child.kill('SIGKILL'), timeout)
    child.stdout.on('data', (d) => (stdout += d))
    child.stderr.on('data', (d) => (stderr += d))
    child.on('error', (e) => done({ code: 127, stdout, stderr: String(e) }))
    child.on('close', (code) => {
      clearTimeout(timer)
      done({ code: code ?? 124, stdout, stderr })
    })
  })
}

const LIMIT = 90000

// A small DevTools client on a throwaway profile; it never touches the user's own browser data.
export async function openBrowser() {
  const path = findBrowser()
  if (!path) throw new Error('no Chrome, Edge or Chromium found; set CHROME_PATH or run: npx playwright install chromium')
  const profile = mkdtempSync(join(tmpdir(), 'itqan-design-'))
  const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio']
  // No system password dialog, and no slowed timers in a page that is not in front.
  flags.push('--use-mock-keychain', '--password-store=basic', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding')
  const child = spawn(path, [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  // Whatever ends this process, no browser or profile stays behind. The delay lets its helpers finish writing.
  process.once('exit', () => {
    child.kill('SIGKILL')
    spawn('sh', ['-c', 'sleep 2; rm -rf "$1"', 'sh', profile], { detached: true, stdio: 'ignore' }).unref()
  })
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(1))
  const endpoint = await new Promise((ok, fail) => {
    let log = ''
    const broken = () => fail(new Error(`المتصفح لم يعمل. إذا كنت داخل sandbox (مثل Codex) فاطلب الإذن وشغّل الأمر نفسه خارجه. ${log.trim().slice(-300)}`))
    const timer = setTimeout(broken, 20000)
    child.stderr.on('data', (d) => {
      log += d
      const hit = log.match(/DevTools listening on (ws:\/\/\S+)/)
      if (hit) {
        clearTimeout(timer)
        ok(hit[1])
      }
    })
    child.on('exit', broken)
  })
  const socket = new WebSocket(endpoint)
  await new Promise((ok, fail) => {
    socket.onopen = ok
    socket.onerror = () => fail(new Error('could not reach the browser'))
  })
  let id = 0
  const waiting = new Map()
  const listeners = new Set()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const call = waiting.get(message.id)
      if (!call) return
      waiting.delete(message.id)
      clearTimeout(call.timer)
      message.error ? call.fail(new Error(message.error.message)) : call.ok(message.result)
    } else for (const fn of listeners) fn(message)
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((ok, fail) => {
      const mine = ++id
      const timer = setTimeout(() => {
        waiting.delete(mine)
        fail(new Error(`المتصفح لم يرد على ${method} خلال ${LIMIT / 1000} ثانية، وغالبًا الجهاز مشغول. أوقف الفحوص والمتصفحات الأخرى التي شغّلتها، ثم أعد الأمر مرة واحدة`))
      }, LIMIT)
      waiting.set(mine, { ok, fail, timer })
      socket.send(JSON.stringify({ id: mine, method, params, sessionId }))
    })
  return {
    async page() {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
      const events = []
      listeners.add((m) => m.sessionId === sessionId && events.push(m))
      const call = (method, params) => send(method, params, sessionId)
      for (const domain of ['Page', 'Runtime', 'Log', 'Network', 'DOM', 'CSS']) await call(domain + '.enable')
      return {
        call,
        events,
        async evaluate(expression) {
          const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
          return r.result.value
        },
        close: () => send('Target.closeTarget', { targetId }),
      }
    },
    close() {
      socket.close()
      child.kill()
    },
  }
}

export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms))

// Library listings, kept for a week so a search still works offline.
export async function registry(name) {
  const url = { 'cult-ui': 'https://www.cult-ui.com/r/registry.json', 'react-bits': 'https://reactbits.dev/r/registry.json' }[name]
  const file = join(HOME, 'cache', name + '.json')
  const fresh = existsSync(file) && Date.now() - statSync(file).mtimeMs < 7 * 864e5
  if (!fresh) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const data = await response.json()
      if (!Array.isArray(data.items)) throw new Error('unexpected format')
      writeJson(file, data)
    } catch (error) {
      if (!existsSync(file)) throw new Error(`${name}: ${error.message}`)
    }
  }
  return readJson(file).items
}
