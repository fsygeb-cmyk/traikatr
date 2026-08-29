/**
 * يبني ملفات بيانات الموقع من مستودع بيانات MyAnimeList المفتوح.
 * الاستخدام:  node scripts/build-data.mjs
 *
 * المخرجات:
 *   src/data/catalog.json    قائمة الأنمي (مضغوطة)
 *   src/data/synopsis.json   الملخصات
 *   src/data/meta.json       التصنيفات والاستوديوهات والسنوات
 */
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const TMP = path.join(ROOT, '.tmp')
const SRC = path.join(TMP, 'anime-dataset')
const OUT = path.join(ROOT, 'src', 'data')

const TOP_N = Number(process.env.TOP_N || 5000)      // عدد الأنمي في الكتالوج
const SYNOPSIS_N = Number(process.env.SYNOPSIS_N || 1500) // عدد الملخصات المحفوظة
const SYNOPSIS_MAX = 620

function ensureSource() {
  if (fs.existsSync(path.join(SRC, 'data', 'anime.csv'))) return
  fs.rmSync(TMP, { recursive: true, force: true })
  fs.mkdirSync(TMP, { recursive: true })
  console.log('⏬  تنزيل مجموعة البيانات من GitHub...')
  execSync(`git clone --depth 1 https://github.com/meesvandongen/anime-dataset "${SRC}"`, {
    stdio: 'inherit',
  })
}

/* ---------- قراءة CSV بسيطة تدعم علامات التنصيص ---------- */
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
    else if (c !== '\r') field += c
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows
}

function readCsv(file) {
  const text = fs.readFileSync(file, 'utf8')
  const rows = parseCsv(text)
  const header = rows.shift()
  return rows.filter((r) => r.length >= header.length - 1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])))
}

function seasonFromDate(dateStr) {
  if (!dateStr) return ['', 0]
  const [y, m] = dateStr.split('-').map(Number)
  if (!y || !m) return ['', 0]
  const season = m <= 3 ? 'winter' : m <= 6 ? 'spring' : m <= 9 ? 'summer' : 'fall'
  return [season, y]
}

function cleanTitle(s) {
  return (s || '').replace(/\s+/g, ' ').trim()
}

function trimSynopsis(s) {
  if (!s) return ''
  let t = s.replace(/\[Written by MAL Rewrite\]/gi, '').replace(/\r/g, '').replace(/\n{2,}/g, '\n').trim()
  if (t.length > SYNOPSIS_MAX) t = t.slice(0, SYNOPSIS_MAX).replace(/\s+\S*$/, '') + '…'
  return t
}

ensureSource()
fs.mkdirSync(OUT, { recursive: true })

console.log('📖  قراءة التصنيفات والاستوديوهات...')
const genres = new Map(readCsv(path.join(SRC, 'data', 'genres.csv')).map((g) => [Number(g.id), g.name]))
const studios = new Map(readCsv(path.join(SRC, 'data', 'studios.csv')).map((s) => [Number(s.id), s.name]))

console.log('📖  قراءة كتالوج الأنمي...')
const anime = readCsv(path.join(SRC, 'data', 'anime.csv'))
console.log(`   └ ${anime.length.toLocaleString()} عنوان`)

const ALLOWED_TYPES = new Set(['tv', 'movie', 'ova', 'ona', 'special', 'tv_special', 'music'])
let rows = anime
  .filter((a) => ALLOWED_TYPES.has(a.media_type))
  .filter((a) => a.image)
  .sort((a, b) => Number(b.num_list_users || 0) - Number(a.num_list_users || 0))
  .slice(0, TOP_N)

console.log(`   └ أفضل ${rows.length.toLocaleString()} حسب عدد الأعضاء`)

const catalog = []
const synopses = {}
let withSynopsis = 0

for (const a of rows) {
  const id = Number(a.id)
  const file = path.join(SRC, 'data', 'anime', `${id}.json`)
  let detail = null
  try { detail = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { /* لا يوجد ملف تفاصيل */ }

  const genreIds = (a.genres || '').split(';').map(Number).filter(Boolean)
  const studioIds = (a.studios || '').split(';').map(Number).filter(Boolean)
  const season = detail?.start_season?.season || seasonFromDate(a.start_date)[0]
  const year = detail?.start_season?.year || seasonFromDate(a.start_date)[1]

  catalog.push([
    id,
    cleanTitle(a.title),
    cleanTitle(a.titleEn),
    cleanTitle(a.titleJa),
    a.image,                                  // مسار الصورة على CDN
    a.mean ? Number(a.mean) : null,           // التقييم
    a.rank ? Number(a.rank) : null,           // الترتيب العالمي
    a.popularity ? Number(a.popularity) : null,
    Number(a.num_list_users || 0),            // الأعضاء
    Number(a.num_scoring_users || 0),
    Number(a.num_episodes || 0),
    a.media_type,
    a.status,
    a.rating,
    Number(a.average_episode_duration || 0),  // بالثواني
    season,
    year,
    genreIds,
    studioIds,
    a.start_date || '',
    a.end_date || '',
    detail?.nsfw === 'black' || detail?.nsfw === 'gray' ? 1 : 0,
  ])

  if (withSynopsis < SYNOPSIS_N) {
    const syn = trimSynopsis(detail?.synopsis || '')
    if (syn) { synopses[id] = syn; withSynopsis++ }
  }
}

console.log(`   └ ${withSynopsis.toLocaleString()} ملخص`)

/* ---------- إحصاءات ---------- */
const genreCount = new Map()
const studioCount = new Map()
const yearCount = new Map()
const typeCount = new Map()
for (const c of catalog) {
  for (const g of c[17]) genreCount.set(g, (genreCount.get(g) || 0) + 1)
  for (const s of c[18]) studioCount.set(s, (studioCount.get(s) || 0) + 1)
  if (c[16]) yearCount.set(c[16], (yearCount.get(c[16]) || 0) + 1)
  const t = c[11]
  typeCount.set(t, (typeCount.get(t) || 0) + 1)
}

const meta = {
  count: catalog.length,
  generatedAt: new Date().toISOString(),
  source: 'MyAnimeList (via meesvandongen/anime-dataset)',
  genres: [...genreCount.entries()]
    .map(([id, count]) => ({ id, name: genres.get(id) || String(id), count }))
    .sort((a, b) => b.count - a.count),
  studios: [...studioCount.entries()]
    .map(([id, count]) => ({ id, name: studios.get(id) || String(id), count }))
    .sort((a, b) => b.count - a.count),
  years: [...yearCount.entries()].map(([year, count]) => ({ year, count })).sort((a, b) => b.year - a.year),
  types: [...typeCount.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
}

fs.writeFileSync(path.join(OUT, 'catalog.json'), JSON.stringify(catalog))
fs.writeFileSync(path.join(OUT, 'synopsis.json'), JSON.stringify(synopses))
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta))

/* وضع FULL: يكتب كل البيانات (كل الأنمي وكل الملخصات) في .tmp/full
   لتستخدمها النسخة الثابتة (لا قيد على حجم الحزمة هناك) */
if (process.env.FULL === '1') {
  fs.mkdirSync(path.join(ROOT, '.tmp', 'full'), { recursive: true })
  fs.writeFileSync(path.join(ROOT, '.tmp', 'full', 'catalog.json'), JSON.stringify(catalog))
  fs.writeFileSync(path.join(ROOT, '.tmp', 'full', 'synopsis.json'), JSON.stringify(synopses))
  fs.writeFileSync(path.join(ROOT, '.tmp', 'full', 'meta.json'), JSON.stringify(meta))
  console.log(`   └ FULL: ${catalog.length.toLocaleString()} أنمي في .tmp/full`)
}

const size = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' KB'
console.log('✅  تم بناء البيانات:')
console.log(`   ├ catalog.json  ${size('catalog.json')}`)
console.log(`   ├ synopsis.json ${size('synopsis.json')}`)
console.log(`   └ meta.json     ${size('meta.json')}`)
