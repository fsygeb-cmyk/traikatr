import type { Anime, Character, Relation, StreamingLink } from './types'
import { arTitleOf, imgUrl, getSeedById } from './data'

/**
 * عميل Jikan (واجهة MyAnimeList غير الرسمية الرسمية).
 * كل الطلبات تتم من الخادم (Cloudflare Worker) مع تخزين مؤقت عبر Cache API،
 * وعند تعذّر الاتصال يُستخدم الكتالوج المخزّن داخل المشروع تلقائياً.
 */
const BASE = 'https://api.jikan.moe/v4'
const UA = 'traikatr-anime/1.0 (+https://github.com/fsygeb-cmyk/traikatr)'

const TTL = {
  detail: 60 * 60 * 6,      // 6 ساعات
  list: 60 * 30,            // 30 دقيقة
  search: 60 * 10,          // 10 دقائق
}

/** حد بسيط: Jikan يسمح بـ 60 طلب/دقيقة — نحافظ على هامش أمان لكل نسخة عاملة */
let windowStart = Date.now()
let requests = 0
/** عند فشل الاتصال نتوقف عن المحاولة لفترة قصيرة بدل إبطاء كل طلب */
let offlineUntil = 0

function allowRequest(): boolean {
  const now = Date.now()
  if (Date.now() < offlineUntil) return false
  if (now - windowStart > 60_000) { windowStart = now; requests = 0 }
  if (requests >= 50) return false
  requests++
  return true
}

async function jikan<T = any>(path: string, ttl: number): Promise<T | null> {
  if (!allowRequest()) return null
  const url = BASE + path
  try {
    const cache = caches.default
    const key = new Request(url, { method: 'GET' })
    const hit = await cache.match(key)
    if (hit) return (await hit.json()) as T

    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      cf: { cacheTtl: ttl, cacheEverything: true },
    })
    if (!res.ok) return null
    const text = await res.text()
    try {
      await cache.put(
        key,
        new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` } })
      )
    } catch { /* التخزين المؤقت اختياري */ }
    return JSON.parse(text) as T
  } catch {
    offlineUntil = Date.now() + 60_000 // لا اتصال بالإنترنت من هذا الخادم حالياً
    return null
  }
}

/* --------------------------- محوّل البيانات --------------------------- */

const STATUS_MAP: Record<string, string> = {
  'Finished Airing': 'finished_airing',
  'Currently Airing': 'currently_airing',
  'Not yet aired': 'not_yet_aired',
}

function mapRating(r?: string | null): string {
  if (!r) return ''
  if (r.startsWith('Rx')) return 'rx'
  if (r.startsWith('R+')) return 'r+'
  if (r.startsWith('R -')) return 'r'
  if (r.startsWith('PG-13')) return 'pg_13'
  if (r.startsWith('PG')) return 'pg'
  if (r.startsWith('G -')) return 'g'
  return r.toLowerCase()
}

function mapType(t?: string | null): string {
  if (!t) return 'unknown'
  const s = t.toLowerCase().replace(/[\s-]+/g, '_')
  if (s === 'tv_special') return 'tv_special'
  if (s === 'music') return 'music'
  return s
}

export function fromJikan(d: any): Anime | null {
  if (!d || !d.mal_id) return null
  const imgLarge: string = d.images?.webp?.large_image_url || d.images?.jpg?.large_image_url || ''
  const img: string = d.images?.webp?.image_url || d.images?.jpg?.image_url || imgLarge
  const genres: string[] = [...(d.genres || []), ...(d.explicit_genres || []), ...(d.themes || []), ...(d.demographics || [])]
    .map((g: any) => g?.name)
    .filter(Boolean)
  const rating = mapRating(d.rating)
  const seed = getSeedById(d.mal_id)

  const streaming: StreamingLink[] = (d.streaming || []).map((s: any) => ({ name: s.name, url: s.url })).filter((s: StreamingLink) => s.url)
  const relations: Relation[] = (d.relations || [])
    .flatMap((rel: any) =>
      (rel.entry || [])
        .filter((e: any) => e.type === 'anime')
        .slice(0, 4)
        .map((e: any) => ({
          id: e.mal_id,
          title: e.name,
          img: e.images?.jpg?.image_url || '',
          relation: rel.relation,
        }))
    )
    .slice(0, 12)

  const characters: Character[] = (d.characters || []).slice(0, 10).map((c: any) => ({
    name: c.character?.name || '',
    img: c.character?.images?.webp?.image_url || c.character?.images?.jpg?.image_url || '',
    role: c.role || '',
    va: c.voice_actors?.[0]?.person?.name || null,
    vaImg: c.voice_actors?.[0]?.person?.images?.jpg?.image_url || null,
  }))

  const airing = STATUS_MAP[d.status] || 'finished_airing'
  const durSec = d.duration ? /(\d+)/.exec(String(d.duration))?.[1] : null

  return {
    id: d.mal_id,
    title: d.title || '',
    titleEn: d.title_english || '',
    titleJa: d.title_japanese || '',
    titleAr: arTitleOf(d.mal_id) || '',
    img: img || (seed?.img ?? ''),
    imgLarge: imgLarge || (seed?.imgLarge ?? ''),
    score: d.score ?? null,
    rank: d.rank ?? null,
    popularity: d.popularity ?? null,
    members: d.members ?? seed?.members ?? 0,
    scoredBy: d.scored_by ?? 0,
    episodes: d.episodes ?? seed?.episodes ?? 0,
    type: mapType(d.type),
    status: airing,
    rating,
    duration: d.duration || (seed?.duration ?? ''),
    season: d.season ?? seed?.season ?? null,
    year: d.year ?? seed?.year ?? null,
    genres: genres.length ? genres : seed?.genres ?? [],
    genreIds: seed?.genreIds ?? [],
    studios: (d.studios || []).map((s: any) => s.name),
    start: d.aired?.from ? String(d.aired.from).slice(0, 10) : seed?.start ?? '',
    end: d.aired?.to ? String(d.aired.to).slice(0, 10) : seed?.end ?? '',
    synopsis: d.synopsis || seed?.synopsis || '',
    background: d.background || '',
    trailer: d.trailer?.youtube_id || null,
    source: d.source || null,
    broadcast: d.broadcast?.string || '',
    nsfw: rating === 'rx' || genres.includes('Hentai'),
    url: d.url || `https://myanimelist.net/anime/${d.mal_id}`,
    streaming,
    characters,
    relations,
    from: 'live',
  }
}

/* ------------------------------ الوظائف ------------------------------ */

/** تفاصيل أنمي: يحاول الجلب المباشر ثم يدمجه مع النسخة المخزّنة */
export async function liveAnime(id: number): Promise<Anime | null> {
  const [full, chars] = await Promise.all([
    jikan(`/anime/${id}/full`, TTL.detail),
    jikan(`/anime/${id}/characters`, TTL.detail),
  ])
  if (!full?.data) return null
  if (chars?.data) full.data.characters = chars.data
  const a = fromJikan(full.data)
  if (!a) return null
  const seed = getSeedById(id)
  if (seed) {
    // إثراء البيانات المباشرة بما لدينا محلياً (العناوين العربية والتصنيفات)
    a.titleAr = a.titleAr || seed.titleAr
    if (!a.genres.length) a.genres = seed.genres
    if (!a.studios.length) a.studios = seed.studios
    if (!a.img) { a.img = seed.img; a.imgLarge = seed.imgLarge }
  }
  return a
}

/** نتائج البحث المباشر من الخادم */
export async function liveSearch(opts: {
  q: string
  page?: number
  type?: string
  status?: string
  genre?: string
  minScore?: string
  orderBy?: string
  sort?: string
}): Promise<{ items: Anime[]; total: number; pages: number } | null> {
  const p = new URLSearchParams()
  p.set('q', opts.q)
  p.set('page', String(opts.page || 1))
  p.set('limit', '24')
  p.set('sfw', '')
  if (opts.type) p.set('type', opts.type.toUpperCase())
  if (opts.status) {
    p.set('status', opts.status === 'currently_airing' ? 'airing' : opts.status === 'finished_airing' ? 'complete' : 'upcoming')
  }
  if (opts.minScore) p.set('min_score', opts.minScore)
  if (opts.orderBy) { p.set('order_by', opts.orderBy); p.set('sort', opts.sort || 'desc') }
  const res = await jikan(`/anime?${p.toString()}`, TTL.search)
  if (!res?.data) return null
  const items = (res.data as any[]).map(fromJikan).filter((x): x is Anime => !!x)
  const total = res.pagination?.items?.total ?? items.length
  const pages = res.pagination?.last_visible_page ?? 1
  return { items, total, pages }
}

/** أنمي الموسم الحالي مباشرةً */
export async function liveSeasonNow(): Promise<Anime[] | null> {
  const res = await jikan('/seasons/now?limit=24', TTL.list)
  if (!res?.data) return null
  return (res.data as any[]).map(fromJikan).filter((x): x is Anime => !!x)
}

export async function liveSeason(season: string, year: number): Promise<Anime[] | null> {
  const res = await jikan(`/seasons/${year}/${season}?limit=24`, TTL.detail)
  if (!res?.data) return null
  return (res.data as any[]).map(fromJikan).filter((x): x is Anime => !!x)
}

/** قائمة الحلقات (معلومات فقط — بلا أي تشغيل) */
export async function liveEpisodes(id: number, page = 1): Promise<{
  items: { id: number; title: string; aired: string; filler: boolean; recap: boolean; score: number | null }[]
  hasNext: boolean
} | null> {
  const res = await jikan(`/anime/${id}/episodes?page=${page}`, TTL.detail)
  if (!res?.data) return null
  return {
    items: (res.data as any[]).map((e) => ({
      id: e.mal_id,
      title: e.title || e.title_romanji || e.title_japanese || `الحلقة ${e.mal_id}`,
      aired: e.aired ? String(e.aired).slice(0, 10) : '',
      filler: !!e.filler,
      recap: !!e.recap,
      score: e.score ?? null,
    })),
    hasNext: !!(res.pagination && res.pagination.has_next_page),
  }
}

export async function liveTop(filter: 'airing' | 'upcoming' | 'bypopularity' | 'favorite' = 'airing'): Promise<Anime[] | null> {
  const res = await jikan(`/top/anime?filter=${filter}&limit=20`, TTL.list)
  if (!res?.data) return null
  return (res.data as any[]).map(fromJikan).filter((x): x is Anime => !!x)
}

export { imgUrl }
