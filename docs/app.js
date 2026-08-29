/* ترايكاتر أنمي — النسخة الثابتة (تعمل في المتصفح بدون خادم) */
(function () {
  'use strict';
  var KEY = 'traikatr:list:v1', THEME = 'traikatr:theme', NSFWK = 'traikatr:nsfw';
  var D = null, IDX = null, SINDEX = null, READY = false;

  /* ---------------- أدوات ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(s) { return document.querySelector(s); }
  function nf(n) { return new Intl.NumberFormat('en-US').format(n); }
  function mem(n) {
    if (!n) return '—';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + ' مليون';
    if (n >= 1000) return (n / 1000).toFixed(0) + ' ألف';
    return nf(n);
  }
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u0652]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064A\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function IMG(p, l) { return 'https://cdn.myanimelist.net/images/anime/' + p + (l ? 'l' : '') + '.webp'; }
  function tr(k, v) { return (D && D.tr && D.tr[k] && D.tr[k][v]) || v; }
  function params(o) { return Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function hash(p, q) { return '#/' + p + (q ? '?' + params(q) : ''); }
  function toast(m) { var t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('show'); }, 2200); }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function fd(d) {
    if (!d) return '—';
    var p = String(d).slice(0, 10).split('-');
    if (!p[0]) return '—';
    if (!p[1]) return p[0];
    if (!p[2]) return MONTHS[+p[1] - 1] + ' ' + p[0];
    return (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0];
  }

  /* ---------------- البيانات ---------------- */
  function A(r) {
    var id = r[0];
    return {
      id: id, title: r[1], titleEn: r[2], titleJa: r[3],
      img: IMG(r[4]), imgLarge: IMG(r[4], 1),
      score: r[5], rank: r[6], pop: r[7], members: r[8], scoredBy: r[9], eps: r[10],
      type: r[11], status: r[12], rating: r[13], dur: r[14], season: r[15], year: r[16],
      g: r[17], st: r[18], start: r[19], end: r[20], nsfw: !!r[21],
      titleAr: (D.ar && D.ar[id]) || '',
      syn: (D.s && D.s[id]) || '',
      genres: r[17].map(gn), studios: r[18].map(sn)
    };
  }
  function gn(id) { for (var i = 0; i < D.g.length; i++) if (D.g[i][0] === id) return D.g[i][1]; return ''; }
  function sn(id) { for (var i = 0; i < D.st.length; i++) if (D.st[i][0] === id) return D.st[i][1]; return ''; }
  function byId(id) { var i = IDX.get(id); return i == null ? null : A(D.c[i]); }
  function title(a) { return a.titleAr || a.titleEn || a.title || a.titleJa; }

  var SORT = {
    popularity: function (a, b) { return b[8] - a[8]; },
    score: function (a, b) { return (b[5] || 0) - (a[5] || 0) || b[8] - a[8]; },
    rank: function (a, b) { return (a[6] || 1e9) - (b[6] || 1e9); },
    newest: function (a, b) { return (b[19] || '').localeCompare(a[19] || ''); },
    oldest: function (a, b) { return (a[19] || '9999').localeCompare(b[19] || '9999'); },
    title: function (a, b) { return (a[2] || a[1]).localeCompare(b[2] || b[1]); },
    episodes: function (a, b) { return b[10] - a[10]; }
  };

  function browse(o) {
    o = o || {};
    var per = Math.min(Math.max(+o.per || 24, 1), 48), page = Math.max(+o.page || 1, 1);
    var q = norm(o.q || ''), terms = q ? q.split(' ').filter(function (t) { return t.length > 1; }) : [];
    var list;
    if (terms.length) {
      var scored = [];
      for (var i = 0; i < SINDEX.length; i++) {
        var t = SINDEX[i].t, s = 0, ok = true;
        for (var j = 0; j < terms.length; j++) {
          var at = t.indexOf(terms[j]);
          if (at === -1) { ok = false; break; }
          s += at === 0 ? 12 : (t.indexOf(' ' + terms[j]) > -1 ? 8 : 3);
        }
        if (ok) scored.push({ i: SINDEX[i].i, s: s });
      }
      scored.sort(function (x, y) { return y.s - x.s || D.c[y.i][8] - D.c[x.i][8]; });
      list = scored.map(function (x) { return D.c[x.i]; });
    } else { list = D.c.slice(); }

    var gid = o.genre ? (function () { for (var i = 0; i < D.g.length; i++) if (D.g[i][1].toLowerCase() === String(o.genre).toLowerCase()) return D.g[i][0]; return null; })() : null;
    var sid = o.studio ? (function () { for (var i = 0; i < D.st.length; i++) if (D.st[i][1].toLowerCase() === String(o.studio).toLowerCase()) return D.st[i][0]; return null; })() : null;
    var yr = o.year ? +o.year : null;
    var hideNsfw = localStorage.getItem(NSFWK) !== '1';

    list = list.filter(function (r) {
      if (o.type && r[11] !== o.type) return false;
      if (o.status && r[12] !== o.status) return false;
      if (o.rating && r[13] !== o.rating) return false;
      if (gid && r[17].indexOf(gid) === -1) return false;
      if (sid && r[18].indexOf(sid) === -1) return false;
      if (yr && r[16] !== yr) return false;
      if (o.season) { var p = o.season.split('-'); if (r[15] !== p[0] || +r[16] !== +p[1]) return false; }
      if (hideNsfw && r[21]) return false;
      return true;
    });
    list.sort(SORT[o.sort] || SORT.popularity);
    var total = list.length, pages = Math.max(Math.ceil(total / per), 1);
    page = Math.min(page, pages);
    return { items: list.slice((page - 1) * per, page * per).map(A), total: total, page: page, pages: pages, per: per };
  }

  function similar(id, limit) {
    var base = byId(id); if (!base) return [];
    var set = {}; base.g.forEach(function (g) { set[g] = 1; });
    return D.c.map(function (r) {
      if (r[0] === id || r[21]) return null;
      var sh = 0; r[17].forEach(function (g) { if (set[g]) sh++; });
      return sh ? { r: r, sh: sh, sc: r[5] || 0 } : null;
    }).filter(Boolean).sort(function (x, y) { return y.sh - x.sh || y.sc - x.sc; }).slice(0, limit || 12).map(function (x) { return A(x.r); });
  }

  /* ---------------- عناصر ---------------- */
  function card(a) {
    var t = title(a);
    return '<div class="card' + (a.nsfw ? ' nsfw' : '') + '"' + (a.nsfw ? ' data-nsfw="1"' : '') + '>' +
      '<a href="' + hash('anime/' + a.id) + '" title="' + esc(t) + '">' +
      '<div class="poster"><img loading="lazy" src="' + esc(a.img) + '" alt="' + esc(t) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(t).replace(/'/g, '') + '\')">' +
      (a.score ? '<div class="score">★ ' + a.score.toFixed(2) + '</div>' : '') +
      '<div class="kind">' + esc(tr('type', a.type)) + '</div>' +
      (a.status === 'currently_airing' ? '<div class="badge-live">يعرض الآن</div>' : '') +
      '<div class="ov"><button class="btn sm" data-quick="fav" data-id="' + a.id + '" aria-pressed="false">♡</button></div></div>' +
      '<div class="title">' + esc(t) + '</div>' +
      '<div class="sub">' + esc([tr('type', a.type), a.year || '', a.eps ? a.eps + ' حلقة' : ''].filter(Boolean).join(' · ')) + '</div>' +
      '</a></div>';
  }
  function scroller(items) { return items.length ? '<div class="scroller">' + items.map(card).join('') + '</div>' : '<p class="muted">لا يوجد محتوى.</p>'; }
  function grid(items) { return items.length ? '<div class="grid">' + items.map(card).join('') + '</div>' : ''; }
  function section(t, items, more) {
    return '<section class="section"><div class="section-head"><h2>' + esc(t) + '</h2>' +
      (more ? '<a class="more" href="' + more + '">عرض الكل ←</a>' : '') + '</div>' + scroller(items) + '</section>';
  }
  function empty(t, s) { return '<div class="empty-state"><div class="big">🍥</div><h3>' + esc(t) + '</h3><p>' + esc(s) + '</p></div>'; }
  function seasonNow() {
    var d = new Date(), m = d.getUTCMonth() + 1;
    return { s: m <= 3 ? 'winter' : m <= 6 ? 'spring' : m <= 9 ? 'summer' : 'fall', y: d.getUTCFullYear() };
  }

  /* ---------------- المشاهد ---------------- */
  function viewHome() {
    var n = seasonNow();
    var airing = browse({ status: 'currently_airing', per: 20 }).items;
    var seas = browse({ season: n.s + '-' + n.y, per: 20 }).items;
    var top = browse({ sort: 'score', per: 20 }).items;
    var pop = browse({ sort: 'popularity', per: 20 }).items;
    var mov = browse({ type: 'movie', per: 20 }).items;
    var up = browse({ status: 'not_yet_aired', per: 20 }).items;
    var f = airing[0] || seas[0] || top[0];
    var hero = f ? '<div class="hero"><div class="hero-bg" style="background-image:url(\'' + esc(f.imgLarge) + '\')"></div><div class="hero-inner">' +
      '<img class="hero-poster" src="' + esc(f.img) + '" alt="' + esc(title(f)) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(title(f)).replace(/'/g, '') + '\')">' +
      '<div class="hero-body"><div class="chips">' +
      (f.score ? '<span class="chip score">★ ' + f.score.toFixed(2) + '</span>' : '') +
      '<span class="chip alt">' + esc(tr('type', f.type)) + '</span>' +
      '<span class="chip alt">' + esc(tr('status', f.status)) + '</span>' +
      (f.eps ? '<span class="chip alt">' + f.eps + ' حلقة</span>' : '') +
      (f.year ? '<span class="chip alt">' + esc((f.season ? tr('season', f.season) + ' ' : '') + f.year) + '</span>' : '') +
      '</div><h1 style="margin-top:12px">' + esc(title(f)) + '</h1>' +
      (f.titleEn && f.titleEn !== title(f) ? '<div class="sub">' + esc(f.titleEn) + '</div>' : '') +
      '<p class="desc">' + esc((f.syn || '').slice(0, 420)) + '</p>' +
      '<div class="hero-actions"><a class="btn primary" href="' + hash('anime/' + f.id) + '">تفاصيل الأنمي ←</a>' +
      '<button class="btn" data-add="fav" data-id="' + f.id + '" data-label="أضف إلى المفضلة" data-on-label="في المفضلة ✓" aria-pressed="false">أضف إلى المفضلة</button>' +
      '<a class="btn ghost" href="' + hash('random') + '">أنمي عشوائي 🎲</a></div>' +
      '<div class="chips">' + f.genres.slice(0, 6).map(function (g) { return '<a class="chip alt" href="' + hash('browse', { genre: g }) + '">' + esc(tr('genre', g)) + '</a>'; }).join('') + '</div>' +
      '</div></div></div>' : '';

    return hero +
      '<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div class="chips">' +
      D.g.slice(0, 14).map(function (g) { return '<a class="chip alt" href="' + hash('browse', { genre: g[1] }) + '">' + esc(tr('genre', g[1])) + '</a>'; }).join('') +
      '</div><span class="src-badge"><i class="dot"></i> نسخة ثابتة · بيانات MyAnimeList</span></div>' +
      section('يُعرض الآن', airing, hash('browse', { status: 'currently_airing' })) +
      section('أنمي ' + tr('season', n.s) + ' ' + n.y, seas, hash('seasonal', { season: n.s + '-' + n.y })) +
      section('الأعلى تقييماً', top, hash('browse', { sort: 'score' })) +
      section('الأكثر شعبية', pop, hash('browse', { sort: 'popularity' })) +
      section('أفلام الأنمي', mov, hash('browse', { type: 'movie' })) +
      section('قريباً', up, hash('browse', { status: 'not_yet_aired' }));
  }

  function filterBar(o) {
    function sel(name, label, opts, val) {
      return '<div class="field"><label>' + esc(label) + '</label><select data-f="' + name + '">' +
        '<option value="">الكل</option>' + opts.map(function (x) {
          return '<option value="' + esc(x[0]) + '"' + (x[0] === val ? ' selected' : '') + '>' + esc(x[1]) + '</option>';
        }).join('') + '</select></div>';
    }
    var so = [], n = seasonNow();
    for (var y = n.y + 1; y >= n.y - 5; y--)['fall', 'summer', 'spring', 'winter'].forEach(function (s) { so.push([s + '-' + y, tr('season', s) + ' ' + y]); });
    return '<div class="filters"><form id="filters">' +
      '<input type="hidden" data-f="q" value="' + esc(o.q || '') + '">' +
      sel('type', 'النوع', [['tv', 'مسلسل'], ['movie', 'فيلم'], ['ova', 'أوفا'], ['ona', 'أونا'], ['special', 'خاصة'], ['music', 'موسيقى']], o.type) +
      sel('status', 'الحالة', [['finished_airing', 'مكتمل'], ['currently_airing', 'يُعرض الآن'], ['not_yet_aired', 'لم يُعرض بعد']], o.status) +
      sel('genre', 'التصنيف', D.g.map(function (g) { return [g[1], tr('genre', g[1]) + ' (' + g[2] + ')']; }), o.genre) +
      sel('year', 'السنة', D.y.slice(0, 30).map(function (y) { return [String(y[0]), y[0] + ' (' + y[1] + ')']; }), o.year) +
      sel('season', 'الموسم', so, o.season) +
      sel('sort', 'الترتيب', [['popularity', 'الأكثر شعبية'], ['score', 'الأعلى تقييماً'], ['newest', 'الأحدث'], ['oldest', 'الأقدم'], ['title', 'أبجدياً'], ['episodes', 'عدد الحلقات']], o.sort || 'popularity') +
      '<button class="btn primary" type="submit">تصفية</button>' +
      '<a class="btn ghost" href="' + hash('browse') + '">إعادة تعيين</a></form></div>';
  }

  function pager(res, base, o) {
    if (res.pages <= 1) return '';
    var nums = [], i;
    for (i = 1; i <= res.pages; i++) {
      if (i === 1 || i === res.pages || Math.abs(i - res.page) <= 2) nums.push(i);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    function link(p) { var q = {}; Object.keys(o).forEach(function (k) { if (o[k]) q[k] = o[k]; }); q.page = p; return hash(base, q); }
    return '<div class="pager">' + (res.page > 1 ? '<a href="' + link(res.page - 1) + '">السابق</a>' : '') +
      nums.map(function (x) { return x === '…' ? '<span>…</span>' : (x === res.page ? '<span class="cur">' + x + '</span>' : '<a href="' + link(x) + '">' + x + '</a>'); }).join('') +
      (res.page < res.pages ? '<a href="' + link(res.page + 1) + '">التالي</a>' : '') + '</div>';
  }

  function viewBrowse(o) {
    var res = browse(o);
    var head = o.q ? 'نتائج البحث عن «' + o.q + '»'
      : o.genre ? 'أنمي ' + tr('genre', o.genre)
      : o.status === 'currently_airing' ? 'أنمي يُعرض الآن'
      : o.status === 'not_yet_aired' ? 'أنمي لم يُعرض بعد'
      : o.type === 'movie' ? 'أفلام الأنمي'
      : o.season ? 'أنمي ' + tr('season', o.season.split('-')[0]) + ' ' + o.season.split('-')[1]
      : o.sort === 'score' ? 'الأعلى تقييماً' : 'تصفّح كل الأنمي';
    return '<div style="margin-top:26px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h1 style="margin:0;font-size:1.6rem">' + esc(head) + '</h1>' +
      '<span class="muted small">' + nf(res.total) + ' نتيجة</span></div>' +
      filterBar(o) +
      (res.items.length ? grid(res.items) : empty('لا توجد نتائج', 'جرّب كلمات بحث أخرى أو أزل بعض عوامل التصفية.')) +
      pager(res, 'browse', o);
  }

  function viewAnime(id) {
    var a = byId(id);
    if (!a) return empty('الأنمي غير موجود', 'ربما الرابط غير صحيح.');
    var t = title(a);
    var recs = similar(a.id, 12);
    var meta = [
      ['النوع', tr('type', a.type)], ['الحالة', tr('status', a.status)],
      ['الحلقات', a.eps ? a.eps + ' حلقة' : 'غير محدد'],
      ['مدة الحلقة', a.dur ? Math.round(a.dur / 60) + ' دقيقة لكل حلقة' : '—'],
      ['تاريخ العرض', fd(a.start) + ' — ' + (a.end ? fd(a.end) : 'مستمر')],
      ['الموسم', a.season && a.year ? tr('season', a.season) + ' ' + a.year : (a.year || '—')],
      ['الاستوديو', a.studios.length ? a.studios.join('، ') : '—'],
      ['التصنيف العمري', a.rating ? tr('rating', a.rating) : '—']
    ];
    return '<div class="detail-bg-wrap"><div class="detail-bg" style="background-image:url(\'' + esc(a.imgLarge) + '\')"></div></div>' +
      '<div class="detail"><div class="detail-top">' +
      '<img class="detail-poster" src="' + esc(a.img) + '" alt="' + esc(t) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(t).replace(/'/g, '') + '\')">' +
      '<div class="detail-info"><div class="chips">' +
      (a.score ? '<span class="chip score">★ ' + a.score.toFixed(2) + '</span>' : '') +
      (a.rank ? '<span class="chip alt">#' + a.rank + ' عالمياً</span>' : '') +
      '<span class="chip alt">' + esc(tr('status', a.status)) + '</span>' +
      '<span class="chip alt">' + esc(tr('type', a.type)) + '</span>' +
      (a.nsfw ? '<span class="chip" style="background:rgba(251,113,133,.18);border-color:#fb7185">+18</span>' : '') +
      '</div><h1 style="margin-top:12px">' + esc(t) + '</h1>' +
      ((a.titleEn && a.titleEn !== t) || a.titleJa ? '<div class="alt">' + esc([a.titleEn !== t ? a.titleEn : '', a.titleJa].filter(Boolean).join(' · ')) + '</div>' : '') +
      '<div class="stat-row">' +
      '<div class="stat big"><div class="v">' + (a.score ? a.score.toFixed(2) : '—') + '</div><div class="k">التقييم (' + nf(a.scoredBy) + ' مُقيّم)</div></div>' +
      '<div class="stat"><div class="v">' + mem(a.members) + '</div><div class="k">عضو في القائمة</div></div>' +
      (a.pop ? '<div class="stat"><div class="v">#' + a.pop + '</div><div class="k">الشعبية</div></div>' : '') +
      (a.rank ? '<div class="stat"><div class="v">#' + a.rank + '</div><div class="k">الترتيب</div></div>' : '') +
      '</div><div class="row" style="gap:10px;flex-wrap:wrap">' +
      '<button class="btn primary" data-add="fav" data-id="' + a.id + '" data-label="أضف إلى المفضلة" data-on-label="في المفضلة ✓" aria-pressed="false">أضف إلى المفضلة</button>' +
      '<button class="btn" data-add="watching" data-id="' + a.id + '" data-label="أشاهده الآن" data-on-label="أشاهده ✓" aria-pressed="false">أشاهده الآن</button>' +
      '<button class="btn" data-add="planned" data-id="' + a.id + '" data-label="أشاهده لاحقاً" data-on-label="مؤجّل ⏱" aria-pressed="false">أشاهده لاحقاً</button>' +
      '<button class="btn ghost" id="share">مشاركة</button>' +
      '<a class="btn ghost" href="https://myanimelist.net/anime/' + a.id + '" target="_blank" rel="noopener">MyAnimeList ↗</a>' +
      '</div><div class="chips" style="margin-top:14px">' +
      a.genres.map(function (g) { return '<a class="chip alt" href="' + hash('browse', { genre: g }) + '">' + esc(tr('genre', g)) + '</a>'; }).join('') +
      '</div></div></div>' +
      '<section class="section"><div class="section-head"><h2>القصة</h2></div>' +
      (a.syn ? '<div class="synopsis clamp" id="syn">' + esc(a.syn) + '</div><button class="btn sm ghost" data-more="#syn" style="margin-top:12px">اقرأ المزيد</button>'
        : '<p class="muted">لا يتوفر ملخص لهذا الأنمي حالياً.</p>') + '</section>' +
      '<section class="section"><div class="section-head"><h2>معلومات الأنمي</h2></div><div class="meta-table">' +
      meta.map(function (m) { return '<div><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></div>'; }).join('') +
      '</div><span class="src-badge"><i class="dot"></i> نسخة ثابتة · بيانات MyAnimeList</span></section>' +
      (recs.length ? '<section class="section"><div class="section-head"><h2>قد يعجبك أيضاً</h2></div>' + scroller(recs) + '</section>' : '') +
      '</div>';
  }

  function viewGenres() {
    var max = Math.max.apply(null, D.g.map(function (g) { return g[2]; }));
    return '<div style="margin:26px 0 8px"><h1 style="margin:0 0 6px;font-size:1.6rem">تصنيفات الأنمي</h1>' +
      '<p class="muted">' + D.g.length + ' تصنيفاً — اضغط على أي تصنيف لعرض كل أنميه.</p></div>' +
      '<div class="genre-grid">' + D.g.map(function (g) {
        return '<a class="genre-card" href="' + hash('browse', { genre: g[1] }) + '"><b>' + esc(tr('genre', g[1])) + '</b>' +
          '<span>' + nf(g[2]) + ' أنمي · ' + esc(g[1]) + '</span>' +
          '<div style="margin-top:10px;height:5px;border-radius:5px;background:var(--surface2);overflow:hidden"><div style="height:100%;width:' + Math.round(g[2] / max * 100) + '%;background:var(--grad)"></div></div></a>';
      }).join('') + '</div>';
  }

  function viewSeasonal(o) {
    var n = seasonNow();
    var season = o.season || (n.s + '-' + n.y);
    var res = browse({ season: season, sort: 'popularity', per: 24, page: o.page });
    var so = [];
    for (var y = n.y + 1; y >= n.y - 5; y--)['fall', 'summer', 'spring', 'winter'].forEach(function (s) { so.push([s + '-' + y, tr('season', s) + ' ' + y]); });
    return '<div style="margin:26px 0 8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h1 style="margin:0;font-size:1.6rem">أنمي ' +
      esc(tr('season', season.split('-')[0]) + ' ' + season.split('-')[1]) + '</h1><span class="muted small">' + nf(res.total) + ' أنمي</span></div>' +
      '<div class="filters"><form id="seasonForm"><div class="field"><label>الموسم</label><select data-f="season">' +
      so.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === season ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') +
      '</select></div><button class="btn primary" type="submit">عرض</button><a class="btn ghost" href="' + hash('seasonal') + '">الموسم الحالي</a></form></div>' +
      (res.items.length ? grid(res.items) : empty('لا يوجد أنمي لهذا الموسم', 'جرّب اختيار موسم آخر.')) +
      pager(res, 'seasonal', { season: season });
  }

  function viewWatchlist() {
    return '<div style="margin:26px 0 8px"><h1 style="margin:0 0 6px;font-size:1.6rem">قائمتي ❤</h1>' +
      '<p class="muted">قائمتك محفوظة في متصفحك (لا تحتاج حساباً).</p></div>' +
      ['fav:المفضلة:❤', 'watching:أشاهده الآن:▶', 'planned:أشاهده لاحقاً:⏱'].map(function (s) {
        var p = s.split(':');
        return '<section class="list-section" data-list-section="' + p[0] + '"><div class="section-head"><h2>' + p[2] + ' ' + p[1] + '</h2></div>' +
          '<div class="list-grid"></div><div class="empty-state" style="display:none"><p>لا يوجد شيء هنا بعد.</p></div></section>';
      }).join('') +
      '<div style="margin:30px 0"><button class="btn ghost" id="clearAll">حذف كل القوائم</button></div>';
  }

  function viewAbout() {
    return '<div style="margin:26px 0 8px;max-width:820px"><h1 style="margin:0 0 10px;font-size:1.7rem">عن ترايكاتر أنمي</h1>' +
      '<p class="synopsis">موقع أنمي عربي يعمل على <b>Cloudflare Workers</b> ببيانات حقيقية من <b>MyAnimeList</b> عبر واجهة <b>Jikan</b>. هذه نسخة ثابتة تعمل في المتصفح مباشرة لتصفّح المحتوى في أي مكان.</p>' +
      '<h2 style="margin-top:26px">ملاحظة قانونية</h2><p class="synopsis">الموقع لا يستضيف روابط تحميل أو بثّ لأي حلقات محمية، ويعرض فقط معلومات عامة. جميع الصور والمعلومات تعود ملكيتها لأصحابها على MyAnimeList.</p>' +
      '<h2 style="margin-top:26px">التقنيات</h2><p class="synopsis">Cloudflare Workers · Hono · TypeScript · MyAnimeList / Jikan.</p></div>';
  }

  /* ---------------- القوائم ---------------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { fav: [], watching: [], planned: [] }; } catch (e) { return { fav: [], watching: [], planned: [] }; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } badge(); sync(); }
  function inList(list, id) {
    var d = load();
    if (list === 'watching') return d.watching.some(function (x) { return x.id === +id; });
    return (d[list] || []).indexOf(+id) > -1;
  }
  function badge() {
    var d = load(), n = d.fav.length + d.watching.length + d.planned.length, el = $('#count');
    if (el) { el.textContent = n; el.style.display = n ? 'grid' : 'none'; }
  }
  function sync() {
    [].forEach.call(document.querySelectorAll('[data-add]'), function (b) {
      var on = inList(b.getAttribute('data-add'), b.getAttribute('data-id'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var lb = b.getAttribute('data-label'), onl = b.getAttribute('data-on-label');
      if (lb && b.lastChild) b.lastChild.textContent = on ? onl : lb;
    });
    [].forEach.call(document.querySelectorAll('[data-quick]'), function (b) {
      var on = inList('fav', b.getAttribute('data-id'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? '♥' : '♡';
    });
  }
  function renderLists() {
    var d = load();
    [].forEach.call(document.querySelectorAll('[data-list-section]'), function (sec) {
      var name = sec.getAttribute('data-list-section');
      var items = name === 'watching' ? d.watching.map(function (x) { return x.id; }) : (d[name] || []);
      var g = sec.querySelector('.list-grid'), e = sec.querySelector('.empty-state');
      if (!g) return;
      if (!items.length) { g.innerHTML = ''; if (e) e.style.display = 'block'; return; }
      if (e) e.style.display = 'none';
      g.innerHTML = items.slice().reverse().map(function (id) {
        var a = byId(id); if (!a) return '';
        var t = title(a), pro = '';
        if (name === 'watching' && a.eps) {
          var rec = d.watching.filter(function (x) { return x.id === id; })[0] || { ep: 0 };
          pro = '<div class="progress"><button data-ep="-1" data-id="' + a.id + '" data-max="' + a.eps + '">−</button><span>' + (rec.ep || 0) + ' / ' + a.eps + '</span><button data-ep="1" data-id="' + a.id + '" data-max="' + a.eps + '">+</button></div>';
        }
        return '<div class="card list-item"><button class="remove" data-remove="' + name + '" data-id="' + a.id + '" title="إزالة">✕</button>' +
          '<a href="' + hash('anime/' + a.id) + '"><div class="poster"><img loading="lazy" src="' + esc(a.img) + '" alt="' + esc(t) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(t).replace(/'/g, '') + '\')">' +
          (a.score ? '<div class="score">★ ' + a.score.toFixed(2) + '</div>' : '') + '</div>' +
          '<div class="title">' + esc(t) + '</div><div class="sub">' + esc(tr('type', a.type)) + ' · ' + esc(a.year || '') + '</div></a>' + pro + '</div>';
      }).join('');
    });
    badge();
  }

  /* ---------------- البحث ---------------- */
  function suggestSetup() {
    var input = $('#q'), box = $('#suggest'), timer = null, sel = -1;
    if (!input) return;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var v = input.value.trim();
      if (v.length < 2) { box.classList.remove('open'); return; }
      timer = setTimeout(function () {
        var items = browse({ q: v, per: 8 }).items;
        sel = -1;
        if (!items.length) { box.innerHTML = '<div class="empty">لا توجد نتائج</div>'; box.classList.add('open'); return; }
        box.innerHTML = items.map(function (a) {
          return '<a href="' + hash('anime/' + a.id) + '"><img loading="lazy" src="' + esc(a.img) + '" alt="" referrerpolicy="no-referrer"><div><div class="t">' + esc(title(a)) + '</div>' +
            '<div class="m">' + esc([tr('type', a.type), a.year || '', a.score ? '★ ' + a.score : ''].filter(Boolean).join(' · ')) + '</div></div></a>';
        }).join('');
        box.classList.add('open');
      }, 200);
    });
    input.addEventListener('keydown', function (e) {
      var links = box.querySelectorAll('a'); if (!links.length) return;
      function mark() { [].forEach.call(links, function (l, i) { l.classList.toggle('sel', i === sel); }); if (links[sel]) links[sel].scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, links.length - 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); mark(); }
      else if (e.key === 'Enter' && sel > -1) { e.preventDefault(); links[sel].click(); }
      else if (e.key === 'Escape') box.classList.remove('open');
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.search')) box.classList.remove('open'); });
    $('#searchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      location.hash = v ? hash('browse', { q: v }) : hash('browse');
      box.classList.remove('open');
    });
  }

  /* ---------------- الموجّه ---------------- */
  function parse() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var i = h.indexOf('?'), p = i === -1 ? h : h.slice(0, i), q = {};
    if (i > -1) {
      h.slice(i + 1).split('&').forEach(function (kv) {
        if (!kv) return; var j = kv.indexOf('=');
        q[decodeURIComponent(j === -1 ? kv : kv.slice(0, j))] = j === -1 ? '' : decodeURIComponent(kv.slice(j + 1).replace(/\+/g, ' '));
      });
    }
    p = p.replace(/\/$/, '');
    return { path: p, q: q };
  }

  function route() {
    if (!READY) return;
    var r = parse(), app = $('#app');
    var seg = r.path.split('/');
    window.scrollTo(0, 0);
    if (seg[0] === '' ) { app.innerHTML = viewHome(); }
    else if (seg[0] === 'browse' || seg[0] === 'search') app.innerHTML = viewBrowse(r.q);
    else if (seg[0] === 'anime' && seg[1]) app.innerHTML = viewAnime(+seg[1]);
    else if (seg[0] === 'genres') app.innerHTML = viewGenres();
    else if (seg[0] === 'seasonal') app.innerHTML = viewSeasonal(r.q);
    else if (seg[0] === 'watchlist') { app.innerHTML = viewWatchlist(); renderLists(); }
    else if (seg[0] === 'about') app.innerHTML = viewAbout();
    else if (seg[0] === 'random') {
      var rnd = D.c[Math.floor(Math.random() * D.c.length)][0];
      location.replace(hash('anime/' + rnd)); route(); return;
    } else app.innerHTML = empty('404 — الصفحة غير موجودة', 'جرّب البحث من الشريط العلوي.');

    document.title = (function () {
      var t = 'ترايكاتر أنمي';
      if (seg[0] === 'anime' && seg[1]) { var a = byId(+seg[1]); if (a) return title(a) + ' — ' + t; }
      if (seg[0] === 'browse' && r.q.q) return 'نتائج البحث عن ' + r.q.q + ' — ' + t;
      return t + ' — دليل الأنمي العربي';
    })();
    [].forEach.call(document.querySelectorAll('[data-nav]'), function (a) { a.classList.remove('active'); });
    sync(); applyNsfw(); bindForms();
  }

  function bindForms() {
    var f = $('#filters');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault(); var o = {};
      [].forEach.call(f.querySelectorAll('[data-f]'), function (el) { if (el.value) o[el.getAttribute('data-f')] = el.value; });
      location.hash = hash('browse', o);
    });
    var sf = $('#seasonForm');
    if (sf) sf.addEventListener('submit', function (e) {
      e.preventDefault(); var v = sf.querySelector('[data-f="season"]').value;
      location.hash = hash('seasonal', { season: v });
    });
    var ca = $('#clearAll');
    if (ca) ca.addEventListener('click', function () { if (confirm('سيتم حذف كل القوائم من هذا المتصفح. متابعة؟')) { localStorage.removeItem(KEY); renderLists(); } });
    var sh = $('#share');
    if (sh) sh.addEventListener('click', function () {
      if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () { });
      else if (navigator.clipboard) { navigator.clipboard.writeText(location.href); toast('تم نسخ الرابط ✓'); }
    });
    [].forEach.call(document.querySelectorAll('[data-more]'), function (b) {
      b.addEventListener('click', function () {
        var el = $(b.getAttribute('data-more')); if (!el) return;
        var c = el.classList.toggle('clamp'); b.textContent = c ? 'اقرأ المزيد' : 'إخفاء';
      });
    });
  }

  /* ---------------- الوضع الليلي و +18 ---------------- */
  function applyNsfw() {
    var on = localStorage.getItem(NSFWK) === '1';
    [].forEach.call(document.querySelectorAll('[data-nsfw="1"]'), function (el) { el.classList.toggle('nsfw', !on); });
    var b = $('#nsfwBtn'); if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'إظهار +18 ✓' : 'إظهار +18'; }
  }

  /* ---------------- الأحداث العامة ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add],[data-quick]');
    if (b) {
      e.preventDefault();
      var list = b.getAttribute('data-add') || b.getAttribute('data-quick'), id = +b.getAttribute('data-id'), d = load();
      if (list === 'watching') {
        var i = -1; d.watching.forEach(function (x, k) { if (x.id === id) i = k; });
        if (i > -1) { d.watching.splice(i, 1); toast('أُزيل من قائمة «أشاهده»'); }
        else { d.watching.push({ id: id, ep: 0 }); toast('أُضيف إلى قائمة «أشاهده»'); }
      } else {
        var arr = d[list] || [], j = arr.indexOf(id);
        if (j > -1) { arr.splice(j, 1); toast('أُزيل من القائمة'); } else { arr.push(id); toast(list === 'fav' ? 'أُضيف إلى المفضلة ❤' : 'أُضيف إلى «أشاهده لاحقاً» ⏱'); }
        d[list] = arr;
      }
      save(d); if (document.querySelector('[data-list-section]')) renderLists();
      return;
    }
    var ep = e.target.closest('[data-ep]');
    if (ep) {
      e.preventDefault();
      var id2 = +ep.getAttribute('data-id'), dl = +ep.getAttribute('data-ep'), mx = +ep.getAttribute('data-max') || 9999, dd = load();
      dd.watching.forEach(function (x) { if (x.id === id2) x.ep = Math.max(0, Math.min(mx, (x.ep || 0) + dl)); });
      save(dd); renderLists(); return;
    }
    var rm = e.target.closest('[data-remove]');
    if (rm) {
      e.preventDefault();
      var id3 = +rm.getAttribute('data-id'), l2 = rm.getAttribute('data-remove'), d3 = load();
      if (l2 === 'watching') d3.watching = d3.watching.filter(function (x) { return x.id !== id3; });
      else d3[l2] = (d3[l2] || []).filter(function (x) { return x !== id3; });
      save(d3); renderLists();
    }
  });

  /* ---------------- التشغيل ---------------- */
  var GH = 'https://raw.githubusercontent.com/fsygeb-cmyk/traikatr/arena/01a04c21-traikatr/docs/';
  var SOURCES = [
    'data.json',
    './data.json',
    GH + 'data.json',
    'https://cdn.jsdelivr.net/gh/fsygeb-cmyk/traikatr@arena/01a04c21-traikatr/docs/data.json'
  ];
  function pull(i) {
    if (i >= SOURCES.length) {
      $('#app').innerHTML = '<div class="empty-state"><div class="big">⚠️</div><h3>تعذّر تحميل البيانات</h3><p>تأكد أن ملف data.json بجانب index.html.</p></div>';
      return;
    }
    fetch(SOURCES[i]).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(start).catch(function () { pull(i + 1); });
  }

  function start(d) {
    D = d;
    IDX = new Map(); SINDEX = [];
    D.c.forEach(function (r, i) {
      IDX.set(r[0], i);
      SINDEX.push({ i: i, t: norm(r[1] + ' ' + r[2] + ' ' + r[3] + ' ' + (D.ar[r[0]] || '')) });
    });
    READY = true;
    document.getElementById('yr').textContent = new Date().getFullYear();
    suggestSetup();
    route();
    window.addEventListener('hashchange', route);
    badge();
  }

  pull(0);

  /* الوضع الليلي */
  var saved = null; try { saved = localStorage.getItem(THEME); } catch (e) { }
  function setTheme(t) { document.documentElement.setAttribute('data-theme', t); var b = $('#themeBtn'); if (b) b.textContent = t === 'light' ? '☀' : '☾'; }
  setTheme(saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  var tb = $('#themeBtn');
  if (tb) tb.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'light' ? 'dark' : 'light';
    setTheme(next); try { localStorage.setItem(THEME, next); } catch (e) { }
  });
  var nb = $('#nsfwBtn');
  if (nb) nb.addEventListener('click', function () {
    var on = localStorage.getItem(NSFWK) === '1';
    try { localStorage.setItem(NSFWK, on ? '0' : '1'); } catch (e) { }
    applyNsfw(); route();
  });
})();
