import catalogJson from './data/catalog.json'
import synopsisJson from './data/synopsis.json'
import metaJson from './data/meta.json'
import type { Anime } from './types'
import { AR_TITLES, normalize } from './i18n'

/** صف في الكتالوج:
 * [0]id [1]title [2]titleEn [3]titleJa [4]image [5]score [6]rank [7]popularity
 * [8]members [9]scoredBy [10]episodes [11]type [12]status [13]rating [14]durationSec
 * [15]season [16]year [17]genreIds [18]studioIds [19]start [20]end [21]nsfw
 */
export type Row = [
  number, string, string, string, string,
  number | null, number | null, number | null, number, number, number,
  string, string, string, number, string | null, number | null,
  number[], number[], string, string, number
]

const rows = catalogJson as unknown as Row[]
const synopsisMap = synopsisJson as unknown as Record<string, string>
const meta = metaJson as unknown as {
  count: number
  generatedAt: string
  source: string
  genres: { id: number; name: string; count: number }[]
  studios: { id: number; name: string; count: number }[]
  years: { year: number; count: number }[]
  types: { type: string; count: number }[]
}

export const TOTAL = rows.length
export const GENERATED_AT = meta.generatedAt

export const IMG_BASE = 'https://cdn.myanimelist.net/images/anime/'
export const imgUrl = (p: string, large = false) => `${IMG_BASE}${p}${large ? 'l' : ''}.webp`

const genreName = new Map(meta.genres.map((g) => [g.id, g.name]))
const studioName = new Map(meta.studios.map((s) => [s.id, s.name]))
export const GENRES = meta.genres
export const STUDIOS = meta.studios
export const YEARS = meta.years
export const TYPES = meta.types

const byId = new Map<number, Row>()
const searchIndex: { id: number; text: string }[] = []

/** خريطة العناوين العربية: مُعرّف الأنمي ← العنوان العربي */
const arTitleById = new Map<number, string>()

for (const r of rows) {
  byId.set(r[0], r)
  const ar =
    AR_TITLES[normalize(r[2])] ||
    AR_TITLES[normalize(r[1])] ||
    AR_TITLES[normalize(r[3])] ||
    ''
  if (ar) arTitleById.set(r[0], ar)
  searchIndex.push({ id: r[0], text: normalize(`${r[1]} ${r[2]} ${r[3]} ${ar}`) })
}

export function arTitleOf(id: number): string {
  return arTitleById.get(id) || ''
}

export function toAnime(r: Row): Anime {
  const [id, title, titleEn, titleJa, image, score, rank, popularity, members, scoredBy, episodes,
    type, status, rating, durationSec, season, year, genreIds, studioIds, start, end, nsfw] = r
  return {
    id,
    title,
    titleEn,
    titleJa,
    titleAr: arTitleById.get(id) || '',
    img: imgUrl(image),
    imgLarge: imgUrl(image, true),
    score,
    rank,
    popularity,
    members,
    scoredBy,
    episodes,
    type,
    status,
    rating,
    duration: durationSec ? `${Math.round(durationSec / 60)} دقيقة لكل حلقة` : '',
    season,
    year,
    genres: genreIds.map((g) => genreName.get(g)).filter((x): x is string => !!x),
    genreIds,
    studios: studioIds.map((s) => studioName.get(s)).filter((x): x is string => !!x),
    start,
    end,
    synopsis: synopsisMap[String(id)] || '',
    background: '',
    trailer: null,
    source: null,
    broadcast: '',
    nsfw: !!nsfw,
    url: `https://myanimelist.net/anime/${id}`,
    streaming: [],
    characters: [],
    relations: [],
    from: 'seed',
  }
}

export function getSeedById(id: number): Anime | null {
  const r = byId.get(id)
  return r ? toAnime(r) : null
}

export function getSeedByIds(ids: number[]): Anime[] {
  return ids.map((id) => byId.get(id)).filter((r): r is Row => !!r).map(toAnime)
}

export interface BrowseQuery {
  q?: string
  type?: string
  status?: string
  genre?: string
  year?: string
  season?: string
  studio?: string
  rating?: string
  sort?: string
  page?: number
  per?: number
  nsfw?: boolean
}

export interface BrowseResult {
  items: Anime[]
  total: number
  page: number
  pages: number
  per: number
}

const SORTERS: Record<string, (a: Row, b: Row) => number> = {
  popularity: (a, b) => b[8] - a[8],
  score: (a, b) => (b[5] ?? 0) - (a[5] ?? 0) || b[8] - a[8],
  rank: (a, b) => (a[6] ?? 1e9) - (b[6] ?? 1e9),
  newest: (a, b) => (b[19] || '').localeCompare(a[19] || '') || b[16]! - a[16]!,
  oldest: (a, b) => (a[19] || '9999').localeCompare(b[19] || '9999'),
  title: (a, b) => (a[2] || a[1]).localeCompare(b[2] || b[1]),
  episodes: (a, b) => b[10] - a[10],
}

export function browseSeed(q: BrowseQuery): BrowseResult {
  const per = Math.min(Math.max(Number(q.per) || 24, 1), 48)
  const page = Math.max(Number(q.page) || 1, 1)
  const query = normalize(q.q || '')
  const terms = query ? query.split(' ').filter((t) => t.length > 1) : []

  let matched: Row[]
  if (terms.length) {
    const scored: { r: Row; s: number }[] = []
    for (const idx of searchIndex) {
      const text = idx.text
      let score = 0
      for (const t of terms) {
        const at = text.indexOf(t)
        if (at === -1) { score = 0; break }
        score += at === 0 ? 12 : text.startsWith(` ${t}`) ? 8 : 3
      }
      if (score > 0) scored.push({ r: byId.get(idx.id)!, s: score })
    }
    scored.sort((a, b) => b.s - a.s || b.r[8] - a.r[8])
    matched = scored.map((x) => x.r)
  } else {
    matched = rows
  }

  const genreId = q.genre ? genreIdByName(q.genre) : null
  const studioId = q.studio ? studioIdByName(q.studio) : null
  const year = q.year ? Number(q.year) : null

  const filtered = matched.filter((r) => {
    if (q.type && r[11] !== q.type) return false
    if (q.status && r[12] !== q.status) return false
    if (q.rating && r[13] !== q.rating) return false
    if (genreId && !r[17].includes(genreId)) return false
    if (studioId && !r[18].includes(studioId)) return false
    if (year && r[16] !== year) return false
    if (q.season) {
      const [s, y] = q.season.split('-')
      if (r[15] !== s || Number(r[16]) !== Number(y)) return false
    }
    if (!q.nsfw && r[21]) return false
    return true
  })

  const sort = SORTERS[q.sort || 'popularity'] ? q.sort! : 'popularity'
  filtered.sort(SORTERS[sort])

  const total = filtered.length
  const pages = Math.max(Math.ceil(total / per), 1)
  const safePage = Math.min(page, pages)
  const slice = filtered.slice((safePage - 1) * per, safePage * per)
  return { items: slice.map(toAnime), total, page: safePage, pages, per }
}

export function genreIdByName(name: string): number | null {
  const n = name.toLowerCase()
  const g = meta.genres.find((x) => x.name.toLowerCase() === n)
  return g ? g.id : null
}

export function studioIdByName(name: string): number | null {
  const n = name.toLowerCase()
  const s = meta.studios.find((x) => x.name.toLowerCase() === n)
  return s ? s.id : null
}

/** أقسام الصفحة الرئيسية */
export function homeSections() {
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth() + 1
  const season = month <= 3 ? 'winter' : month <= 6 ? 'spring' : month <= 9 ? 'summer' : 'fall'

  const airing = rows.filter((r) => r[12] === 'currently_airing' && !r[21]).sort((a, b) => b[8] - a[8]).slice(0, 20)
  const seasonal = rows
    .filter((r) => r[15] === season && r[16] === year && !r[21])
    .sort((a, b) => b[8] - a[8])
    .slice(0, 20)
  const top = [...rows].filter((r) => !r[21] && (r[5] ?? 0) > 0).sort((a, b) => (b[5] ?? 0) - (a[5] ?? 0) || b[8] - a[8]).slice(0, 20)
  const movies = rows.filter((r) => r[11] === 'movie' && !r[21]).sort((a, b) => b[8] - a[8]).slice(0, 20)
  const upcoming = rows.filter((r) => r[12] === 'not_yet_aired' && !r[21]).sort((a, b) => b[8] - a[8]).slice(0, 20)
  const popular = [...rows].filter((r) => !r[21]).sort((a, b) => b[8] - a[8]).slice(0, 20)

  return {
    season,
    year,
    airing: airing.map(toAnime),
    seasonal: seasonal.map(toAnime),
    top: top.map(toAnime),
    movies: movies.map(toAnime),
    upcoming: upcoming.map(toAnime),
    popular: popular.map(toAnime),
  }
}

/** ترشيحات لأنمي مشابه (نفس التصنيفات وأعلى تقييماً) */
export function similar(id: number, limit = 12): Anime[] {
  const r = byId.get(id)
  if (!r) return []
  const genres = new Set(r[17])
  return rows
    .filter((x) => x[0] !== id && !x[21] && x[17].some((g) => genres.has(g)))
    .map((x) => ({ x, shared: x[17].filter((g) => genres.has(g)).length, score: x[5] ?? 0 }))
    .sort((a, b) => b.shared - a.shared || b.score - a.score)
    .slice(0, limit)
    .map((y) => toAnime(y.x))
}

/** مُعرّفات الأنمي الأكثر شعبية لاستخدامها في خريطة الموقع */
export function rowsForSitemap(limit = 2000): number[] {
  return [...rows].sort((a, b) => b[8] - a[8]).slice(0, limit).map((r) => r[0])
}

export function randomAnime(): Anime | null {
  const r = rows[Math.floor(Math.random() * rows.length)]
  return r ? toAnime(r) : null
}
