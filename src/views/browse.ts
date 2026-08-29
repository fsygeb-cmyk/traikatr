import { layout, grid, esc, displayTitle, sourceBadge, typeAr, emptyState } from './layout'
import { browseSeed, GENRES, YEARS, type BrowseQuery, type BrowseResult } from '../data'
import { liveSearch } from '../jikan'
import { arGenre, SEASON_AR, fmtNum } from '../i18n'
import type { Anime } from '../types'

const ARabic = /[\u0600-\u06FF]/

export function seasonOptions(): { value: string; label: string }[] {
  const now = new Date()
  const out: { value: string; label: string }[] = []
  const y0 = now.getUTCFullYear() + 1
  for (let y = y0; y >= y0 - 6; y--) {
    for (const s of ['fall', 'summer', 'spring', 'winter']) {
      out.push({ value: `${s}-${y}`, label: `${SEASON_AR[s]} ${y}` })
    }
  }
  return out
}

function buildQuery(params: URLSearchParams, base: string, page?: number): string {
  const p = new URLSearchParams()
  for (const [k, v] of params.entries()) if (v) p.set(k, v)
  if (page) p.set('page', String(page))
  const qs = p.toString()
  return qs ? `${base}?${qs}` : base
}

function pager(res: BrowseResult, params: URLSearchParams, base: string): string {
  if (res.pages <= 1) return ''
  const { page, pages } = res
  const nums: (number | '…')[] = []
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 2) nums.push(i)
    else if (nums[nums.length - 1] !== '…') nums.push('…')
  }
  return `<div class="pager">
    ${page > 1 ? `<a href="${esc(buildQuery(params, base, page - 1))}">السابق</a>` : ''}
    ${nums.map((n) => (n === '…' ? '<span>…</span>' : n === page ? `<span class="cur">${n}</span>` : `<a href="${esc(buildQuery(params, base, n))}">${n}</a>`)).join('')}
    ${page < pages ? `<a href="${esc(buildQuery(params, base, page + 1))}">التالي</a>` : ''}
  </div>`
}

export async function browsePage(params: URLSearchParams): Promise<string> {
  const q: BrowseQuery = {
    q: (params.get('q') || '').trim(),
    type: params.get('type') || '',
    status: params.get('status') || '',
    genre: params.get('genre') || '',
    year: params.get('year') || '',
    season: params.get('season') || '',
    studio: params.get('studio') || '',
    rating: params.get('rating') || '',
    sort: params.get('sort') || 'popularity',
    page: Number(params.get('page') || 1) || 1,
  }
  const nsfw = params.get('nsfw') === '1'
  q.nsfw = nsfw

  let res = browseSeed(q)
  let from: 'live' | 'seed' = 'seed'

  // نتائج مباشرة من الخادم للبحث غير العربي (الصفحة الأولى فقط)
  if (q.q && !ARabic.test(q.q) && res.page === 1) {
    const live = await liveSearch({
      q: q.q,
      type: q.type,
      status: q.status,
      orderBy: q.sort === 'score' ? 'score' : q.sort === 'newest' ? 'start_date' : undefined,
      sort: q.sort === 'oldest' ? 'asc' : 'desc',
    })
    if (live && live.items.length) {
      const seen = new Set(res.items.map((a) => a.id))
      const merged = [...live.items, ...res.items.filter((a) => !seen.has(a.id))]
      res = { ...res, items: merged.slice(0, res.per), total: res.total + live.items.length }
      from = 'live'
    }
  }

  const heading = q.q
    ? `نتائج البحث عن «${q.q}»`
    : q.genre
    ? `أنمي ${arGenre(q.genre)}`
    : q.status === 'currently_airing'
    ? 'أنمي يُعرض الآن'
    : q.status === 'not_yet_aired'
    ? 'أنمي لم يُعرض بعد'
    : q.type === 'movie'
    ? 'أفلام الأنمي'
    : q.season
    ? `أنمي ${SEASON_AR[q.season.split('-')[0]] || ''} ${q.season.split('-')[1]}`
    : q.sort === 'score'
    ? 'الأعلى تقييماً'
    : 'تصفّح كل الأنمي'

  const activeFilters = [
    q.type && { k: 'type', label: typeAr(q.type) },
    q.status && { k: 'status', label: { finished_airing: 'مكتمل', currently_airing: 'يعرض الآن', not_yet_aired: 'قريباً' }[q.status]! },
    q.genre && { k: 'genre', label: arGenre(q.genre) },
    q.year && { k: 'year', label: q.year },
    q.season && { k: 'season', label: `${SEASON_AR[q.season.split('-')[0]]} ${q.season.split('-')[1]}` },
    q.studio && { k: 'studio', label: q.studio },
  ].filter(Boolean) as { k: string; label: string }[]

  const select = (name: string, label: string, options: { value: string; label: string }[], value: string) => `
    <div class="field">
      <label for="f-${name}">${esc(label)}</label>
      <select id="f-${name}" name="${name}">
        <option value="">الكل</option>
        ${options.map((o) => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select>
    </div>`

  const body = `
    <div style="margin-top:26px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <h1 style="margin:0;font-size:1.6rem">${esc(heading)}</h1>
      <span class="muted small">${fmtNum(res.total)} نتيجة</span>
      ${sourceBadge(from)}
    </div>

    <div class="filters">
      <form id="filters" action="/browse" method="get">
        <input type="hidden" name="q" value="${esc(q.q)}">
        ${select('type', 'النوع', [
          { value: 'tv', label: 'مسلسل' },
          { value: 'movie', label: 'فيلم' },
          { value: 'ova', label: 'أوفا' },
          { value: 'ona', label: 'أونا' },
          { value: 'special', label: 'خاصة' },
          { value: 'music', label: 'موسيقى' },
        ], q.type || '')}
        ${select('status', 'الحالة', [
          { value: 'finished_airing', label: 'مكتمل' },
          { value: 'currently_airing', label: 'يُعرض الآن' },
          { value: 'not_yet_aired', label: 'لم يُعرض بعد' },
        ], q.status || '')}
        ${select('genre', 'التصنيف', GENRES.map((g) => ({ value: g.name, label: `${arGenre(g.name)} (${g.count})` })), q.genre || '')}
        ${select('year', 'السنة', YEARS.map((y) => ({ value: String(y.year), label: `${y.year} (${y.count})` })).slice(0, 30), q.year || '')}
        ${select('season', 'الموسم', seasonOptions(), q.season || '')}
        ${select('sort', 'الترتيب', [
          { value: 'popularity', label: 'الأكثر شعبية' },
          { value: 'score', label: 'الأعلى تقييماً' },
          { value: 'newest', label: 'الأحدث' },
          { value: 'oldest', label: 'الأقدم' },
          { value: 'title', label: 'أبجدياً' },
          { value: 'episodes', label: 'عدد الحلقات' },
        ], q.sort || 'popularity')}
        <button class="btn primary" type="submit">تصفية</button>
        <a class="btn ghost" href="/browse">إعادة تعيين</a>
      </form>
      ${activeFilters.length ? `<div class="chips" style="margin-top:12px">${activeFilters.map((f) => {
        const p = new URLSearchParams(params)
        p.delete(f.k)
        return `<a class="chip" href="/browse${p.toString() ? '?' + p.toString() : ''}">${esc(f.label)} ✕</a>`
      }).join('')}</div>` : ''}
    </div>

    ${res.items.length ? grid(res.items) : emptyState('لا توجد نتائج', 'جرّب كلمات بحث أخرى أو أزل بعض عوامل التصفية.')}
    ${pager(res, params, '/browse')}
  `

  return layout({
    title: `${heading} — ترايكاتر أنمي`,
    description: `${heading}: ${fmtNum(res.total)} أنمي مع التقييمات والملخصات.`,
    body,
    active: q.sort === 'score' ? 'top' : '',
    canonical: `https://TRAikatr.example${buildQuery(params, '/browse')}`,
  })
}

export function suggestJson(items: Anime[]) {
  return {
    items: items.map((a) => ({
      id: a.id,
      title: a.title,
      titleAr: a.titleAr,
      titleEn: a.titleEn,
      img: a.img,
      year: a.year,
      type: typeAr(a.type),
      score: a.score,
    })),
  }
}

export function listJson(items: Anime[]) {
  return {
    items: items.map((a) => ({
      id: a.id,
      title: a.title,
      titleAr: a.titleAr,
      titleEn: a.titleEn,
      img: a.img,
      year: a.year,
      type: typeAr(a.type),
      score: a.score,
      episodes: a.episodes,
      status: a.status,
    })),
  }
}

export function titleOf(a: Anime) {
  return displayTitle(a)
}
