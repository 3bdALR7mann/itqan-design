#!/usr/bin/env node
// One entry point for the design tools. See ../SKILL.md for when to use each command.
import { createHash } from 'node:crypto'
import { appendFileSync, chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { HOME, PLAN, TOOLS, detectPlatform, findApps, findBrowser, guidesOf, openBrowser, readJson, registry, run, sleep, toolEnv, toolPath, writeJson } from './lib.mjs'
import { image } from './image.mjs'
import { REVIEW, readProof } from './proof.mjs'

// Pinned so that every agent gets the same reviewed version. Change a ref only after reading the diff.
const GIT = {
  impeccable: ['pbakaus/impeccable', '98b3a9d307d5e2477bac5fba66b557c8728bf3ad', '.agents/skills/impeccable'],
  unslop: ['erkamyaman/unslop-anything', 'cfce70f2c0e888f15e88edb031165d5affd8877d', 'skills/unslop-anything'],
  'feel-better': ['jakubkrehel/make-interfaces-feel-better', '120bddc4ccd092115d1d1db3df43f89b5b274f2c', 'skills/make-interfaces-feel-better'],
  'motion-design': ['LottieFiles/motion-design-skill', 'd77a9fc8cb371cab1ba5420df5bfd232cd14c9bb', 'skills/motion-design'],
  motion: ['motiondivision/ai-kit', '293de53a125d2f1626a5a315fe33d99b0b5349a6', 'skills'],
  gsap: ['greensock/gsap-skills', 'aed9cfd3277740755f6bfc1155c7aa645403b760', 'skills'],
  shadcn: ['shadcn-ui/ui', '00d00f6a6c64c5854dcfa5be1351d9f00c57383c', 'skills/shadcn'],
  'react-bits': ['DavidHDev/react-bits', '9dccc7e0f435e05c78c1464bce375cd37281b7d1', 'skills/react-bits'],
  galaxy: ['uiverse-io/galaxy', 'adbd2adde0a299a3956ea288fb444ec01891ca41', ''],
}
const TASTE = {
  url: 'https://github.com/Leonxlnx/taste-skill/releases/download/v2.6.0/design-taste-frontend-2.6.0.zip',
  sha256: '9b7262eb51a2d6c08e924ccf037743f3dc72870dd9405ddf4d73c56a29e67c02',
}
const UI_SKILLS = 'ui-skills@0.2.4'

const SELF = `node ${join(import.meta.dirname, 'design.mjs')}`
const CHECK = `node ${join(import.meta.dirname, 'check.mjs')}`
const SKILL = dirname(import.meta.dirname)

// Repeated at the end of every step, where an agent decides whether to go on or to answer.
const KEEP_GOING = 'أكمل الآن في الدور نفسه. ترد على المستخدم بعد أن يطبع check.mjs «✓ ناجح»، وليس قبله.'

const die = (message) => {
  console.error('خطأ: ' + message)
  process.exit(1)
}
const option = (args, name) => (args.includes(name) ? args[args.indexOf(name) + 1]?.trim() : undefined)

const exec = (command, args, cwd) => {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`${command} ${args[0]}: ${(r.stderr || r.error?.message || '').trim().slice(-300)}`)
}

function fetchGit(id, temp) {
  const [repo, ref, path] = GIT[id]
  const dir = join(temp, id)
  mkdirSync(dir)
  exec('git', ['init', '-q'], dir)
  exec('git', ['remote', 'add', 'origin', `https://github.com/${repo}.git`], dir)
  if (path) exec('git', ['sparse-checkout', 'set', '--no-cone', `/${path}/`, '/LICENSE*'], dir)
  exec('git', ['fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', ref], dir)
  exec('git', ['checkout', '-q', 'FETCH_HEAD'], dir)
  rmSync(join(dir, '.git'), { recursive: true, force: true })
  return join(dir, path)
}

async function fetchTaste(temp) {
  const response = await fetch(TASTE.url)
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const zip = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(zip).digest('hex') !== TASTE.sha256) throw new Error('checksum mismatch')
  const file = join(temp, 'taste.zip')
  writeFileSync(file, zip)
  exec('unzip', ['-q', file, '-d', join(temp, 'taste')])
  return join(temp, 'taste', 'design-taste-frontend')
}

async function setup() {
  let temp
  const versions = readJson(join(HOME, 'versions.json')) ?? {}
  const failed = []
  for (const id of [...Object.keys(GIT), 'taste']) {
    const version = id === 'taste' ? TASTE.sha256 : GIT[id][1]
    if (versions[id] === version && existsSync(toolPath(id))) continue
    process.stderr.write(`تحميل ${id}…\n`)
    try {
      temp ??= mkdtempSync(join(tmpdir(), 'itqan-design-setup-'))
      const from = id === 'taste' ? await fetchTaste(temp) : fetchGit(id, temp)
      rmSync(toolPath(id), { recursive: true, force: true })
      mkdirSync(toolPath(), { recursive: true })
      cpSync(from, toolPath(id), { recursive: true })
      if (id === 'impeccable') chmodSync(launcher(), 0o755)
      versions[id] = version
      writeJson(join(HOME, 'versions.json'), versions)
    } catch (error) {
      failed.push(`${id}: ${error.message}`)
    }
  }
  if (temp) rmSync(temp, { recursive: true, force: true })
  if (existsSync(launcher())) {
    const engine = await run(launcher(), ['--version'])
    if (engine.code !== 0) failed.push('impeccable engine: ' + engine.stderr.trim().slice(-200))
  }
  for (const name of ['cult-ui', 'react-bits']) await registry(name).catch((e) => failed.push(e.message))
  if (versions['ui-skills'] !== UI_SKILLS) {
    const skills = await run('npx', ['-y', UI_SKILLS, '--help'])
    if (skills.code !== 0) failed.push('ui-skills: ' + skills.stderr.trim().slice(-200))
    else writeJson(join(HOME, 'versions.json'), Object.assign(versions, { 'ui-skills': UI_SKILLS }))
  }
  const browser = findBrowser()
  if (!browser) failed.push('لا يوجد Chrome أو Chromium. شغّل: npx playwright install chromium')
  if (Number(process.versions.node.split('.')[0]) < 22) failed.push(`Node ${process.version} قديم. المطلوب 22 أو أحدث`)
  console.log(`مجلد الأدوات: ${toolPath()}`)
  for (const id of readdirSync(toolPath()).sort()) console.log(`  ${id}/`)
  console.log(`المتصفح: ${browser ?? 'غير موجود'}`)
  if (failed.length) die('لم يكتمل التجهيز:\n- ' + failed.join('\n- '))
  console.log('جاهز.')
}

const launcher = () => toolPath('impeccable', 'scripts', 'impeccable')

const MODES = ['choose', 'mine', 'show3', 'improve']
const MOTION = { calm: 'هادئة', balanced: 'متوسطة', bold: 'قوية' }
const IMAGES_FROM = { mine: 'صور المستخدم', generate: 'صور مولّدة', licensed: 'صور مرخّصة', none: 'بدون صور' }

async function plan(args) {
  const cwd = process.cwd()
  const mode = option(args, '--mode')
  const answer = option(args, '--answer')
  const motion = option(args, '--motion')
  const images = option(args, '--images')?.split(/[,،]/).map((x) => x.trim()).filter(Boolean) ?? []
  const feel = option(args, '--feel')
  const concept = option(args, '--concept')
  const avoid = option(args, '--avoid')
  const ideas = option(args, '--ideas')?.split(/[;؛]/).map((x) => x.trim()).filter(Boolean) ?? []
  if (!readJson(PLAN)) {
    const missing = [
      !MODES.includes(mode) && `--mode ${MODES.join('|')}`,
      !answer && '--answer "<كلام المستخدم>"',
      !MOTION[motion] && `--motion ${Object.keys(MOTION).join('|')}`,
      (!images.length || images.some((x) => !IMAGES_FROM[x])) && `--images ${Object.keys(IMAGES_FROM).join('|')} (أو أكثر من واحد بينها فاصلة)`,
      !(feel?.length >= 10) && '--feel "<الإحساس وصورته من الواقع>"',
      !(concept?.length >= 15) && '--concept "<الفكرة الكبيرة: المشروع كأنه شيء من عالم ثانٍ>"',
      !ideas.length && '--ideas "<فكرة اختارها>; <فكرة ثانية>"',
    ].filter(Boolean)
    if (missing.length) die(`ينقص الخطة:\n- ${missing.join('\n- ')}\n\nهذه إجابات المستخدم على جولتي الأسئلة في SKILL.md، القسم 1. إذا لم تسأله بعد، فاسأله وتوقف حتى يرد. لا تكتب جوابًا من عندك.\nإذا قال «اختر لي»، فاختر أنت واكتب كلامه في --answer.`)
  }
  const platform = detectPlatform(cwd)
  if (!platform) {
    const apps = findApps(cwd)
    if (apps.length) die(`هذا مجلد يجمع عدة تطبيقات. ادخل مجلد التطبيق المطلوب أولًا:\n- ${apps.join('\n- ')}`)
    die('لا يوجد مشروع هنا بعد. أنشئه أولًا، ثم شغّل plan من داخله. الأمر في SKILL.md، المرحلة 2')
  }
  if (readJson(PLAN)) {
    console.log(`الخطة موجودة: ${PLAN}. أكملها ولا تنشئها من جديد.\n`)
    return next()
  }
  const kind = option(args, '--kind') ?? 'site'
  if (!['site', 'product', 'place', 'portfolio', 'software', 'dashboard'].includes(kind)) die('القيم المسموحة لـ --kind: site, product, place, portfolio, software, dashboard')
  const tools = {}
  for (const t of TOOLS) {
    tools[t.id] = t.on.includes(platform) ? { status: 'todo', items: [], files: [], note: '' } : { status: 'n/a', note: 'لا تعمل على هذا النوع من المشاريع' }
  }
  // Working files stay out of the user's commits.
  for (const dir of ['.design', '.taste-skill', '.impeccable']) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, '.gitignore'), '*\n')
  }
  writeJson(PLAN, { platform, kind, rtl: !args.includes('--ltr'), mode, answer, wants: { motion, images, feel, concept, avoid, ideas: ideas.map((text) => ({ text })) }, tools, accepted: {} })
  const apply = TOOLS.filter((t) => t.on.includes(platform))
  console.log(`نوع المشروع: ${platform}\nالأدوات المناسبة له ${apply.length} من ${TOOLS.length}: ${apply.map((t) => t.id).join('، ')}\n`)
  await next()
}

// The references use short names; what the agent receives has paths it can run as they are.
const concrete = (text) =>
  text.replaceAll('`design.mjs ', '`' + SELF + ' ').replaceAll('`check.mjs ', '`' + CHECK + ' ').replaceAll('<skill>', SKILL).replaceAll('<tools>', toolPath())

function section(file, heading) {
  const text = readFileSync(join(SKILL, 'references', file), 'utf8')
  const from = text.indexOf('\n' + heading)
  if (from < 0) throw new Error(`${file}: لا يوجد قسم ${heading}`)
  const body = text.slice(from + 1)
  const end = body.slice(3).search(/\n#{2,3} /)
  return (end < 0 ? body : body.slice(0, end + 3)).trim()
}

// One step at a time, with the instructions of its tools, so nothing depends on remembering a long document.
async function next() {
  const { plan, ideas, steps, current, proven, active, problems, web } = await readProof()
  const total = `مثبت ${proven} من ${active.length}`
  if (!current) return console.log(`كل الأدوات مسجلة، ${total}. بقي الفحص النهائي:\n${CHECK}${web ? ' --url http://localhost:<port>' : ''}\nأصلح وأعد الفحص حتى ينجح. ${KEEP_GOING}`)
  const names = Object.fromEntries(TOOLS.map((t) => [t.id, t]))
  const out = [`الخطوة ${steps.indexOf(current) + 1} من ${steps.length}: ${current.title} · ${total}`, section('steps.md', `## ${current.title}\n`).split('\n').slice(1).join('\n').trim()]
  // Repeated in every step, so the user's choices shape the work instead of being remembered at the end.
  if (plan.wants) {
    const list = ideas.map((idea, n) => `${n + 1}. ${idea.text}${idea.dropped ? ' (استُبعدت بموافقته)' : idea.files?.length ? ' ✓' : ''}`)
    const { concept, feel, avoid } = plan.wants
    const choices = [['الفكرة الكبيرة', concept], ['الإحساس', feel], ['ممنوع', avoid]].filter(([, text]) => text).map(([name, text]) => `- ${name}: ${text}\n`).join('')
    out.splice(1, 0, `اختيارات المستخدم، وهي تغلب أي قاعدة عامة:\n${choices}- الحركة: ${MOTION[plan.wants.motion]}\n- الصور: ${plan.wants.images.map((x) => IMAGES_FROM[x]).join('، ')}\n${list.join('\n')}`)
  }
  if (web) out.push(...current.left.map((id) => section('tools.md', `### ${names[id].name} — `)))
  else if (current.left.length) out.push(section('tools.md', '## تطبيقات الجوال'))
  const notes = problems.filter((p) => current.left.includes(p.tool) && p.rule !== 'todo')
  if (notes.length) out.push('ينقص ما سجّلته:\n' + notes.map((p) => `- ${p.tool}: ${p.text}`).join('\n'))
  if (current.papers.length) out.push('ينقص هذه الخطوة:\n' + current.papers.map((p) => `- ${p}`).join('\n'))
  if (current.choices.length) {
    out.push('ينقص من اختيارات المستخدم:\n' + current.choices.map((c) => `- ${c}`).join('\n'))
    if (current.ideas) out.push(`سجّل كل فكرة بعد أن تراها تعمل في الصفحة:\n${SELF} idea <الرقم> --files "<ملف,ملف>" --note "<ماذا يرى المستخدم>"`)
  }
  if (current.review && !existsSync(REVIEW)) copyFileSync(join(SKILL, 'references', 'review.md'), REVIEW)
  if (current.left.length) {
    const lines = current.left.map((id) => [SELF, 'done', id, names[id].record, '--files "<ملف,ملف>" --note "<ماذا أضافت هي لهذا التصميم>"'].filter(Boolean).join(' '))
    out.push('سجّل كل أداة بعد استخدامها. يرفض الأمر ما لا يجد أثره في الكود، وبعد آخر أداة يطبع الخطوة التالية:\n' + lines.join('\n'))
  } else out.push(`بعدها: ${SELF} next`)
  out.push(current.docs && plan.mode === 'show3' ? 'اعرض الاتجاهات الثلاثة وانتظر اختيار المستخدم. بعد اختياره أكمل حتى يطبع check.mjs «✓ ناجح».' : KEEP_GOING)
  console.log(concrete(out.join('\n\n')))
}

const named = (id) => TOOLS.find((t) => t.id === id) ?? die(`أداة غير معروفة: ${id ?? ''}. الأدوات: ${TOOLS.map((t) => t.id).join('، ')}`)

// All the guides of a tool in one go: opening them must never cost more than skipping them.
function read([id, name]) {
  const tool = named(id)
  const web = (readJson(PLAN)?.platform ?? detectPlatform(process.cwd()) ?? 'web').startsWith('web')
  const wanted = (web ? tool.read : (tool.native ?? tool.read))?.map((f) => toolPath(id, f)) ?? guidesOf(id)
  const files = name ? guidesOf(id).filter((f) => basename(f, '.md') === name) : wanted
  if (!files.length) die(name ? `لا يوجد دليل باسم ${name} في ${id}` : `${id} ليس لها دليل محلي. الخلاصة التي يطبعها next تكفي`)
  for (const file of files) {
    const text = readFileSync(file, 'utf8').replaceAll('.agents/skills/impeccable/scripts/impeccable', `${SELF} impeccable`).replaceAll('"<skill>/', `"${toolPath('taste')}/`)
    console.log(`\n===== ${file}\n\n${text.trim()}`)
  }
}

async function done([id, ...args]) {
  const tool = named(id)
  const before = await readProof()
  if (!before.active.includes(tool)) die(`${id} لا تعمل على هذا النوع من المشاريع`)
  const step = before.steps.find((s) => s.tools.includes(id))
  if (before.current && before.steps.indexOf(step) > before.steps.indexOf(before.current)) {
    die(`${id} من خطوة «${step.title}»، والخطوة الحالية «${before.current.title}». أكملها أولًا: ${SELF} next`)
  }
  const list = (name) => option(args, name)?.split(/[,،]/).map((x) => x.trim()).filter(Boolean)
  const given = { items: list('--items'), files: list('--files'), note: option(args, '--note') }
  Object.assign(before.entry(id), { status: 'used' }, Object.fromEntries(Object.entries(given).filter(([, v]) => v)))
  writeJson(PLAN, before.plan)
  const after = await readProof()
  const left = after.problems.filter((p) => p.tool === id)
  if (left.length) die(`لم تُقبل ${id} بعد:\n${left.map((p) => '- ' + p.text).join('\n')}\nأصلحها ثم أعد أمر done نفسه. ${KEEP_GOING}`)
  console.log(`✓ ${tool.name} · مثبت ${after.proven} من ${after.active.length}`)
  const rest = after.steps.find((s) => s.title === step.title).left
  if (rest.length) return console.log(`باقي في خطوة «${step.title}»: ${rest.join('، ')}. ${KEEP_GOING}`)
  console.log('')
  await next()
}

async function skip([id, ...args]) {
  const tool = named(id)
  if (tool.guide) die('أدوات الإرشاد والمراجعة لا تُستبعد')
  const note = option(args, '--reason')
  const approved = option(args, '--approved')
  if (!note || !approved) die('القرار للمستخدم. اقترح الاستبعاد عليه وانتظر رده، ثم: skip <tool> --reason "<السبب>" --approved "<كلام المستخدم>"')
  const { plan: current } = await readProof()
  current.tools[id] = { status: 'skipped', note, approved }
  writeJson(PLAN, current)
  console.log(`استُبعدت ${tool.name} بموافقة المستخدم. ستظهر في التقرير.\n`)
  await next()
}

async function idea([number, ...args]) {
  const { plan: current, ideas } = await readProof()
  const chosen = ideas[Number(number) - 1]
  if (!chosen) die(`لا توجد فكرة بالرقم ${number ?? ''}. الأفكار المختارة: ${ideas.map((x, n) => `${n + 1}. ${x.text}`).join('، ') || 'لا شيء'}`)
  const approved = option(args, '--approved')
  if (args.includes('--drop')) {
    if (!approved) die('المستخدم اختار هذه الفكرة. اقترح تركها عليه وانتظر رده، ثم: idea <n> --drop --approved "<كلام المستخدم>"')
    chosen.dropped = approved
  } else {
    const files = option(args, '--files')?.split(/[,،]/).map((x) => x.trim()).filter(Boolean)
    const note = option(args, '--note')
    if (!files?.length || !note || note.length < 15) die('اكتب: idea <n> --files "<ملف,ملف>" --note "<ماذا يرى المستخدم>"')
    Object.assign(chosen, { files, note })
  }
  writeJson(PLAN, current)
  const left = (await readProof()).problems.filter((p) => p.tool === 'ideas' && p.rule === number)
  if (left.length) die(left[0].text)
  console.log(`✓ ${chosen.text}\n`)
  await next()
}

const words = (text) => text.toLowerCase().replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^a-z0-9]+/).filter((w) => w.length > 1)
const score = (query, name, text) => {
  const strong = words(name.replace(/([a-z])([A-Z])/g, '$1 $2'))
  const weak = words(text)
  return query.reduce((sum, q) => sum + (strong.some((w) => w.startsWith(q)) ? 4 : 0) + (weak.some((w) => w.startsWith(q)) ? 1 : 0), 0)
}
const top = (list, count = 4) => list.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, count)

async function find(args) {
  const text = args.join(' ')
  const query = words(text)
  if (!query.length) die('اكتب ما تبحث عنه بالإنجليزية، مثل: find "card hover image"')
  const cult = (await registry('cult-ui')).filter((i) => !i.name.endsWith('-demo') && !/deprecated/i.test(i.description ?? ''))
  const bits = (await registry('react-bits')).filter((i) => i.name.endsWith('-TS-TW'))
  const show = (title, rows) => console.log(`\n## ${title}\n${rows.length ? rows.join('\n') : 'لا نتائج. جرّب كلمة أخرى.'}`)

  show('Cult UI', top(cult.map((i) => ({ ...i, score: score(query, i.name, i.description ?? '') }))).map((i) => `- @cult-ui/${i.name}: ${i.description ?? ''} [${(i.dependencies ?? []).join(', ')}]`))

  const picks = top(bits.map((i) => ({ ...i, score: score(query, i.title ?? i.name, i.description ?? '') })))
  const letters = await Promise.all(
    picks.map((i) =>
      /text|letter|word|character|headline|title|typ(e|ing)\b/i.test(i.title + ' ' + i.description) &&
      fetch(`https://reactbits.dev/r/${i.name}.json`, { signal: AbortSignal.timeout(15000) })
        .then((r) => r.json())
        .then((d) => /split\((''|"")\)|Array\.from\((text|children|word)|\bchars\b|Segmenter/.test(d.files.map((f) => f.content).join('\n')))
        .catch(() => null),
    ),
  )
  show('React Bits', picks.map((i, n) => `- @react-bits/${i.name}: ${i.description} [${(i.dependencies ?? []).join(', ')}]${letters[n] === null ? ' (تعذّر التأكد من تقطيع الحروف، فافحصه قبل استخدامه مع العربي)' : letters[n] ? ' (انتبه: يقطّع النص إلى حروف، فاضبطه على الكلمات أو لا تستخدمه مع العربي)' : ''}`))

  const root = toolPath('galaxy')
  const galaxy = []
  for (const folder of existsSync(root) ? readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()) : []) {
    for (const file of readdirSync(join(root, folder.name))) {
      const html = readFileSync(join(root, folder.name, file), 'utf8')
      const tags = html.match(/Tags:\s*(.*?)\s*(?:-->|\*\/|\n)/)?.[1] ?? ''
      const lines = html.split('\n').length
      const remote = /url\(["']?https?:|<img[^>]+src=["']http/.test(html)
      galaxy.push({ name: `${folder.name}/${file}`, tags, lines, score: remote || lines > 260 ? 0 : score(query, folder.name, tags) })
    }
  }
  show('Galaxy', top(galaxy).map((i) => `- ${join(root, i.name)} (${i.lines} سطر) ${i.tags}`))

  if (existsSync('.design')) appendFileSync('.design/searches.txt', text + '\n')
  console.log('\nللمكونات الأساسية (زر، نافذة، نموذج، قائمة): npx shadcn@latest search @shadcn -q "<name>"')
}

async function uiSkills(args) {
  const r = await run('npx', ['-y', UI_SKILLS, ...args])
  process.stdout.write(r.stdout)
  if (r.code !== 0) die(`${r.stderr.trim().slice(-400)}\nهذا الأمر يحتاج الشبكة. إذا كنت داخل sandbox فاطلب الإذن وشغّله خارجه`)
  if (args[0] === 'get') {
    mkdirSync('.design/ui-skills', { recursive: true })
    const file = `.design/ui-skills/${args[1].split('/').pop()}.md`
    writeFileSync(file, r.stdout)
    console.error(`\nحُفظت في ${file}`)
  }
}

async function open(browser, url, width, height) {
  const page = await browser.page()
  await page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
  const result = await page.call('Page.navigate', { url })
  if (result.errorText) throw new Error(`${url}: ${result.errorText}`)
  await sleep(3000)
  return page
}

const capture = async (page) => (await page.call('Page.captureScreenshot', { format: 'jpeg', quality: 75 })).data

// Several captures in one picture, so there is a single file to open.
// Call it after the other pages are done: a page in the background is not painted correctly.
async function saveSheet(browser, name, [width, height], html) {
  const page = await browser.page()
  await page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await page.evaluate(`document.body.style.margin = 0; document.body.innerHTML = ${JSON.stringify(html)}; Promise.all([...document.images].map((i) => i.decode()))`)
  const { data } = await page.call('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
  mkdirSync('.design/shots', { recursive: true })
  const file = `.design/shots/${name}.jpg`
  writeFileSync(file, Buffer.from(data, 'base64'))
  return file
}

const picture = (data, width) => `<img width="${width}" src="data:image/jpeg;base64,${data}">`

// The first screen of each direction, numbered, desktop above phone.
async function compare(targets) {
  if (targets.length < 2) die('اكتب الملفات أو الروابط، مثل: compare .design/directions/1.html .design/directions/2.html .design/directions/3.html')
  console.error('التصوير يأخذ نحو نصف دقيقة. انتظر حتى يطبع مسار الصورة.')
  const browser = await openBrowser()
  try {
    const columns = []
    for (const target of targets) {
      const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href
      const shots = []
      for (const [width, height, shown] of [[1440, 900, 560], [390, 844, 260]]) {
        const page = await open(browser, url, width, height)
        shots.push(picture(await capture(page), shown))
        await page.close()
      }
      columns.push(`<div style="width:560px;text-align:center"><b style="font:700 40px sans-serif">${columns.length + 1}</b><br>${shots.join('<br><br>')}</div>`)
    }
    const direction = readJson(PLAN)?.rtl === false ? 'ltr' : 'rtl'
    const file = await saveSheet(browser, 'directions', [targets.length * 584, 1040], `<div dir="${direction}" style="display:flex;gap:24px;padding:8px 12px;background:#e8e8e8;height:1040px;box-sizing:border-box">${columns.join('')}</div>`)
    console.log(`${file}\nافتحها وتأكد أن الثلاثة سليمة ومختلفة فعلًا، ثم اعرضها على المستخدم وانتظر اختياره.`)
  } finally {
    browser.close()
  }
}

// One sheet of a scroll scene from the moment it enters the screen until it leaves,
// because text that is readable at the end can be covered on the way there.
async function scene([url, selector]) {
  if (!url || !selector) die('اكتب الرابط ومحدد القسم، مثل: scene http://localhost:5173 "#story"')
  console.error('التصوير يأخذ نحو نصف دقيقة. انتظر حتى يطبع مسار الصورة.')
  const browser = await openBrowser()
  const shots = []
  try {
    for (const [width, height, shown] of [[1440, 900, 514], [390, 844, 253]]) {
      const page = await open(browser, url, width, height)
      const box = await page.evaluate(`(() => {
        const e = document.querySelector(${JSON.stringify(selector)})
        const r = (e?.closest('.pin-spacer') ?? e)?.getBoundingClientRect()
        return r && { top: r.top + scrollY, height: r.height }
      })()`)
      if (!box) throw new Error(`لا يوجد عنصر بالمحدد ${selector}`)
      const from = Math.max(0, box.top - height * 0.6)
      const to = Math.max(from, box.top + box.height - height * 0.5)
      for (let step = 0; step < 6; step++) {
        await page.evaluate(`window.scrollTo({ top: ${Math.round(from + ((to - from) * step) / 5)}, behavior: 'instant' })`)
        await sleep(1200)
        shots.push(picture(await capture(page), shown))
      }
      await page.close()
    }
    const name = 'scene-' + (selector.replace(/[^\w-]+/g, '') || 'main')
    const file = await saveSheet(browser, name, [1560, 1270], `<div style="display:flex;flex-wrap:wrap;gap:8px">${shots.join('')}</div>`)
    console.log(`${file}\nافتح الصورة: النص مقروء في كل لقطة، ولا يغطيه عنصر متحرك.`)
  } finally {
    browser.close()
  }
}

const pass = (command, args) => {
  const r = spawnSync(command, args, { stdio: 'inherit', env: toolEnv() })
  process.exit(r.status ?? 1)
}

const HELP = `الأوامر:
  setup                         حمّل الأدوات بنسخ ثابتة وتأكد من المتصفح
  plan --kind <kind> --mode <mode> --motion <calm|balanced|bold> --images <mine|generate|licensed|none>
       --feel "<الإحساس>" --concept "<الفكرة الكبيرة>" --ideas "<فكرة>; <فكرة>" [--avoid "<ما لا يريده>"]
       --answer "<كلام المستخدم>" [--ltr]
                                أنشئ الخطة حسب نوع المشروع وجواب المستخدم
  next                          الخطوة الحالية وتعليمات أدواتها
  read <tool> [name]            دليل الأداة من صاحبها
  done <tool> --files "a,b" --note "…" [--items "x"]
                                سجّل الأداة وتأكد من أثرها في الكود
  skip <tool> --reason "…" --approved "<كلام المستخدم>"
  idea <n> --files "a,b" --note "…"
                                سجّل فكرة اختارها المستخدم بعد تنفيذها
  image make "<prompt>" --out <file> [--ratio 16:9] [--size 2K] [--transparent] [--ref <file>]
  image layers <file> --parts "a; b"
                                ولّد صورة، أو افصلها إلى طبقات تتحرك (Nano Banana، مدفوع)
  image add <file> --by "<أداة>" --prompt "…"
                                سجّل صورة ولّدتها بأداة أخرى
  find "<english words>"        ابحث في Cult UI وReact Bits وGalaxy مرة واحدة
  style <kind> "<facts>" …      تكوينات Taste
  look <url> --kind <kind> …    معاينة Taste على 5 مقاسات
  compare <file|url> …          الاتجاهات المقترحة جنب بعض في صورة واحدة
  scene <url> "<selector>"      لقطات مشهد التمرير من بدايته لنهايته في صورة واحدة
  impeccable <command> …        محرك Impeccable (detect, shot, measure …)
  unslop <paths> …              فاحص unslop
  ui-skills start|categories|list --category <c>|get <slug>
الفحص النهائي: node check.mjs --url <url>`

const [command, ...args] = process.argv.slice(2)
if (command === 'setup') await setup()
else if (command === 'plan') await plan(args)
else if (command === 'next') await next().catch((e) => die(e.message))
else if (command === 'read') read(args)
else if (command === 'done') await done(args).catch((e) => die(e.message))
else if (command === 'idea') await idea(args).catch((e) => die(e.message))
else if (command === 'image') await image(args).catch((e) => die(e.message))
else if (command === 'skip') await skip(args).catch((e) => die(e.message))
else if (command === 'find') await find(args)
else if (command === 'ui-skills') await uiSkills(args)
else if (command === 'compare') await compare(args).catch((e) => die(e.message))
else if (command === 'scene') await scene(args).catch((e) => die(e.message))
else if (command === 'style' || command === 'look') pass('node', [toolPath('taste', 'scripts', command + '.mjs'), ...args])
else if (command === 'impeccable') pass(launcher(), args)
else if (command === 'unslop') pass('node', [toolPath('unslop', 'scripts', 'detect.js'), ...args])
else console.log(HELP)
