/**
 * يبني نسخة ثابتة من الموقع داخل مجلد docs/ لتُخدم كصفحات حقيقية
 * (GitHub Pages / jsDelivr / أي استضافة ثابتة) بدون الحاجة إلى خادم.
 *
 * الاستخدام: npm run build:static
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import catalog from '../src/data/catalog.json'
import synopsis from '../src/data/synopsis.json'
import meta from '../src/data/meta.json'
import { CSS } from '../src/assets/styles'
import {
  AR_TITLES, GENRE_AR, TYPE_AR, STATUS_AR, RATING_AR, SEASON_AR, SOURCE_AR, normalize,
} from '../src/i18n'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs')
fs.mkdirSync(out, { recursive: true })

type Row = [number, string, string, string, string, number | null, number | null, number | null,
  number, number, number, string, string, string, number, string | null, number | null,
  number[], number[], string, string, number]

const rows = catalog as unknown as Row[]

/* العناوين العربية: نطابق الأسماء الإنجليزية/اليابانية مع قاموس الترجمات */
const ar: Record<string, string> = {}
for (const r of rows) {
  const key =
    AR_TITLES[normalize(r[2])] || AR_TITLES[normalize(r[1])] || AR_TITLES[normalize(r[3])] || ''
  if (key) ar[String(r[0])] = key
}

const data = {
  c: rows,
  s: synopsis as unknown as Record<string, string>,
  g: meta.genres.map((x) => [x.id, x.name, x.count]),
  st: meta.studios.map((x) => [x.id, x.name]),
  y: meta.years.map((x) => [x.year, x.count]),
  ar,
  tr: {
    genre: GENRE_AR, type: TYPE_AR, status: STATUS_AR, rating: RATING_AR,
    season: SEASON_AR, source: SOURCE_AR,
  },
  gen: new Date().toISOString(),
}

fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify(data))
fs.writeFileSync(path.join(out, 'styles.css'), CSS)

const size = (f: string) => (fs.statSync(path.join(out, f)).size / 1024).toFixed(0) + ' KB'
console.log('✅  النسخة الثابتة جاهزة في docs/')
console.log(`   ├ index.html  ${size('index.html')}`)
console.log(`   ├ app.js      ${size('app.js')}`)
console.log(`   ├ styles.css  ${size('styles.css')}`)
console.log(`   └ data.json   ${size('data.json')}`)
