import { layout, grid, esc, emptyState, sourceBadge, card } from './layout'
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

/* ------------------------------ الحساب ------------------------------ */

export function authPage(mode: 'login' | 'register', err = '', note = ''): string {
  const isReg = mode === 'register'
  const body = `
    <div style="max-width:460px;margin:40px auto">
      <h1 style="margin:0 0 6px;font-size:1.6rem">${isReg ? 'إنشاء حساب' : 'تسجيل الدخول'}</h1>
      <p class="muted">${isReg ? 'احفظ قوائمك وتقدّمك في الحلقات على الخادم واستخدمها من أي جهاز.' : 'ادخل لحسابك لمزامنة قوائمك.'}</p>
      ${err ? `<p class="chip" style="background:rgba(251,113,133,.15);border-color:#fb7185;display:block;padding:10px">${esc(err)}</p>` : ''}
      ${note ? `<p class="chip alt" style="display:block;padding:10px">${esc(note)}</p>` : ''}
      <form method="post" class="filters" style="display:grid;gap:14px">
        ${isReg ? '<div class="field"><label>الاسم</label><input name="name" placeholder="اسم العرض" autocomplete="name"></div>' : ''}
        <div class="field"><label>البريد الإلكتروني</label><input name="email" type="email" required placeholder="you@example.com" autocomplete="email"></div>
        <div class="field"><label>كلمة المرور</label><input name="password" type="password" required minlength="6" placeholder="6 أحرف على الأقل" autocomplete="${isReg ? 'new-password' : 'current-password'}"></div>
        <button class="btn primary" type="submit">${isReg ? 'إنشاء الحساب' : 'دخول'}</button>
      </form>
      <p class="muted small" style="margin-top:16px">
        ${isReg ? 'لديك حساب؟ <a href="/login">سجّل الدخول</a>' : 'ليس لديك حساب؟ <a href="/register">أنشئ حساباً</a>'}
        · <a href="/about">ما هذا الموقع؟</a>
      </p>
      <p class="muted small">بياناتك تُخزّن في مساحة KV على حساب Cloudflare الخاص بك فقط.</p>
    </div>`
  return layout({ title: (isReg ? 'إنشاء حساب' : 'تسجيل الدخول') + ' — ترايكاتر أنمي', body })
}

export function accountPage(user: any, stats: { fav: number; watching: number; planned: number; episodes: number; hours: number }, items: any[]): string {
  const body = `
    <div style="margin:26px 0 8px">
      <h1 style="margin:0 0 6px;font-size:1.6rem">حسابي 👤</h1>
      <p class="muted">${esc(user.name)} · ${esc(user.email)}</p>
    </div>
    <div class="filters" style="display:flex;gap:20px;flex-wrap:wrap">
      ${[['المفضلة', stats.fav], ['أشاهده', stats.watching], ['لاحقاً', stats.planned], ['حلقات متابَعة', stats.episodes], ['ساعات تقديرية', Math.round(stats.hours) + ' س']]
        .map(([k, v]) => `<div class="stat"><div class="v">${esc(v)}</div><div class="k">${esc(k)}</div></div>`).join('')}
    </div>
    <section class="section">
      <div class="section-head"><h2>قائمتي المحفوظة على الخادم</h2></div>
      ${items.length ? `<div class="grid">${items.map(card).join('')}</div>` : '<p class="muted">قائمتك فارغة — أضف أنمي من أي صفحة.</p>'}
    </section>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin:20px 0">
      <a class="btn" href="/watchlist">فتح القوائم</a>
      <a class="btn ghost" href="/api/me" target="_blank">بياناتي (JSON)</a>
      <form method="post" action="/logout"><button class="btn ghost" type="submit">تسجيل الخروج</button></form>
    </div>`
  return layout({ title: 'حسابي — ترايكاتر أنمي', body, active: 'account' })
}
