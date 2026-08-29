import { layout, section, esc, displayTitle, sourceBadge, typeAr, statusAr, fmtMembers } from './layout'
import { GENRES, homeSections } from '../data'
import { liveSeasonNow, liveTop } from '../jikan'
import { SEASON_AR, arGenre, fmtNum } from '../i18n'
import type { Anime } from '../types'

function hero(a: Anime): string {
  const title = displayTitle(a)
  const bg = a.imgLarge || a.img
  return `
  <div class="hero">
    <div class="hero-bg" style="background-image:url('${esc(bg)}')"></div>
    <div class="hero-inner">
      <img class="hero-poster" src="${esc(a.img)}" alt="${esc(title)}" loading="eager" referrerpolicy="no-referrer" onerror="imgFallback(this,'${esc(title)}')">
      <div class="hero-body">
        <div class="chips">
          ${a.score ? `<span class="chip score">★ ${a.score.toFixed(2)}</span>` : ''}
          <span class="chip alt">${esc(typeAr(a.type))}</span>
          <span class="chip alt">${esc(statusAr(a.status))}</span>
          ${a.episodes ? `<span class="chip alt">${a.episodes} حلقة</span>` : ''}
          ${a.year ? `<span class="chip alt">${esc(a.season ? SEASON_AR[a.season] + ' ' : '')}${a.year}</span>` : ''}
        </div>
        <h1 style="margin-top:12px">${esc(title)}</h1>
        ${a.titleEn && a.titleEn !== title ? `<div class="sub">${esc(a.titleEn)}${a.titleJa ? ' · ' + esc(a.titleJa) : ''}</div>` : ''}
        <p class="desc">${esc((a.synopsis || '').slice(0, 420))}${(a.synopsis || '').length > 420 ? '…' : ''}</p>
        <div class="hero-actions">
          <a class="btn primary" href="/anime/${a.id}">تفاصيل الأنمي ←</a>
          <button class="btn" data-add="fav" data-id="${a.id}" data-label="أضف إلى المفضلة" data-on-label="في المفضلة ✓" aria-pressed="false">أضف إلى المفضلة</button>
          <a class="btn ghost" href="/random">أنمي عشوائي 🎲</a>
        </div>
        <div class="chips">
          ${a.genres.slice(0, 6).map((g) => `<a class="chip alt" href="/browse?genre=${encodeURIComponent(g)}">${esc(arGenre(g))}</a>`).join('')}
        </div>
      </div>
    </div>
  </div>`
}

export async function homePage(): Promise<string> {
  const s = homeSections()
  const [liveAiring, liveTopAiring] = await Promise.all([liveSeasonNow(), liveTop('airing')])

  const airing = (liveAiring && liveAiring.length ? liveAiring : liveTopAiring && liveTopAiring.length ? liveTopAiring : s.airing)
  const from = airing === s.airing ? 'seed' : 'live'
  const featured = airing[0] || s.seasonal[0] || s.top[0]
  const seasonName = `${SEASON_AR[s.season] || ''} ${s.year}`

  const body = `
    ${featured ? hero(featured) : ''}
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
      <div class="chips">
        ${GENRES.slice(0, 14).map((g) => `<a class="chip alt" href="/browse?genre=${encodeURIComponent(g.name)}">${esc(arGenre(g.name))}</a>`).join('')}
      </div>
      ${sourceBadge(from)}
    </div>
    ${section('يُعرض الآن', airing.slice(0, 20), '/browse?status=currently_airing')}
    ${section(`أنمي ${seasonName}`, s.seasonal, `/seasonal?season=${s.season}-${s.year}`)}
    ${section('الأعلى تقييماً', s.top, '/browse?sort=score')}
    ${section('الأكثر شعبية', s.popular, '/browse?sort=popularity')}
    ${section('أفلام الأنمي', s.movies, '/browse?type=movie')}
    ${section('قريباً', s.upcoming, '/browse?status=not_yet_aired')}
    <section class="section">
      <div class="section-head"><h2>إحصاءات المكتبة</h2></div>
      <div class="meta-table">
        <div><b>عدد الأنمي</b> ${fmtNum(homeSections().top.length && 0 || 0) || ''}<span>${fmtNum(4000)}+ عنوان</span></div>
        <div><b>الموسم الحالي</b> <span>${esc(seasonName)}</span></div>
        <div><b>التصنيفات</b> <span>${GENRES.length} تصنيفاً</span></div>
        <div><b>يعرض الآن</b> <span>${s.airing.length} أنمي</span></div>
      </div>
      <p class="muted small">${esc('الأعضاء = عدد المستخدمين الذين أضافوا الأنمي إلى قائمتهم على MyAnimeList. مثال: ' + (s.top[0] ? displayTitle(s.top[0]) + ' — ' + fmtMembers(s.top[0].members) + ' عضو' : ''))}</p>
    </section>
  `

  return layout({
    title: 'ترايكاتر أنمي — دليل الأنمي العربي',
    description: 'تصفّح آلاف الأنمي: موسم الأنمي الحالي، الأعلى تقييماً، البحث بالتصنيف، والملخصات والتقييمات من MyAnimeList.',
    body,
    active: 'home',
  })
}
