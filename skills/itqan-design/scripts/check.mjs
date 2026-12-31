#!/usr/bin/env node
// The gate. It reads the code that really loads and the page that really renders,
// so a tool counts as used only when its effect is found there.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { TOOLS, openBrowser, plain, run, sleep, toolPath } from './lib.mjs'
import { REVIEW, readProof, rowsOf } from './proof.mjs'

const cwd = process.cwd()
const args = process.argv.slice(2)
const url = args.includes('--url') ? args[args.indexOf('--url') + 1] : null
const stop = (message) => {
  console.error('خطأ: ' + message)
  process.exit(2)
}
const NEXT = `node ${join(import.meta.dirname, 'design.mjs')} next`

const { plan, ideas, web, graph, loaded, entry, active, current, problems, proof, waived, add, fail, need } = await readProof().catch((e) => stop(e.message))

const jsonFrom = (text) => {
  const at = text.search(/[[{]/)
  try {
    return JSON.parse(text.slice(at))
  } catch {
    return null
  }
}

const roots = [...new Set(graph.files.map((f) => f.path.split('/')[0]))]
const isLoaded = (file) => loaded.has(file.replace(resolve(cwd) + '/', ''))
const short = (file) => file.replace(resolve(cwd) + '/', '')

async function detectors() {
  const jobs = [
    run('node', [toolPath('unslop', 'scripts', 'detect.js'), ...roots, '--json', '--platform', web ? 'web' : 'mobile']).then((r) => {
      const data = jsonFrom(r.stdout)
      if (!data) return need('unslop', 'detector', 'فاحص unslop لم يعمل: ' + r.stderr.trim().slice(-200))
      const hits = data.findings.filter((f) => isLoaded(f.file))
      for (const f of hits) fail('unslop', f.rule, `${f.file}:${f.line} ${f.message}`)
      add('unslop', `${data.filesScanned} ملف مفحوص`)
    }),
  ]
  if (web) {
    const engine = toolPath('impeccable', 'scripts', 'impeccable')
    const targets = [roots, [url, '--viewport', '390x844'], [url, '--viewport', '1440x900']]
    for (const target of targets) {
      jobs.push(
        run(engine, ['detect', '--json', ...target]).then((r) => {
          const data = jsonFrom(r.stdout)
          if (!Array.isArray(data)) return need('impeccable', 'detector', 'فاحص Impeccable لم يعمل: ' + r.stderr.trim().slice(-200))
          for (const f of data) {
            if (target === roots && !isLoaded(f.file)) continue
            const where = target === roots ? `${short(f.file)}:${f.line}` : `${target[2]} ${f.selector ?? ''}`
            fail('impeccable', f.antipattern, `${where} ${f.name}: ${f.snippet}`)
          }
        }),
      )
    }
    jobs.push(
      run('node', [toolPath('taste', 'scripts', 'look.mjs'), url, '--kind', plan.kind, '--json']).then((r) => {
        const data = jsonFrom(r.stdout)
        if (!data?.views || r.code === 2) return need('taste', 'look', 'معاينة Taste لم تكتمل: ' + (r.stderr || r.stdout).trim().slice(-200))
        for (const v of data.views) for (const f of v.findings) if (f.level !== 'review') fail('taste', f.code, `${v.width}px ${f.where ?? ''} ${f.what}`)
        add('taste', `${data.views.length} مقاسات`)
      }),
    )
  }
  await Promise.all(jobs)
}

// Runs before the page's own scripts: catches Arabic words split into separate letters, even for a moment.
const WATCH = `(() => {
  const letter = /^[\\u0620-\\u064A][\\u064B-\\u065F]*$/
  window.__split = new Set()
  const look = (p) => {
    const parts = [...p.children].filter((c) => !c.childElementCount && letter.test(c.textContent.trim()))
    if (parts.length >= 3 && parts.every((c) => getComputedStyle(c).display !== 'inline')) window.__split.add(p.textContent.trim().slice(0, 40))
  }
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.target.nodeType === 1) look(m.target)
      for (const n of m.addedNodes) if (n.nodeType === 1) { look(n); n.querySelectorAll('*').forEach(look) }
    }
  }).observe(document, { childList: true, subtree: true })
})()`

const READ = `(() => {
  const arabic = /[\\u0620-\\u064A]/, letters = /[\\u0620-\\u064A]/g
  const hidden = [], tracking = [], faces = new Map()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const text = walker.currentNode.nodeValue.trim(), e = walker.currentNode.parentElement
    if (text.length < 2 || !e || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName) || !e.getClientRects().length) continue
    if (arabic.test(text)) {
      const style = getComputedStyle(e), face = style.fontFamily + style.fontWeight, count = text.match(letters).length
      if (parseFloat(style.letterSpacing)) tracking.push(text.slice(0, 30))
      if (!(faces.get(face)?.count >= count)) faces.set(face, { e, count, text: text.slice(0, 30) })
    }
    if (e.closest('[aria-hidden=true],[inert],[role=tooltip],[data-state=closed]')) continue
    let opacity = 1, off = false
    for (let n = e; n; n = n.parentElement) { opacity *= +getComputedStyle(n).opacity; off ||= n.style.visibility === 'hidden' }
    if (opacity < 0.15 || off) hidden.push(text.slice(0, 40))
  }
  const title = document.querySelector('h1')
  const body = [...document.querySelectorAll('p,li,dd,td')].filter((e) => arabic.test(e.textContent) && e.getClientRects().length).sort((a, b) => b.textContent.length - a.textContent.length)[0]
  title?.setAttribute('data-itqan', 'title')
  body?.setAttribute('data-itqan', 'body')
  const samples = [...faces.values()].map(({ e, count, text }, n) => (e.setAttribute('data-itqan-face', n), { count, text }))
  // A short label broken over two lines inside a tab or a button. Cards that are buttons are taller than this.
  const wrapped = []
  for (const e of document.querySelectorAll('button,[role=button],[role=tab],a')) {
    const box = e.getBoundingClientRect(), style = getComputedStyle(e)
    if (!e.checkVisibility() || box.height > 84 || e.closest('h1,h2,h3,h4,h5,h6,summary,[aria-hidden=true],[inert]')) continue
    if (e.matches('a:not([role])') && style.backgroundColor === 'rgba(0, 0, 0, 0)' && !parseFloat(style.borderTopWidth) && !e.closest('header')) continue
    const inside = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
    while (inside.nextNode()) {
      const text = inside.currentNode.nodeValue.trim(), range = document.createRange()
      if (text.length < 3 || text.length > 30 || inside.currentNode.parentElement.getBoundingClientRect().width < 4) continue
      range.selectNodeContents(inside.currentNode)
      const tops = [...range.getClientRects()].filter((r) => r.width > 1).map((r) => r.top)
      if (Math.max(...tops) - Math.min(...tops) > 6) wrapped.push(text)
    }
  }
  const icon = document.querySelector('link[rel~=icon]')?.getAttribute('href')
  const head = [
    (!document.title || /\\bvite\\b|next app|react app/i.test(document.title)) && 'title',
    !document.querySelector('meta[name=description]')?.content && 'description',
    (!icon || /vite\\.svg/.test(icon)) && 'icon',
  ].filter(Boolean)
  const dead = [...document.querySelectorAll('a:not([role])')].filter((a) => {
    const to = a.getAttribute('href')
    if (!a.checkVisibility() || to === '#top') return false
    return to === null || (to === '#' && !a.closest('header')) || (/^#./.test(to) && !document.getElementById(decodeURIComponent(to.slice(1))))
  }).map((a) => (a.textContent.trim() || a.getAttribute('aria-label') || a.outerHTML).slice(0, 30))
  return {
    head, dead: [...new Set(dead)],
    headings: [...new Set([...document.querySelectorAll('h2')].filter((e) => e.checkVisibility() && !e.closest('[aria-hidden=true],[role=dialog]')).map((e) => e.textContent.trim()).filter(Boolean))],
    dir: document.documentElement.dir, lang: document.documentElement.lang, title: Boolean(title),
    hidden: [...new Set(hidden)], tracking: [...new Set(tracking)], split: [...window.__split], wrapped: [...new Set(wrapped)], samples,
    images: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.currentSrc || i.src),
  }
})()`

// Before any scrolling: is there a clear action in the first phone screen, outside the header?
const FIRST = `[...document.querySelectorAll('a,button,input[type=submit]')].some((e) => {
  const box = e.getBoundingClientRect(), style = getComputedStyle(e)
  return e.checkVisibility() && !e.closest('header,[aria-hidden=true]') && box.width > 80 && box.height > 30 && box.top >= 0 && box.bottom <= innerHeight && (style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none')
})`

// Real touch size: taps 19px away from the centre must still reach the control, so padded or extended hit areas count.
const TOUCH = `(() => {
  const small = []
  for (const e of [...document.querySelectorAll('button,a[href],[role=button],[role=tab],[role=switch],summary')].slice(0, 80)) {
    const style = getComputedStyle(e)
    if (!e.checkVisibility() || e.closest('[aria-hidden=true],[inert]') || style.pointerEvents === 'none' || e.disabled) continue
    if (style.display === 'inline' && e.closest('p,li,dd,figcaption,small')) continue
    e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
    const box = e.getBoundingClientRect()
    if (box.width <= 1 || box.height <= 1) continue
    const x = box.left + box.width / 2, y = box.top + box.height / 2
    if (!e.contains(document.elementFromPoint(x, y))) continue
    const reach = (dx, dy) => { const hit = document.elementFromPoint(x + dx, y + dy); return Boolean(hit) && (e.contains(hit) || hit.closest('label')?.contains(e)) }
    if (![[0, 19], [0, -19], [19, 0], [-19, 0]].every(([dx, dy]) => reach(dx, dy))) small.push((e.getAttribute('aria-label') || e.textContent.trim() || e.tagName).slice(0, 24) + ' ' + Math.round(box.width) + 'x' + Math.round(box.height))
  }
  return [...new Set(small)]
})()`

const SCROLL = `(async () => {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
  await document.fonts.ready
  for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < 80; y += innerHeight * 0.6, n++) {
    window.scrollTo({ top: y, behavior: 'instant' })
    await wait(140)
  }
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  await wait(900)
})()`

async function visit(browser, width, height, reduced = false) {
  const page = await browser.page()
  await page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
  if (reduced) await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await page.call('Page.addScriptToEvaluateOnNewDocument', { source: WATCH })
  const result = await page.call('Page.navigate', { url })
  if (result.errorText) throw new Error(`${url}: ${result.errorText}`)
  for (let i = 0; i < 100 && !page.events.some((e) => e.method === 'Page.loadEventFired'); i++) await sleep(150)
  await sleep(1200)
  return page
}

async function shot(page, full) {
  const { cssContentSize } = await page.call('Page.getLayoutMetrics')
  const clip = full ? { x: 0, y: 0, width: cssContentSize.width, height: Math.min(cssContentSize.height, 16000), scale: 1 } : undefined
  return (await page.call('Page.captureScreenshot', { format: 'jpeg', quality: 80, captureBeyondViewport: Boolean(full), clip })).data
}

async function browserChecks(browser) {
  const probe = readFileSync(toolPath('unslop', 'scripts', 'dom-probe.js'), 'utf8')
  const page = (rule, text) => fail('page', rule, text)
  mkdirSync('.design/shots', { recursive: true })
  try {
    for (const [width, height] of [[375, 812], [768, 1024], [1440, 900]]) {
      console.error(`فحص الصفحة على ${width}px…`)
      const tab = await visit(browser, width, height)
      const action = await tab.evaluate(FIRST)
      // The user asked for strong motion: something has to move before anybody touches the page.
      if (width === 1440 && plan.wants?.motion === 'bold') {
        await sleep(3000)
        const still = await shot(tab)
        let moved = false
        for (let i = 0; i < 4 && !moved; i++) {
          await sleep(900)
          moved = still !== (await shot(tab))
        }
        if (!moved) page('still', 'اختار المستخدم حركة قوية، وأول شاشة ثابتة تمامًا بعد التحميل. أضف شيئًا من فكرته يتحرك وحده')
      }
      await tab.evaluate(SCROLL)
      const read = await tab.evaluate(READ)
      await tab.evaluate(probe)
      const dom = await tab.evaluate('window.unslopProbe({})')
      if (dom.pageOverflow > 1) page('overflow', `${width}px: الصفحة أعرض من الشاشة بـ ${dom.pageOverflow}px. السبب: ${dom.overflowOffenders.slice(0, 2).join('، ')}`)
      if (dom.contrastFailTotal) page('contrast', `${width}px: ${dom.contrastFailTotal} نص تباينه ضعيف، مثل "${dom.contrastFails[0].sample}" (${dom.contrastFails[0].ratio}:1)`)
      if (dom.noName.length) page('names', `${width}px: زر أو حقل بدون اسم: ${dom.noName[0]}`)
      if (dom.clickableNonControls.length) page('controls', `${width}px: عنصر يُضغط وليس زرًا: ${dom.clickableNonControls.slice(0, 3).join('، ')}`)
      if (dom.copy.length) page('placeholder', `نص مؤقت ظاهر للمستخدم: "${dom.copy[0]}"`)
      if (read.hidden.length) page('hidden', `${width}px: نص لا يظهر حتى بعد التمرير: "${read.hidden[0]}" (${read.hidden.length})`)
      if (read.images.length) page('images', `${width}px: صورة لا تعمل: ${read.images[0]}`)
      if (read.wrapped.length) page('wrap', `${width}px: نص زر أو تبويب مكسور على سطرين: ${read.wrapped.slice(0, 3).map((t) => `"${t}"`).join('، ')}`)
      if (!read.title) page('h1', 'لا يوجد عنوان رئيسي h1')
      if (width < 600 && plan.kind !== 'dashboard' && !action) page('action', 'أول شاشة على الجوال بدون زر واضح للفعل الأهم')
      if (read.dead.length) page('links', `${width}px: رابط لا يوصل لشيء: ${read.dead.slice(0, 3).map((t) => `"${t}"`).join('، ')}`)
      if (read.head.length) page('head', `الصفحة ما زالت بإعدادات القالب أو بدون: ${read.head.join('، ')}`)
      if (read.split.length) page('split', `كلمة عربية مقطّعة إلى حروف: "${read.split[0]}". حرّك الكلمات أو الأسطر`)
      if (read.tracking.length) page('tracking', `تباعد حروف على نص عربي: "${read.tracking[0]}". اجعله 0`)
      if (plan.rtl && (read.dir !== 'rtl' || !read.lang.startsWith('ar'))) page('dir', `عنصر html يحتاج dir="rtl" وlang="ar" (الحالي "${read.dir}" و"${read.lang}")`)
      // The first screen gets all the attention unless every section has to be looked at.
      if (width === 1440) {
        const rows = rowsOf(REVIEW, 'الأقسام').filter((r) => r[1].length > 9 && r[2].length > 9).map((r) => plain(r[0]))
        const missing = read.headings.slice(0, 12).filter((h) => !rows.some((r) => r.includes(plain(h)) || (r && plain(h).includes(r))))
        if (missing.length) page('sections', `أقسام بدون مراجعة في ${REVIEW}: ${missing.map((h) => `"${h.slice(0, 40)}"`).join('، ')}`)
      }
      if (plan.rtl && width === 1440) {
        const { root } = await tab.call('DOM.getDocument', { depth: 0 })
        const fontsOf = async (selector) => {
          const { nodeId } = await tab.call('DOM.querySelector', { nodeId: root.nodeId, selector })
          return nodeId ? (await tab.call('CSS.getPlatformFontsForNode', { nodeId })).fonts : []
        }
        for (const part of ['title', 'body']) {
          const fonts = await fontsOf(`[data-itqan=${part}]`)
          if (fonts.length) add('page', `خط ${part === 'title' ? 'العنوان' : 'النص'}: ${fonts[0].familyName}`)
        }
        // Every Arabic style on the page: a number or code font often has no Arabic letters, so "د.ك" falls back.
        for (const [n, { count, text }] of read.samples.entries()) {
          const system = (await fontsOf(`[data-itqan-face="${n}"]`)).find((f) => !f.isCustomFont && !/emoji|symbol|dingbat/i.test(f.familyName) && f.glyphCount >= count / 2)
          if (system) page('font', `"${text}" يظهر بخط النظام ${system.familyName} لأن خطه لا يدعم العربي`)
        }
      }
      for (const e of tab.events) {
        if (e.method === 'Runtime.exceptionThrown') page('errors', `${width}px: خطأ JavaScript: ${(e.params.exceptionDetails.exception?.description ?? e.params.exceptionDetails.text).split('\n')[0]}`)
        if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error') page('console', `${width}px: ${String(e.params.args[0]?.value ?? e.params.args[0]?.description ?? '').slice(0, 160)}`)
        if (e.method === 'Network.responseReceived' && e.params.response.status >= 400 && !/favicon/.test(e.params.response.url)) page('network', `${e.params.response.status} ${e.params.response.url}`)
      }
      await tab.evaluate(`window.scrollTo({ top: 0, behavior: 'instant' })`)
      await sleep(500)
      writeFileSync(`.design/shots/${width}.jpg`, Buffer.from(await shot(tab, true), 'base64'))
      // Last, because it scrolls every control into view and would leave carousels out of place in the picture.
      if (width < 600 && entry('feel-better').status === 'used') {
        const small = await tab.evaluate(TOUCH)
        if (small.length) fail('feel-better', 'touch', `مساحة اللمس على الجوال أقل من 40px في ${small.length}: ${small.slice(0, 4).join('، ')}`)
        else add('feel-better', 'مساحات اللمس 40px فأكثر')
      }
      await tab.close()
    }
    const calm = await visit(browser, 1440, 900, true)
    await sleep(800)
    const first = await shot(calm)
    await sleep(700)
    if (first !== (await shot(calm))) page('reduced-loop', 'مع تقليل الحركة ما زال في أول الشاشة شيء يتحرك')
    await calm.evaluate(SCROLL)
    const read = await calm.evaluate(READ)
    if (read.hidden.length) page('reduced-hidden', `مع تقليل الحركة يختفي نص: "${read.hidden[0]}" (${read.hidden.length})`)
    await calm.close()
    add('page', 'المقاسات 375 و768 و1440، وتقليل الحركة')
  } finally {
    browser.close()
  }
}

// The page is examined once the tools are in place; before that the answer is the next step, not a list of page defects.
const early = Boolean(current && !current.review)
if (!early) {
  if (web && !url) stop('شغّل المشروع ثم أعد الأمر مع --url http://localhost:<port>')
  const browser = web ? await openBrowser().catch((e) => stop(e.message)) : null
  if (web) {
    const answer = await fetch(url).catch(() => null)
    if (!answer?.ok) stop(`${url} لا يعمل${answer ? ` (HTTP ${answer.status})` : ''}. شغّل المشروع وتأكد من الرابط`)
  }
  // Some agents take a silent minute for a hang and move on.
  console.error('الفحص يأخذ نحو دقيقة. انتظر حتى يطبع النتيجة.')
  await detectors()
  if (web) await browserChecks(browser).catch((e) => stop(e.message))
}

const unique = [...new Map(problems.map((p) => [`${p.tool}|${p.rule}|${p.text.replace(/^\d+px: |^\d+x\d+ /, '')}`, p])).values()]
const failing = new Set(unique.map((p) => p.tool))
const state = (t) => {
  if (!active.includes(t)) return 'لا تعمل على هذا النوع'
  if (entry(t.id).status === 'skipped') return failing.has(t.id) ? 'ناقصة' : 'مستبعدة بموافقتك'
  return failing.has(t.id) ? 'ناقصة' : 'مثبتة'
}
const proven = active.filter((t) => state(t) === 'مثبتة').length
const passed = unique.length === 0
const cell = (text) => String(text ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ')
const digest = createHash('sha256').update(graph.files.map((f) => f.path + f.text).sort().join('\0')).digest('hex').slice(0, 12)

const report = [
  `# تقرير التصميم`,
  '',
  `**النتيجة:** ${passed ? 'ناجح' : 'لم يكتمل'} · ${proven} من ${active.length} أداة مثبتة · نسخة الكود ${digest}`,
  '',
  '| الأداة | الحالة | الدليل | ماذا أضافت |',
  '|---|---|---|---|',
  ...TOOLS.map((t) => `| ${t.name} | ${state(t)} | ${cell((proof[t.id] ?? []).join(' · '))} | ${active.includes(t) ? cell(entry(t.id).note) : ''} |`),
  '',
  ...(proof.page ? [`**فحص الصفحة:** ${proof.page.join(' · ')}`, ''] : []),
  ...(ideas.length ? ['## ما اختاره المستخدم', '', ...(plan.wants.concept ? [`**الفكرة الكبيرة:** ${plan.wants.concept}`, ''] : []), '| الفكرة | ماذا يرى |', '|---|---|', ...ideas.map((i) => `| ${cell(i.text)} | ${cell(i.dropped ? 'استُبعدت بموافقتك: ' + i.dropped : (i.note ?? 'لم تُنفذ'))} |`), ''] : []),
  ...(waived.size ? ['## استثناءات مقبولة', '', ...[...waived].map(([k, v]) => `- \`${k}\`: ${v}`), ''] : []),
  ...(unique.length ? ['## المتبقي', '', ...unique.map((p) => `- **${p.tool}** \`${p.rule}\`: ${p.text}`), ''] : []),
].join('\n')
writeFileSync('.design/report.md', report)

const line = `${passed ? '✓ ناجح' : '✗ لم يكتمل'}: ${proven} من ${active.length} أداة مثبتة`
if (passed) {
  // Ready to paste, so the user always sees the result and what each tool did.
  console.log(line)
  if (plan.wants?.concept) console.log(`\nالفكرة الكبيرة: ${plan.wants.concept}`)
  if (ideas.length) console.log(`\n| اخترت | ماذا سترى |\n|---|---|\n${ideas.map((i) => `| ${cell(i.text)} | ${cell(i.dropped ? 'استُبعدت بموافقتك' : i.note)} |`).join('\n')}`)
  console.log(`\n| الأداة | ماذا أضافت |\n|---|---|`)
  for (const t of active) console.log(`| ${t.name} | ${cell(entry(t.id).status === 'skipped' ? 'مستبعدة بموافقتك: ' + entry(t.id).note : entry(t.id).note)} |`)
  for (const [key, reason] of waived) console.log(`\nاستثناء: ${key}: ${reason}`)
  console.log(`\nسلّم الآن: ابدأ ردك بالسطر الأول كما هو، ثم الرابط، والصور من .design/shots/، والجدولين، والاستثناءات، وما لم تفحصه.`)
} else {
  const untouched = unique.filter((p) => p.rule === 'todo').map((p) => p.tool)
  if (untouched.length) console.log(`لم تُستخدم بعد: ${untouched.join('، ')}`)
  for (const [tool, list] of Map.groupBy(unique.filter((p) => p.rule !== 'todo'), (p) => p.tool)) {
    console.log(`\n✗ ${tool}`)
    for (const p of list.slice(0, 12)) console.log(`  [${p.rule}] ${p.text}`)
    if (list.length > 12) console.log(`  و${list.length - 12} أخرى في .design/report.md`)
  }
  if (!early) console.log(`\nأصلح السبب ثم أعد الفحص. إذا كانت الملاحظة غير صحيحة، فاكتب سببًا واضحًا في accepted داخل الخطة بالمفتاح "الأداة:القاعدة". إثبات الاستخدام لا يُستثنى.`)
  console.log(`\n${line}. التصميم لم يجهز، فلا تسلّمه. أكمل الآن في الدور نفسه${current ? `: ${NEXT}` : ''}`)
}
process.exit(passed ? 0 : 1)
