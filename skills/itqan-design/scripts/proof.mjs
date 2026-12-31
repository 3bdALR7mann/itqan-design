// Evidence that each tool was really used, read from the plan and from the code that actually loads.
// design.mjs asks after every tool; check.mjs asks once more at the end.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { readImages } from './image.mjs'
import { PLAN, TOOLS, detectPlatform, plain, readJson, registry, sourceGraph, toolPath } from './lib.mjs'

// The titles match the headings in references/steps.md.
export const STEPS = [
  { title: 'الاتجاه', tools: ['taste'], docs: true },
  { title: 'الأساس', tools: ['ui-skills', 'shadcn', 'lucide'], images: true },
  { title: 'المكونات المميزة', tools: ['cult-ui', 'react-bits', 'galaxy', 'embla'] },
  { title: 'الحركة', tools: ['motion-design', 'motion', 'gsap'], ideas: true },
  { title: 'الصقل', tools: ['feel-better'] },
  { title: 'المراجعة', tools: ['impeccable', 'unslop'], review: true },
]

export const REVIEW = '.design/review.md'
const TEMPLATE = join(import.meta.dirname, '..', 'references', 'review.md')
const COLOR = /#[0-9a-f]{6}\b|\b(?:oklch|rgba?|hsla?)\([^)]+\)/gi

// The rows of one section of a review: [first cell, second cell, the rest].
export const rowsOf = (file, title) => {
  const text = existsSync(file) ? readFileSync(file, 'utf8') : ''
  const body = text.split(/^## /m).find((part) => part.split('\n')[0].trim().toLowerCase() === title.toLowerCase()) ?? ''
  const cells = [...body.matchAll(/^\|(.+?)\|(.*?)\|(.*)$/gm)].map((m) => m.slice(1).map((c) => c.replace(/\|\s*$/, '').trim()))
  return cells.slice(2)
}
const doc = (name) => ['.', 'docs', '..', '../docs', '../..', '../../docs'].map((d) => join(d, name)).find((f) => existsSync(f))

export async function readProof(cwd = process.cwd()) {
  const plan = readJson(PLAN)
  if (!plan) throw new Error(`لا يوجد ${PLAN} هنا. ادخل مجلد التطبيق، أو ابدأ بالأمر plan`)
  const platform = detectPlatform(cwd)
  if (plan.platform !== platform) throw new Error(`الخطة لمشروع ${plan.platform} والمجلد الحالي ${platform}`)
  if (!existsSync(toolPath('unslop'))) throw new Error('الأدوات غير محمّلة. شغّل الأمر setup')

  const web = platform.startsWith('web')
  const graph = sourceGraph(cwd)
  const loaded = new Map(graph.files.map((f) => [f.path, f]))
  const importing = (pattern) => graph.files.filter((f) => f.imports.some((i) => pattern.test(i)))
  const inCode = (pattern) => graph.files.some((f) => pattern.test(f.text))
  const entry = (id) => plan.tools[id] ?? {}
  const uiDir = (() => {
    const alias = readJson('components.json')?.aliases?.ui
    if (!alias) return null
    const tail = alias.replace(/^[@~]\//, '')
    return [join('src', tail), tail].find((d) => existsSync(d)) ?? null
  })()
  const borrowed = new Set(['cult-ui', 'react-bits', 'galaxy'].flatMap((id) => entry(id).files ?? []))
  const own = (files) => files.filter((f) => !borrowed.has(f.path) && !(uiDir && f.path.startsWith(uiDir + '/')))

  const problems = []
  const proof = {}
  const waived = new Map()
  const add = (tool, text) => (proof[tool] ??= []).push(text)
  // A finding can stay only with a written reason, and the reason is shown to the user.
  const fail = (tool, rule, text) => {
    const reason = plan.accepted?.[`${tool}:${rule}`]
    if (reason && String(reason).trim().length >= 15) waived.set(`${tool}:${rule}`, reason)
    else problems.push({ tool, rule, text })
  }
  // Missing proof that a tool was used. No written reason can replace it.
  const need = (tool, rule, text) => problems.push({ tool, rule, text })

  const paper = (name) => {
    const file = doc(name)
    const text = file ? readFileSync(file, 'utf8') : ''
    if (text.length < 400) return `${name} غير موجود أو شبه فارغ`
    if (name === 'DESIGN.md' && new Set(text.match(COLOR)).size < 4) return 'DESIGN.md بدون قيم الألوان الفعلية ودور كل لون'
    // A page is planned as scenes before it is built, so the chosen idea reaches further than the first screen.
    if (name === 'DESIGN.md' && web && plan.kind !== 'dashboard' && plan.wants?.concept) {
      const story = text.split(/^#+ /m).find((part) => /story|القصة/i.test(part.split('\n')[0])) ?? ''
      const scenes = story.split('\n').filter((line) => /^\|/.test(line)).length - 2
      if (scenes < 4) return `DESIGN.md بدون قصة الصفحة: قسم "## Story" وفيه جدول من 5 إلى 7 مشاهد. الموجود ${Math.max(scenes, 0)}`
    }
  }
  const documents = () => ['PRODUCT.md', 'DESIGN.md'].map(paper).filter(Boolean)

  // The axes come from the template and the total is added up here, so a score cannot be claimed without its parts.
  const reviewed = (tool, title) => {
    const given = rowsOf(REVIEW, title)
    const rows = rowsOf(TEMPLATE, title).map(([question]) => {
      const axis = question.split(':')[0]
      const [, score, reason] = given.find(([cell]) => plain(cell).startsWith(plain(axis))) ?? []
      return { axis, score: score?.match(/^~?\s*([0-4]|n\/a)\s*(?:\/\s*4)?$/i)?.[1], reason: reason ?? '' }
    })
    const empty = rows.filter((r) => !r.score || r.reason.length < 15).map((r) => r.axis)
    const scored = rows.filter((r) => /\d/.test(r.score))
    if (empty.length) return need(tool, 'review', `${REVIEW}، قسم ${title}: محاور بدون درجة أو سبب من الصفحة: ${empty.join('، ')}`)
    if (scored.length < rows.length - 3) return need(tool, 'review', `${REVIEW}، قسم ${title}: ثلاثة محاور n/a على الأكثر`)
    for (const r of scored.filter((r) => r.score < 2)) fail(tool, r.axis, `محور «${r.axis}» درجته ${r.score}، وهذا عيب كبير. أصلحه ثم أعد تقييمه`)
    add(tool, `المراجعة ${scored.reduce((sum, r) => sum + Number(r.score), 0)}/${scored.length * 4}`)
  }

  const fromRegistry = async (id, t) => {
    if (!t.items?.length) return need(id, 'items', 'سجّل في --items اسم المكوّن كما هو في المكتبة')
    const names = new Set((await registry(id)).map((i) => i.name))
    for (const item of t.items) {
      const name = item.split('/').pop()
      if (!names.has(name)) need(id, item, `${item} غير موجود في المكتبة`)
      else add(id, name)
    }
  }

  const checks = {
    impeccable() {
      for (const text of documents()) need('impeccable', 'document', text)
      reviewed('impeccable', 'Impeccable')
    },
    taste(t) {
      if (!['choose', 'show3'].includes(plan.mode)) return
      const known = ['styles', 'directions'].flatMap((name) => readJson(toolPath('taste', 'library', name + '.json')) ?? []).map((s) => s.id)
      const id = t.items?.[0]
      if (!known.includes(id)) need('taste', 'style', 'سجّل في --items معرّف التكوين الذي اخترته من أمر style')
      else add('taste', `التكوين ${id}`)
    },
    unslop() {
      reviewed('unslop', 'unslop')
    },
    'ui-skills'() {
      const dir = '.design/ui-skills'
      const saved = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')) : []
      if (saved.length < 1 || saved.length > 3) need('ui-skills', 'count', `المطلوب من 1 إلى 3 مهارات عبر أمر ui-skills get، والموجود ${saved.length}`)
      else add('ui-skills', saved.map((f) => f.replace('.md', '')).join('، '))
    },
    'feel-better'() {
      if (!web) return
      if (!inCode(/active:|:active|whileTap/)) need('feel-better', 'press', 'الأزرار لا تتغير عند الضغط')
      if (!inCode(/text-(?:balance|pretty)|text-wrap(?:-style)?\s*:\s*(?:balance|pretty)|textWrap/)) need('feel-better', 'wrap', 'العناوين بدون text-balance، فقد تبقى كلمة وحدها في السطر')
      add('feel-better', 'استجابة عند الضغط ونص متوازن')
    },
    'motion-design'() {
      const design = doc('DESIGN.md')
      if (!design || !/^#+\s.*(motion|الحركة)/im.test(readFileSync(design, 'utf8'))) need('motion-design', 'section', 'أضف قسم الحركة إلى DESIGN.md: الشخصية والمدد الثلاث ومنحنى الحركة')
      if (!web) return
      const code = graph.files.map((f) => f.text).join('\n')
      for (const token of ['--motion-quick', '--motion-standard', '--motion-slow', '--ease-signature']) {
        const defined = new RegExp(token + '\\s*:').test(code)
        const used = code.split(token).length - 1 - (code.match(new RegExp(token + '\\s*:', 'g')) ?? []).length
        if (!defined || used < 1) need('motion-design', token, `${token} ${defined ? 'معرّف لكنه غير مستخدم' : 'غير معرّف في CSS'}`)
        else add('motion-design', `${token} ×${used}`)
      }
    },
    shadcn() {
      const used = graph.files.filter((f) => uiDir && f.path.startsWith(uiDir + '/') && !borrowed.has(f.path))
      if (!used.length) need('shadcn', 'unused', 'لا يوجد مكوّن shadcn مستورد في الواجهة')
      else add('shadcn', used.map((f) => f.path.split('/').pop().replace(/\.\w+$/, '')).join('، '))
    },
    lucide() {
      const used = importing(/^(lucide|lucide-react|lucide-react-native|lucide-static|@lucide\/[\w-]+)$/)
      if (!own(used).length) need('lucide', 'unused', 'لا توجد أيقونة Lucide مستوردة في واجهتك')
      else add('lucide', `${own(used).length} ملف`)
      const other = importing(/^(react-icons|@heroicons|@phosphor-icons|phosphor-react|@tabler\/icons|@radix-ui\/react-icons|@expo\/vector-icons)/)
      if (other.length) fail('lucide', 'mixed', `مكتبة أيقونات ثانية مع Lucide: ${other[0].path}`)
    },
    'cult-ui': (t) => fromRegistry('cult-ui', t),
    'react-bits': (t) => fromRegistry('react-bits', t),
    galaxy(t) {
      if (!t.items?.length) return need('galaxy', 'items', 'سجّل في --items ملف العنصر الأصلي، مثل "Toggle-switches/name.html"')
      for (const item of t.items) if (!existsSync(toolPath('galaxy', item))) need('galaxy', item, `${item} غير موجود في Galaxy`)
      for (const path of t.files ?? []) {
        const text = loaded.get(path)?.text ?? ''
        if (!/uiverse/i.test(text)) need('galaxy', 'credit', `${path}: أضف تعليقًا باسم المصمم وUiverse.io`)
        if (/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b(?!-)|\b(?:rgb|hsl)a?\(/i.test(text)) fail('galaxy', 'colors', `${path}: فيه ألوان ثابتة. استخدم ألوان المشروع`)
      }
      add('galaxy', t.items.join('، '))
    },
    embla() {
      const used = importing(/^embla-carousel/)
      if (!used.length) return need('embla', 'unused', 'Embla غير مستوردة في صفحة تعمل')
      if (plan.rtl && !inCode(/direction\s*:\s*["'`]rtl|direction\s*:\s*\w*dir/i)) fail('embla', 'rtl', 'أضف direction: "rtl" إلى خيارات Embla، وإلا انعكس السحب والأزرار')
      add('embla', used.map((f) => f.path).join('، '))
    },
    motion() {
      const used = own(importing(/^(motion|motion\/.+|motion-v|framer-motion)$/))
      if (!used.length) return need('motion', 'unused', 'Motion غير مستخدمة في مكوّناتك (وجودها داخل مكوّن جاهز لا يكفي)')
      if (!inCode(/reducedMotion\s*=|useReducedMotion/)) fail('motion', 'reduced', 'أضف <MotionConfig reducedMotion="user"> حول التطبيق')
      if (platform === 'web-react' && !used.some((f) => /AnimatePresence|\blayout(Id)?\b|\bdrag\b|Reorder|useSpring|useAnimate|animate=\{(?!\{)|animate=\{\{[^}]*\?/.test(f.text))) fail('motion', 'state', 'مستخدمة لحركة بسيطة يكفيها CSS. استخدمها لشيء يظهر أو يختفي أو يغيّر مكانه (AnimatePresence أو layout)')
      add('motion', used.map((f) => f.path).join('، '))
    },
    gsap() {
      const used = own(importing(/^gsap(\/|$)/))
      if (!used.length) return need('gsap', 'unused', 'GSAP غير مستخدمة في مكوّناتك (وجودها داخل مكوّن جاهز لا يكفي)')
      if (platform === 'web-react' && !own(importing(/^@gsap\/react$/)).length) fail('gsap', 'hook', 'استخدم useGSAP من @gsap/react حتى تتنظف الحركة عند الخروج')
      for (const f of used) {
        if (!/matchMedia|prefers-reduced-motion|useReducedMotion/.test(f.text)) fail('gsap', 'reduced', `${f.path}: لا يراعي تقليل الحركة. استخدم gsap.matchMedia()`)
        if (f.imports.some((i) => /^(motion|framer-motion)(\/|$)/.test(i))) fail('gsap', 'mixed', `${f.path}: يجمع GSAP وMotion. افصلهما حتى لا يحرّكا العنصر نفسه`)
      }
      if (plan.kind !== 'dashboard' && !used.some((f) => /scrollTrigger/i.test(f.text))) fail('gsap', 'scroll', 'مستخدمة لحركة دخول فقط. استخدمها لمشهد يتبع التمرير بـ ScrollTrigger، ثم شاهده بالأمر scene')
      add('gsap', used.map((f) => f.path).join('، '))
    },
  }

  async function checkTool(tool) {
    const t = entry(tool.id)
    if (t.status === 'skipped') {
      if (tool.guide) return need(tool.id, 'skipped', 'أدوات الإرشاد والمراجعة لا تُستبعد')
      if (!String(t.note ?? '').trim() || !String(t.approved ?? '').trim()) need(tool.id, 'skipped', 'الاستبعاد يحتاج السبب وموافقة المستخدم بكلامه. استخدم الأمر skip')
      return
    }
    if (t.status !== 'used') return need(tool.id, 'todo', 'لم تُستخدم بعد')
    const note = plain(t.note)
    const twin = active.find((o) => o !== tool && entry(o.id).status === 'used' && plain(entry(o.id).note) === note)
    if (note.length < 20) need(tool.id, 'note', 'اكتب في --note ماذا أضافت الأداة لهذا التصميم')
    else if (twin) need(tool.id, 'note', `ملاحظتها منسوخة من ${twin.id}. اكتب ما أضافته هي`)
    if (!t.files?.length) need(tool.id, 'files', 'سجّل في --files الملفات التي ظهر فيها أثر الأداة')
    for (const path of t.files ?? []) {
      if (!existsSync(path)) need(tool.id, path, `${path} غير موجود`)
      else if (!/\.(md|json)$/.test(path) && !loaded.has(path)) need(tool.id, path, `${path} موجود لكن لا تستورده أي صفحة`)
    }
    await checks[tool.id](t)
  }

  const active = TOOLS.filter((t) => t.on.includes(platform))
  for (const tool of active) await checkTool(tool)

  // What the user chose before the work began. Plans from before the questions existed have no choices to keep.
  const ideas = plan.wants?.ideas ?? []
  const shown = (path) => loaded.has(path) || graph.files.some((f) => f.text.includes(path.split('/').pop()))
  for (const [n, idea] of ideas.entries()) {
    if (idea.dropped) continue
    const missing = (idea.files ?? []).find((path) => !existsSync(path) || !shown(path))
    if (!idea.files?.length) need('ideas', `${n + 1}`, `الفكرة ${n + 1} لم تُنفذ بعد: ${idea.text}`)
    else if (missing) need('ideas', `${n + 1}`, `الفكرة ${n + 1}: ${missing} غير موجود أو لا تستخدمه أي صفحة`)
  }
  if (plan.wants?.images?.includes('generate')) {
    const used = readImages().filter((i) => existsSync(i.file) && shown(i.file))
    if (!used.length) need('images', 'generated', 'طلب المستخدم صورًا مولّدة، ولا توجد صورة مسجلة بأمر image وظاهرة في الصفحة')
  }

  const broken = (id) => problems.some((p) => p.tool === id)
  const steps = STEPS.map((s) => ({ ...s, tools: s.tools.filter((id) => active.some((t) => t.id === id)) }))
    .filter((s) => s.tools.length || s.docs)
    .map((s) => ({
      ...s,
      left: s.tools.filter(broken),
      papers: s.docs ? documents() : [],
      choices: problems.filter((p) => (s.ideas && p.tool === 'ideas') || (s.images && p.tool === 'images')).map((p) => p.text),
    }))
  return {
    plan, ideas, platform, web, graph, loaded, entry, active, steps, problems, proof, waived, add, fail, need,
    current: steps.find((s) => s.left.length || s.papers.length || s.choices.length) ?? null,
    proven: active.filter((t) => entry(t.id).status === 'used' && !broken(t.id)).length,
  }
}
