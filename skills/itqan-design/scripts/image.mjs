// Pictures for the design: made with Nano Banana, split into layers that can move, or recorded from another tool.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { readJson, writeJson } from './lib.mjs'

export const IMAGES = '.design/images.json'
export const readImages = () => readJson(IMAGES) ?? []

const API = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const MODEL = process.env.ITQAN_IMAGE_MODEL || 'gemini-nano-banana-3'
// List price per picture in USD. An estimate for the user, not a bill.
const PRICE = { '1K': 0.034, '2K': 0.05, '4K': 0.113 }
const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }

const option = (args, name) => (args.includes(name) ? args[args.indexOf(name) + 1]?.trim() : undefined)
const typeOf = (file) => TYPES[extname(file).toLowerCase()]

const NO_KEY = `لا يوجد GEMINI_API_KEY في هذه الجلسة. بالترتيب:
1. إذا كانت عندك أداة توليد صور، فاستخدمها، ثم سجّل الصورة: image add <file> --by "<الأداة>" --prompt "<الوصف>"
2. وإلا فخيّر المستخدم: يضيف مفتاحه من https://aistudio.google.com/apikey في التيرمينال قبل تشغيلك (مدفوع)، أو تعطيه الأوصاف جاهزة يولّد بها الصور بنفسه، أو صور مرخّصة.
لا تطلب المفتاح في المحادثة ولا تكتبه في ملف داخل المشروع.`

async function request(body) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error(NO_KEY)
  console.error('التوليد قد يأخذ عدة دقائق. انتظر.')
  const response = await fetch(API, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, store: false, ...body }),
    signal: AbortSignal.timeout(420000),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(`لم تتولد الصورة (HTTP ${response.status}): ${String((Array.isArray(data) ? data[0] : data)?.error?.message ?? '').slice(0, 300)}`)
  // Pictures inside thought steps are drafts, so only the model's output counts.
  const pictures = (data?.steps ?? []).filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).filter((c) => c.type === 'image' && c.data)
  if (!pictures.length) throw new Error('رد المولّد بدون صورة. وضّح الوصف أو غيّره ثم أعد المحاولة')
  return pictures
}

const input = (file) => {
  if (!existsSync(file)) throw new Error(`${file} غير موجود`)
  if (!typeOf(file)) throw new Error(`${file}: استخدم png أو jpg أو webp`)
  return { type: 'image', mime_type: typeOf(file), data: readFileSync(file).toString('base64') }
}

function save(file, picture) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, Buffer.from(picture.data, 'base64'))
  const mb = statSync(file).size / 1e6
  console.log(`${file} (${mb.toFixed(1)} MB)${mb > 1 ? ' — ثقيلة على الجوال. حوّلها إلى webp أو صغّرها قبل التسليم' : ''}`)
}

const record = (entries) => writeJson(IMAGES, [...readImages().filter((i) => !entries.some((e) => e.file === i.file)), ...entries])

const spent = () => {
  const total = readImages().reduce((sum, i) => sum + (i.cost ?? 0), 0)
  console.log(`التكلفة التقريبية لصور هذا المشروع: $${total.toFixed(2)}`)
}

async function make(args) {
  const prompt = args[0]
  const out = option(args, '--out')
  if (!prompt || prompt.startsWith('--') || !out) throw new Error('اكتب: image make "<وصف بالإنجليزية>" --out public/images/<name>.jpg [--ratio 16:9] [--size 1K|2K|4K] [--transparent] [--ref <file>]')
  const size = option(args, '--size') ?? '2K'
  if (!PRICE[size]) throw new Error('المقاسات: 1K أو 2K أو 4K')
  const transparent = args.includes('--transparent')
  const type = typeOf(out)
  if (!['image/png', 'image/jpeg'].includes(type)) throw new Error('اسم الملف في --out ينتهي بـ png أو jpg')
  if (transparent && type !== 'image/png') throw new Error('الخلفية الشفافة تحتاج ملف png')
  const ref = option(args, '--ref')
  const [picture] = (await request({
    input: [...(ref ? [input(ref)] : []), { type: 'text', text: prompt }],
    response_format: { type: 'image', mime_type: type, image_size: size, ...(option(args, '--ratio') ? { aspect_ratio: option(args, '--ratio') } : {}), ...(transparent ? { background: 'transparent' } : {}) },
  })).slice(-1)
  save(out, picture)
  record([{ file: out, source: 'generated', by: MODEL, prompt, cost: PRICE[size] }])
  spent()
}

// One picture becomes a filled-in background and cut-out parts on the same canvas, ready to move at different speeds.
async function layers(args) {
  const file = args[0]
  const parts = option(args, '--parts')?.split(';').map((p) => p.trim()).filter(Boolean) ?? []
  if (!file || parts.length < 1 || parts.length > 5) throw new Error('اكتب من جزء إلى 5 أجزاء، من الأبعد إلى الأقرب: image layers public/images/hero.jpg --parts "the dunes; the horse" [--ratio 16:9] [--size 1K|2K]')
  const size = option(args, '--size') ?? '2K'
  if (!PRICE[size]) throw new Error('المقاسات: 1K أو 2K أو 4K')
  const list = parts.map((p, n) => `(${n + 2}) ${p}, isolated at its exact original position and size on a transparent background`)
  const text = `Decompose this image into ${parts.length + 1} separate full-canvas registered layers, keeping every element at its EXACT original pixel coordinates and scale (do not re-center, enlarge, or crop any layer): (1) the clean, fully inpainted background with all the following subjects removed, ${list.join(', ')}.`
  const pictures = await request({
    input: [input(file), { type: 'text', text }],
    generation_config: { thinking_level: 'high' },
    response_format: { type: 'image', mime_type: 'image/png', image_size: size, ...(option(args, '--ratio') ? { aspect_ratio: option(args, '--ratio') } : {}) },
  })
  const base = file.slice(0, -extname(file).length)
  const entries = pictures.map((picture, n) => {
    const name = `${base}-layer-${n}.png`
    save(name, picture)
    return { file: name, source: 'generated', by: MODEL, prompt: n ? parts[n - 1] ?? 'layer' : 'background', from: file, cost: PRICE[size] }
  })
  record(entries)
  if (pictures.length !== parts.length + 1) console.log(`طلبت ${parts.length + 1} طبقات ورجعت ${pictures.length}. افتحها قبل استخدامها.`)
  console.log('رتّبها فوق بعض بالمقاس نفسه: 0 الخلفية، ثم الأبعد فالأقرب. حرّك الأقرب أكثر، ووسّع الخلفية قليلًا حتى لا تظهر حوافها.')
  spent()
}

function add(args) {
  const file = args[0]
  const by = option(args, '--by')
  const prompt = option(args, '--prompt')
  if (!file || !by || !prompt) throw new Error('اكتب: image add <file> --by "<أداة التوليد>" --prompt "<الوصف الذي ولّدتها به>"')
  if (!existsSync(file)) throw new Error(`${file} غير موجود. احفظ الصورة داخل المشروع أولًا`)
  record([{ file: join(file), source: 'generated', by, prompt }])
  console.log(`سُجلت ${file}`)
}

export async function image([command, ...args]) {
  if (command === 'make') return make(args)
  if (command === 'layers') return layers(args)
  if (command === 'add') return add(args)
  throw new Error('الأوامر: image make، وimage layers، وimage add')
}
