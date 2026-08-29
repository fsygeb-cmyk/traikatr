/**
 * يبني نسخة ثابتة كاملة من الموقع داخل مجلد docs/
 *  - إن وُجدت البيانات الكاملة في .tmp/full (بعد FULL=1 npm run build:data) يستخدمها (كل الأنمي)
 *  - وإلا يستخدم بيانات src/data (أفضل 4000 أنمي)
 *  - الملخصات تُجزّأ إلى ملفات صغيرة تُحمّل عند الطلب (lazy)
 *
 * الاستخدام: npm run build:static
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { CSS } from '../src/assets/styles'
import {
  AR_TITLES, GENRE_AR, TYPE_AR, STATUS_AR, RATING_AR, SEASON_AR, SOURCE_AR, normalize,
} from '../src/i18n'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs')
fs.mkdirSync(out, { recursive: true })

const fullDir = path.join(root, '.tmp', 'full')
const FULL = fs.existsSync(path.join(fullDir, 'catalog.json'))
const base = FULL ? fullDir : path.join(root, 'src', 'data')
console.log(FULL ? '📦  الوضع الكامل: كل الأنمي' : '📦  الوضع المضغوط: أفضل 4000 أنمي (شغّل FULL=1 npm run build:data للكل)')

const read = (f: string) => JSON.parse(fs.readFileSync(path.join(base, f), 'utf8'))

const rows = read('catalog.json') as any[][]
const synAll = read('synopsis.json') as Record<string, string>
const meta = read('meta.json') as any

/* العناوين العربية */
const ar: Record<string, string> = {}
for (const r of rows) {
  const t = AR_TITLES[normalize(r[2] as string)] || AR_TITLES[normalize(r[1] as string)] || AR_TITLES[normalize(r[3] as string)]
  if (t) ar[String(r[0])] = t
}

/* 1) الملف الرئيسي */
const main = {
  v: new Date().toISOString().slice(0, 10),
  count: rows.length,
  c: rows,
  g: meta.genres.map((x: any) => [x.id, x.name, x.count]),
  st: meta.studios.map((x: any) => [x.id, x.name]),
  y: meta.years.map((x: any) => [x.year, x.count]),
  ar,
  tr: {
    genre: GENRE_AR, type: TYPE_AR, status: STATUS_AR, rating: RATING_AR,
    season: SEASON_AR, source: SOURCE_AR,
  },
}
fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify(main))

/* 2) حزم الملخصات (1000 ملخص لكل ملف) تُحمّل عند الطلب */
const synDir = path.join(out, 'syn')
fs.rmSync(synDir, { recursive: true, force: true })
fs.mkdirSync(synDir, { recursive: true })
const ids = Object.keys(synAll).map(Number).sort((a, b) => a - b)
const CHUNK = 1000
let chunks = 0
for (let i = 0; i < ids.length; i += CHUNK) {
  const part: Record<string, string> = {}
  for (const id of ids.slice(i, i + CHUNK)) part[String(id)] = synAll[String(id)]
  fs.writeFileSync(path.join(synDir, `s${Math.floor(i / CHUNK)}.json`), JSON.stringify(part))
  chunks++
}

/* 3) ملف التصميم */
fs.writeFileSync(path.join(out, 'styles.css'), CSS)

const size = (f: string) => (fs.statSync(path.join(out, f)).size / 1024).toFixed(0) + ' KB'
console.log('✅  النسخة الثابتة جاهزة في docs/')
console.log(`   ├ index.html   ${size('index.html')}`)
console.log(`   ├ app.js       ${size('app.js')}`)
console.log(`   ├ styles.css   ${size('styles.css')}`)
console.log(`   ├ data.json    ${size('data.json')}  (${rows.length.toLocaleString()} أنمي)`)
console.log(`   └ syn/         ${chunks} حزمة (${ids.length.toLocaleString()} ملخص)`)
