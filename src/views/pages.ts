import { layout, grid, esc, emptyState, sourceBadge } from './layout'
import { GENRES, browseSeed, rowsForSitemap, type BrowseQuery } from '../data'
import { seasonOptions } from './browse'
import { arGenre, SEASON_AR, fmtNum } from '../i18n'

export function genresPage(): string {
  const max = Math.max(...GENRES.map((g) => g.count))
  const body = `
    <div style="margin:26px 0 8px">
      <h1 style="margin:0 0 6px;font-size:1.6rem">تصنيفات الأنمي</h1>
      <p class="muted">${GENRES.length} تصنيفاً — اضغط على أي تصنيف لعرض كل أنميه.</p>
    </div>
    <div class="genre-grid">
      ${GENRES.map((g) => `
        <a class="genre-card" href="/browse?genre=${encodeURIComponent(g.name)}">
          <b>${esc(arGenre(g.name))}</b>
          <span>${fmtNum(g.count)} أنمي · ${esc(g.name)}</span>
          <div style="margin-top:10px;height:5px;border-radius:5px;background:var(--surface2);overflow:hidden">
            <div style="height:100%;width:${Math.round((g.count / max) * 100)}%;background:var(--grad)"></div>
          </div>
        </a>`).join('')}
    </div>`
  return layout({
    title: 'تصنيفات الأنمي — ترايكاتر أنمي',
    description: 'تصفّح الأنمي حسب التصنيف: أكشن، كوميديا، دراما، رومانسي، إيسيكاي وأكثر.',
    body,
    active: 'genres',
  })
}

export function seasonalPage(params: URLSearchParams): string {
  const season = params.get('season') || ''
  const page = Number(params.get('page') || 1) || 1
  const q: BrowseQuery = { season, sort: 'popularity', page, per: 24 }
  const res = browseSeed(q)
  const label = season ? `${SEASON_AR[season.split('-')[0]] || ''} ${season.split('-')[1]}` : 'الموسم الحالي'

  const body = `
    <div style="margin:26px 0 8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <h1 style="margin:0;font-size:1.6rem">أنمي ${esc(label)}</h1>
      <span class="muted small">${fmtNum(res.total)} أنمي</span>
      ${sourceBadge('seed')}
    </div>
    <div class="filters">
      <form action="/seasonal" method="get">
        <div class="field">
          <label for="s">الموسم</label>
          <select id="s" name="season" onchange="this.form.submit()">
            ${seasonOptions().map((o) => `<option value="${esc(o.value)}" ${o.value === season ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
          </select>
        </div>
        <button class="btn primary" type="submit">عرض</button>
        <a class="btn ghost" href="/seasonal">الموسم الحالي</a>
      </form>
    </div>
    ${res.items.length ? grid(res.items) : emptyState('لا يوجد أنمي لهذا الموسم', 'جرّب اختيار موسم آخر.')}
  `
  return layout({
    title: `أنمي ${label} — ترايكاتر أنمي`,
    description: `قائمة أنمي ${label} مع التقييمات والملخصات.`,
    body,
    active: 'seasonal',
  })
}

export function watchlistPage(): string {
  const sec = (key: string, title: string, emoji: string, text: string) => `
    <section class="list-section" data-list-section="${key}">
      <div class="section-head"><h2>${emoji} ${esc(title)}</h2></div>
      <div class="list-grid"></div>
      <div class="empty-state" style="display:none"><p>${esc(text)}</p></div>
    </section>`

  const body = `
    <div style="margin:26px 0 8px">
      <h1 style="margin:0 0 6px;font-size:1.6rem">قائمتي ❤</h1>
      <p class="muted">قائمتك محفوظة في متصفحك (لا تحتاج حساباً). أضف أي أنمي بالضغط على زر «المفضلة» أو «أشاهده».</p>
    </div>
    ${sec('fav', 'المفضلة', '❤', 'لم تضف أي أنمي إلى المفضلة بعد.')}
    ${sec('watching', 'أشاهده الآن', '▶', 'لا تشاهد أي أنمي حالياً.')}
    ${sec('planned', 'أشاهده لاحقاً', '⏱', 'قائمة «لاحقاً» فارغة.')}
    <div style="margin:30px 0">
      <button class="btn ghost" onclick="if(confirm('سيتم حذف كل القوائم من هذا المتصفح. متابعة؟')){localStorage.removeItem('traikatr:list:v1');location.reload();}">حذف كل القوائم</button>
    </div>`

  return layout({
    title: 'قائمتي — ترايكاتر أنمي',
    description: 'قائمة الأنمي المفضلة والمشاهدة المحفوظة في متصفحك.',
    body,
    active: 'watchlist',
  })
}

export function aboutPage(): string {
  const body = `
    <div style="margin:26px 0 8px;max-width:820px">
      <h1 style="margin:0 0 10px;font-size:1.7rem">عن ترايكاتر أنمي</h1>
      <p class="synopsis">
        موقع أنمي عربي خفيف وسريع، يعمل بالكامل على <b>Cloudflare Workers</b> (حوسبة الحافة).
        يعرض بيانات حقيقية من <b>MyAnimeList</b> عبر واجهة <b>Jikan</b>، مع نسخة مخزّنة داخل المشروع
        تضمن عمل الموقع حتى لو تعذّر الوصول إلى الواجهة الخارجية.
      </p>

      <h2 style="margin-top:26px">كيف يعمل؟</h2>
      <ul class="synopsis" style="padding-inline-start:20px">
        <li>كل طلب بيانات يمرّ عبر <b>الخادم</b> (الـ Worker) وليس من المتصفح مباشرة.</li>
        <li>النتائج تُخزّن مؤقتاً في شبكة Cloudflare (Cache API) لمدة 30 دقيقة إلى 6 ساعات لتسريع الموقع وتخفيف الضغط على المصدر.</li>
        <li>البحث بالعربية يعمل على الأسماء العربية الشائعة (مثل «هجوم العمالقة» و«ون بيس»).</li>
        <li>القوائم (المفضلة / أشاهده / لاحقاً) محفوظة في متصفحك عبر localStorage.</li>
      </ul>

      <h2 style="margin-top:26px">ملاحظة قانونية</h2>
      <p class="synopsis">
        الموقع لا يستضيف ولا يوفّر روابط تحميل أو بثّ لأي حلقات محمية، ويعرض فقط روابط المنصّات الرسمية
        عند توفّرها في البيانات. جميع المعلومات والصور تعود ملكيتها لأصحابها على MyAnimeList.
      </p>

      <h2 style="margin-top:26px">التقنيات</h2>
      <p class="synopsis">Cloudflare Workers · Hono · TypeScript · بيانات MyAnimeList / Jikan.</p>
    </div>`
  return layout({ title: 'عن الموقع — ترايكاتر أنمي', description: 'كيف يعمل موقع ترايكاتر أنمي ومصدر بياناته.', body })
}

export function notFoundPage(): string {
  return layout({
    title: 'الصفحة غير موجودة — ترايكاتر أنمي',
    body: emptyState('404 — الصفحة غير موجودة', 'ربما تم حذف الأنمي أو أن الرابط غير صحيح. جرّب البحث من الشريط العلوي.'),
  })
}

export function sitemap(host: string): string {
  const items = rowsForSitemap(2000)
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://${host}/</loc><priority>1.0</priority></url>
  <url><loc>https://${host}/browse</loc><priority>0.9</priority></url>
  <url><loc>https://${host}/seasonal</loc><priority>0.8</priority></url>
  <url><loc>https://${host}/genres</loc><priority>0.8</priority></url>
${items.map((id) => `  <url><loc>https://${host}/anime/${id}</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>`).join('\n')}
</urlset>`
}

export const ROBOTS = `User-agent: *
Allow: /
Disallow: /api/
`
