import { layout, esc, displayTitle, sourceBadge, typeAr, statusAr, fmtMembers } from './layout'
import { similar, getSeedById } from '../data'
import { liveAnime, liveEpisodes } from '../jikan'
import { arGenre, SEASON_AR, SOURCE_AR, RATING_AR, fmtNum, fmtDate } from '../i18n'
import type { Anime } from '../types'

const RELATION_AR: Record<string, string> = {
  Prequel: 'سابق',
  Sequel: 'لاحق',
  'Alternative version': 'نسخة بديلة',
  'Alternative setting': 'عالم بديل',
  'Side story': 'قصة جانبية',
  'Parent story': 'القصة الأصلية',
  Summary: 'ملخّص',
  'Spin-off': 'منبثق',
  Adaptation: 'مقتبس',
  Character: 'شخصية',
  Other: 'ذات صلة',
  Full: 'كامل',
}

export async function animePage(id: number): Promise<string | null> {
  const live = await liveAnime(id)
  const epsLive = await liveEpisodes(id, 1)
  const a: Anime | null = live || getSeedById(id)
  if (!a) return null
  const from = live ? 'live' : 'seed'

  const title = displayTitle(a)
  const altTitles = [a.titleEn, a.titleJa].filter((t) => t && t !== title)
  const recs = similar(a.id, 12)

  const meta: [string, string][] = [
    ['النوع', typeAr(a.type)],
    ['الحالة', statusAr(a.status)],
    a.episodes ? ['الحلقات', `${a.episodes} حلقة`] : ['الحلقات', 'غير محدد'],
    a.duration ? ['مدة الحلقة', a.duration] : ['مدة الحلقة', '—'],
    ['تاريخ العرض', `${fmtDate(a.start)} — ${a.end ? fmtDate(a.end) : 'مستمر'}`],
    a.season && a.year ? ['الموسم', `${SEASON_AR[a.season] || a.season} ${a.year}`] : ['الموسم', a.year ? String(a.year) : '—'],
    a.studios.length ? ['الاستوديو', a.studios.join('، ')] : ['الاستوديو', '—'],
    a.source ? ['المصدر', SOURCE_AR[a.source.toLowerCase()] || a.source] : ['المصدر', '—'],
    a.rating ? ['التصنيف العمري', RATING_AR[a.rating] || a.rating] : ['التصنيف العمري', '—'],
    a.broadcast ? ['موعد العرض', a.broadcast] : ['موعد العرض', '—'],
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': a.type === 'movie' ? 'Movie' : 'TVSeries',
    name: title,
    alternateName: [a.titleEn, a.titleJa].filter(Boolean),
    image: a.imgLarge,
    description: (a.synopsis || '').slice(0, 300),
    genre: a.genres.map(arGenre),
    datePublished: a.start || undefined,
    numberOfEpisodes: a.episodes || undefined,
    aggregateRating: a.score
      ? { '@type': 'AggregateRating', ratingValue: a.score, bestRating: 10, ratingCount: a.scoredBy || a.members }
      : undefined,
    productionCompany: a.studios.map((s) => ({ '@type': 'Organization', name: s })),
  }

  const body = `
  <div class="detail-bg-wrap"><div class="detail-bg" style="background-image:url('${esc(a.imgLarge || a.img)}')"></div></div>
  <div class="detail">
    <div class="detail-top">
      <img class="detail-poster" src="${esc(a.img)}" alt="${esc(title)}" referrerpolicy="no-referrer" onerror="imgFallback(this,'${esc(title)}')">
      <div class="detail-info">
        <div class="chips">
          ${a.score ? `<span class="chip score">★ ${a.score.toFixed(2)}</span>` : ''}
          ${a.rank ? `<span class="chip alt">#${a.rank} عالمياً</span>` : ''}
          <span class="chip alt">${esc(statusAr(a.status))}</span>
          <span class="chip alt">${esc(typeAr(a.type))}</span>
          ${a.nsfw ? '<span class="chip" style="background:rgba(251,113,133,.18);border-color:#fb7185">+18</span>' : ''}
        </div>
        <h1 style="margin-top:12px">${esc(title)}</h1>
        ${altTitles.length ? `<div class="alt">${altTitles.map(esc).join(' · ')}</div>` : ''}

        <div class="stat-row">
          <div class="stat big"><div class="v">${a.score ? a.score.toFixed(2) : '—'}</div><div class="k">التقييم (${fmtNum(a.scoredBy)} مُقيّم)</div></div>
          <div class="stat"><div class="v">${fmtMembers(a.members)}</div><div class="k">عضو في القائمة</div></div>
          ${a.popularity ? `<div class="stat"><div class="v">#${a.popularity}</div><div class="k">الشعبية</div></div>` : ''}
          ${a.rank ? `<div class="stat"><div class="v">#${a.rank}</div><div class="k">الترتيب</div></div>` : ''}
        </div>

        <div class="row" style="gap:10px;flex-wrap:wrap">
          <button class="btn primary" data-add="fav" data-id="${a.id}" data-label="أضف إلى المفضلة" data-on-label="في المفضلة ✓" aria-pressed="false">أضف إلى المفضلة</button>
          <button class="btn" data-add="watching" data-id="${a.id}" data-label="أشاهده الآن" data-on-label="أشاهده ✓" aria-pressed="false">أشاهده الآن</button>
          <button class="btn" data-add="planned" data-id="${a.id}" data-label="أشاهده لاحقاً" data-on-label="مؤجّل ⏱" aria-pressed="false">أشاهده لاحقاً</button>
          <button class="btn ghost" data-share>مشاركة</button>
          <a class="btn ghost" href="${esc(a.url)}" target="_blank" rel="noopener">MyAnimeList ↗</a>
        </div>

        <div class="chips" style="margin-top:14px">
          ${a.genres.map((g) => `<a class="chip alt" href="/browse?genre=${encodeURIComponent(g)}">${esc(arGenre(g))}</a>`).join('')}
        </div>
      </div>
    </div>

    <section class="section">
      <div class="section-head"><h2>القصة</h2></div>
      ${a.synopsis
        ? `<div class="synopsis clamp" id="syn">${esc(a.synopsis)}</div>
           <button class="btn sm ghost" data-more="#syn" style="margin-top:12px">اقرأ المزيد</button>`
        : '<p class="muted">لا يتوفر ملخص لهذا الأنمي حالياً.</p>'}
      ${a.background ? `<details style="margin-top:16px"><summary class="muted" style="cursor:pointer">معلومات إضافية</summary><div class="synopsis" style="margin-top:10px">${esc(a.background)}</div></details>` : ''}
    </section>

    <section class="section">
      <div class="section-head"><h2>معلومات الأنمي</h2></div>
      <div class="meta-table">
        ${meta.map(([k, v]) => `<div><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}
      </div>
      ${sourceBadge(from)}
    </section>

    ${a.trailer ? `
    <section class="section">
      <div class="section-head"><h2>العرض التشويقي</h2></div>
      <div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${esc(a.trailer)}?rel=0" title="عرض تشويقي" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
    </section>` : ''}

    ${a.streaming.length ? `
    <section class="section">
      <div class="section-head"><h2>أين تشاهده قانونياً؟</h2></div>
      <div class="links">
        ${a.streaming.map((s) => `<a class="btn" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a>`).join('')}
      </div>
      <p class="muted small">هذه روابط المنصّات الرسمية فقط — الموقع لا يستضيف أي حلقات.</p>
    </section>` : ''}

    ${a.characters.length ? `
    <section class="section">
      <div class="section-head"><h2>الشخصيات</h2></div>
      <div class="char-grid">
        ${a.characters.map((c) => `
          <div class="char">
            <img loading="lazy" src="${esc(c.img)}" alt="${esc(c.name)}" referrerpolicy="no-referrer" onerror="imgFallback(this,'${esc(c.name)}')">
            <div class="n">${esc(c.name)}</div>
            <div class="r">${esc(c.role)}${c.va ? ' · ' + esc(c.va) : ''}</div>
          </div>`).join('')}
      </div>
    </section>` : ''}

    ${a.relations.length ? `
    <section class="section">
      <div class="section-head"><h2>أعمال ذات صلة</h2></div>
      <div class="links">
        ${a.relations.map((r) => `<a class="chip alt" href="/anime/${r.id}">${esc(RELATION_AR[r.relation] || r.relation)}: ${esc(r.title)}</a>`).join('')}
      </div>
    </section>` : ''}


    ${epsLive && epsLive.items.length ? `
    <section class="section">
      <div class="section-head">
        <h2>قائمة الحلقات</h2>
        <span class="muted small">للمتابعة والعلم فقط — لا يوجد تشغيل داخل الموقع</span>
      </div>
      <div class="eps" id="eps">
        ${epsLive.items.map((e) => `
          <div class="ep" data-ep-row="${e.id}">
            <div class="n">${e.id}</div>
            <div class="info">
              <div class="t">${esc(e.title)}</div>
              <div class="m muted">${esc([e.aired ? fmtDate(e.aired) : '', e.filler ? 'حلقة حشو' : '', e.recap ? 'ملخّص' : '', e.score ? '★ ' + e.score : ''].filter(Boolean).join(' · '))}</div>
            </div>
            <button class="watch" data-watch="${e.id}" aria-pressed="false">تحديد كمشاهَدة</button>
          </div>`).join('')}
      </div>
      ${epsLive.hasNext ? '<div class="center" style="margin-top:16px"><button class="btn" id="epsMore" data-page="2">الحلقات التالية</button></div>' : ''}
    </section>` : ''}

    ${recs.length ? `
    <section class="section">
      <div class="section-head"><h2>قد يعجبك أيضاً</h2></div>
      <div class="scroller">${recs.map((r) => `
        <div class="card">
          <a href="/anime/${r.id}">
            <div class="poster">
              <img loading="lazy" src="${esc(r.img)}" alt="${esc(displayTitle(r))}" referrerpolicy="no-referrer" onerror="imgFallback(this,'${esc(displayTitle(r))}')">
              ${r.score ? `<div class="score">★ ${r.score.toFixed(2)}</div>` : ''}
            </div>
            <div class="title">${esc(displayTitle(r))}</div>
            <div class="sub">${esc(typeAr(r.type))} · ${esc(r.year || '')}</div>
          </a>
        </div>`).join('')}</div>
    </section>` : ''}
  </div>
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
  `

  return layout({
    title: `${title} — ترايكاتر أنمي`,
    description: (a.synopsis || `${title}: معلومات وتقييم أنمي`).slice(0, 160),
    image: a.imgLarge,
    body,
  })
}
