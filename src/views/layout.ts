import { CSS } from '../assets/styles'
import { CLIENT_JS } from '../assets/client'
import type { Anime } from '../types'
import { TYPE_AR, STATUS_AR, fmtNum } from '../i18n'

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
}

export function typeAr(t: string): string {
  return TYPE_AR[t] || t
}
export function statusAr(s: string): string {
  return STATUS_AR[s] || s
}

export function displayTitle(a: Anime): string {
  return a.titleAr || a.titleEn || a.title || a.titleJa
}

export function card(a: Anime): string {
  const title = displayTitle(a)
  const sub = [typeAr(a.type), a.year || '', a.episodes ? `${a.episodes} حلقة` : ''].filter(Boolean).join(' · ')
  return `
  <div class="card${a.nsfw ? ' nsfw' : ''}"${a.nsfw ? ' data-nsfw="1"' : ''}>
    <a href="/anime/${a.id}" title="${esc(title)}">
      <div class="poster">
        <img loading="lazy" src="${esc(a.img)}" alt="${esc(title)}" width="168" height="252" referrerpolicy="no-referrer" onerror="imgFallback(this,'${esc(title)}')">
        ${a.score ? `<div class="score">★ ${a.score.toFixed(2)}</div>` : ''}
        <div class="kind">${esc(typeAr(a.type))}</div>
        ${a.status === 'currently_airing' ? '<div class="badge-live">يعرض الآن</div>' : ''}
        <div class="ov"><button class="btn sm" data-quick="fav" data-id="${a.id}" aria-pressed="false">♡</button></div>
      </div>
      <div class="title">${esc(title)}</div>
      <div class="sub">${esc(sub)}</div>
    </a>
  </div>`
}

export function scroller(items: Anime[]): string {
  if (!items.length) return '<p class="muted">لا يوجد محتوى حالياً.</p>'
  return `<div class="scroller">${items.map(card).join('')}</div>`
}

export function grid(items: Anime[]): string {
  if (!items.length) return ''
  return `<div class="grid">${items.map(card).join('')}</div>`
}

export function section(title: string, items: Anime[], more?: string): string {
  return `
  <section class="section">
    <div class="section-head">
      <h2>${esc(title)}</h2>
      ${more ? `<a class="more" href="${esc(more)}">عرض الكل ←</a>` : ''}
    </div>
    ${scroller(items)}
  </section>`
}

export function sourceBadge(from: 'live' | 'seed'): string {
  return from === 'live'
    ? '<span class="src-badge"><i class="dot"></i> بيانات مباشرة من الخادم (Jikan)</span>'
    : '<span class="src-badge"><i class="dot off"></i> النسخة المخزّنة (لا اتصال بالخادم)</span>'
}

export interface LayoutOpts {
  title: string
  description?: string
  image?: string
  body: string
  active?: string
  canonical?: string
}

export function layout(o: LayoutOpts): string {
  const nav: [string, string, string][] = [
    ['/', 'الرئيسية', 'home'],
    ['/seasonal', 'موسم الأنمي', 'seasonal'],
    ['/browse?sort=score', 'الأعلى تقييماً', 'top'],
    ['/genres', 'التصنيفات', 'genres'],
    ['/watchlist', 'قائمتي', 'watchlist'],
    ['/account', 'حسابي', 'account'],
  ]
  const desc = o.description || 'ترايكاتر أنمي — دليل الأنمي العربي: تصفّف آلاف الأنمي، تابع موسم الأنمي الحالي، شاهد المعلومات والتقييمات والملخصات.'
  return `<!doctype html>
<html lang="ar" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#08080f">
${o.canonical ? `<link rel="canonical" href="${esc(o.canonical)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(desc)}">
${o.image ? `<meta property="og:image" content="${esc(o.image)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%238b5cf6'/><text y='72' x='50' text-anchor='middle' font-size='64' fill='white' font-family='sans-serif'>ت</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
<script>
/* بديل للصور التي لا تُحمّل (بعض الشبكات تحجب cdn.myanimelist.net) */
function imgFallback(img,title){
  if(!img||img.dataset.fb)return; img.dataset.fb='1';
  var t=String(title||'').replace(/[&<>]/g,'').slice(0,28);
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450">'
   +'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
   +'<stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>'
   +'<rect width="300" height="450" fill="#14141f"/><rect width="300" height="450" fill="url(#g)" opacity="0.28"/>'
   +'<text x="150" y="215" text-anchor="middle" fill="#eceaf5" font-size="26" font-weight="bold" font-family="sans-serif">'+t+'</text>'
   +'<text x="150" y="255" text-anchor="middle" fill="#9c9cb5" font-size="18" font-family="sans-serif">🍥 traikatr</text></svg>';
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
</script>
</head>
<body>
<header class="header">
  <div class="container header-inner">
    <a class="logo" href="/"><span class="logo-mark">ت</span><span>ترايكاتر أنمي</span></a>
    <nav class="nav">
      ${nav.map(([href, label, key]) => `<a href="${href}" class="${o.active === key ? 'active' : ''}">${label}</a>`).join('')}
    </nav>
    <form class="search" action="/browse" method="get" role="search" autocomplete="off">
      <input id="q" name="q" type="search" placeholder="ابحث عن أنمي… (مثال: هجوم العمالقة)" aria-label="بحث">
      <span class="icon">🔍</span>
      <div class="suggest" id="suggest"></div>
    </form>
    <div class="spacer"></div>
    <button class="icon-btn" data-theme-toggle title="تبديل الوضع الليلي">☾</button>
    <a class="icon-btn" href="/watchlist" title="قائمتي">❤<span class="badge-count" data-count style="display:none">0</span></a>
    <a class="icon-btn" href="/random" title="أنمي عشوائي">🎲</a>
  </div>
</header>
<main class="container">
${o.body}
</main>
<footer class="footer">
  <div class="container cols">
    <div>
      <h4 class="logo" style="font-size:1.1rem"><span class="logo-mark" style="width:30px;height:30px;font-size:.9rem">ت</span><span>ترايكاتر أنمي</span></h4>
      <p>دليل أنمي عربي مفتوح: تصفّح، بحث، تقييمات، ومعلومات مفصّلة عن آلاف الأنمي.</p>
    </div>
    <div>
      <h4>تصفّح</h4>
      <ul>
        <li><a href="/">الرئيسية</a></li>
        <li><a href="/seasonal">موسم الأنمي</a></li>
        <li><a href="/browse?sort=score">الأعلى تقييماً</a></li>
        <li><a href="/browse?status=currently_airing">يعرض الآن</a></li>
        <li><a href="/genres">كل التصنيفات</a></li>
      </ul>
    </div>
    <div>
      <h4>عن الموقع</h4>
      <p>مبني على <b>Cloudflare Workers</b> وبيانات <b>MyAnimeList</b> عبر واجهة <b>Jikan</b>.</p>
      <p>الموقع لا يستضيف أي حلقات أو روابط تحميل مقرصنة، ويعرض فقط روابط المنصّات الرسمية عند توفّرها.</p>
      <p><a href="/about">اعرف المزيد</a></p>
    </div>
  </div>
  <div class="container" style="margin-top:22px;border-top:1px solid var(--line);padding-top:16px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between">
    <span class="small muted">© ${new Date().getFullYear()} ترايكاتر أنمي · بيانات الأنمي من MyAnimeList</span>
    <span><button class="btn sm ghost" data-nsfw-toggle aria-pressed="false">إظهار +18</button></span>
  </div>
</footer>
<div class="toast" id="toast"></div>
<script src="/app.js" defer></script>
</body>
</html>`
}

export function emptyState(title: string, text: string): string {
  return `<div class="empty-state"><div class="big">🍥</div><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`
}

export function fmtMembers(n: number): string {
  if (!n) return '—'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + ' مليون'
  if (n >= 1000) return (n / 1000).toFixed(0) + ' ألف'
  return fmtNum(n)
}
