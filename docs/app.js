/* ترايكاتر أنمي — النسخة الثابتة المتكاملة (تعمل في المتصفح) */
(function () {
  'use strict';
  var KEY = 'traikatr:list:v1', THEME = 'traikatr:theme', NSFWK = 'traikatr:nsfw',
      WATCH = 'traikatr:watched:v1', PROF = 'traikatr:profile:v1', JKC = 'traikatr:jikan:v1';
  var D = null, IDX = null, SINDEX = null, READY = false, SYNC = {};

  /* ================= أدوات ================= */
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
  function H(p, q) {
    var s = Object.keys(q || {}).filter(function (k) { return q[k] !== '' && q[k] != null; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&');
    return '#/' + p + (s ? '?' + s : '');
  }
  function toast(m) { var t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('show'); }, 2400); }
  var MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function fd(d) {
    if (!d) return '—';
    var p = String(d).slice(0, 10).split('-');
    if (!p[0]) return '—';
    if (!p[1]) return p[0];
    return ((+p[2]) ? (+p[2]) + ' ' : '') + MON[+p[1] - 1] + ' ' + p[0];
  }
  function ago(iso) {
    if (!iso) return '';
    var d = (Date.now() - new Date(iso).getTime()) / 1000;
    if (d < 60) return 'الآن';
    if (d < 3600) return Math.floor(d / 60) + ' دقيقة';
    if (d < 86400) return Math.floor(d / 3600) + ' ساعة';
    return Math.floor(d / 86400) + ' يوم';
  }

  /* ================= البيانات ================= */
  function A(r) {
    var id = r[0];
    return {
      id: id, title: r[1], titleEn: r[2], titleJa: r[3],
      img: IMG(r[4]), imgLarge: IMG(r[4], 1),
      score: r[5], rank: r[6], members: r[8], scoredBy: r[9], eps: r[10],
      type: r[11], status: r[12], rating: r[13], dur: r[14], season: r[15], year: r[16],
      g: r[17], st: r[18], start: r[19], end: r[20], nsfw: !!r[21],
      titleAr: (D.ar && D.ar[id]) || '', syn: SYNC[id] || '',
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
    var per = Math.min(Math.max(+o.per || 24, 1), 60), page = Math.max(+o.page || 1, 1);
    var q = norm(o.q || ''), terms = q ? q.split(' ').filter(function (t) { return t.length > 1; }) : [];
    var list;
    if (terms.length) {
      var out = [];
      for (var i = 0; i < SINDEX.length; i++) {
        var t = SINDEX[i].t, s = 0, ok = true;
        for (var j = 0; j < terms.length; j++) {
          var at = t.indexOf(terms[j]);
          if (at === -1) { ok = false; break; }
          s += at === 0 ? 14 : (t.indexOf(' ' + terms[j]) > -1 ? 9 : 3);
        }
        if (ok) out.push({ i: SINDEX[i].i, s: s });
      }
      out.sort(function (x, y) { return y.s - x.s || D.c[y.i][8] - D.c[x.i][8]; });
      list = out.map(function (x) { return D.c[x.i]; });
    } else list = D.c.slice();

    var gid = null, sid = null;
    if (o.genre) for (var k = 0; k < D.g.length; k++) if (D.g[k][1].toLowerCase() === String(o.genre).toLowerCase()) { gid = D.g[k][0]; break; }
    if (o.studio) for (var m = 0; m < D.st.length; m++) if (D.st[m][1].toLowerCase() === String(o.studio).toLowerCase()) { sid = D.st[m][0]; break; }
    var yr = o.year ? +o.year : null, y2 = o.year2 ? +o.year2 : null;
    var hideNsfw = localStorage.getItem(NSFWK) !== '1';
    var minScore = o.minScore ? +o.minScore : 0;

    list = list.filter(function (r) {
      if (o.type && r[11] !== o.type) return false;
      if (o.status && r[12] !== o.status) return false;
      if (o.rating && r[13] !== o.rating) return false;
      if (gid && r[17].indexOf(gid) === -1) return false;
      if (sid && r[18].indexOf(sid) === -1) return false;
      if (yr && (!r[16] || r[16] < yr)) return false;
      if (y2 && (!r[16] || r[16] > y2)) return false;
      if (o.season) { var p = o.season.split('-'); if (r[15] !== p[0] || +r[16] !== +p[1]) return false; }
      if (minScore && !(r[5] >= minScore)) return false;
      if (hideNsfw && r[21]) return false;
      return true;
    });
    list.sort(SORT[o.sort] || SORT.popularity);
    var total = list.length, pages = Math.max(Math.ceil(total / per), 1);
    page = Math.min(page, pages);
    return { items: list.slice((page - 1) * per, page * per).map(A), total: total, page: page, pages: pages, per: per };
  }

  function similar(id, limit) {
    var b = byId(id); if (!b) return [];
    var set = {}; b.g.forEach(function (g) { set[g] = 1; });
    return D.c.map(function (r) {
      if (r[0] === id || r[21]) return null;
      var sh = 0; r[17].forEach(function (g) { if (set[g]) sh++; });
      return sh ? { r: r, sh: sh, sc: r[5] || 0 } : null;
    }).filter(Boolean).sort(function (x, y) { return y.sh - x.sh || y.sc - x.sc; })
      .slice(0, limit || 14).map(function (x) { return A(x.r); });
  }

  /* ملخصات عند الطلب */
  function needSyn(ids, cb) {
    var missing = ids.filter(function (id) { return !SYNC[id]; });
    if (!missing.length) return cb && cb();
    var tasks = [];
    var byChunk = {};
    missing.forEach(function (id) {
      var c = Math.floor(id / 1000);
      (byChunk[c] = byChunk[c] || []).push(id);
    });
    Object.keys(byChunk).forEach(function (c) {
      tasks.push(fetch('syn/s' + c + '.json').then(function (r) {
        return r.ok ? r.json() : {};
      }).then(function (o) {
        Object.keys(o).forEach(function (id) { SYNC[id] = o[id]; });
      }).catch(function () { }));
    });
    Promise.all(tasks).then(function () { cb && cb(); });
  }

  /* ================= واجهة Jikan المباشرة (من المتصفح) ================= */
  var JK = {
    mem: {}, queue: [], busy: false,
    load: function () { try { this.mem = JSON.parse(localStorage.getItem(JKC)) || {}; } catch (e) { this.mem = {}; } },
    save: function () {
      try {
        var ks = Object.keys(this.mem);
        if (ks.length > 150) {
          ks.sort((function (m) { return function (a, b) { return m[a].t - m[b].t; }; })(this.mem));
          for (var i = 0; i < 50; i++) delete this.mem[ks[i]];
        }
        localStorage.setItem(JKC, JSON.stringify(this.mem));
      } catch (e) { }
    },
    allow: function () {
      var now = Date.now(), recent = 0;
      for (var k in this.mem) if (this.mem[k].t > now - 60000) recent++;
      return recent < 30;
    },
    get: function (p) {
      var self = this;
      return new Promise(function (res, rej) {
        self.queue.push({ p: p, res: res, rej: rej });
        self.run();
      });
    },
    run: function () {
      var self = this;
      if (this.busy || !this.queue.length) return;
      this.busy = true;
      var job = this.queue.shift();
      var c = this.mem[job.p];
      if (c && Date.now() - c.t < 259200000) { job.res(c.d); self.busy = false; setTimeout(function () { self.run(); }, 20); return; }
      if (!this.allow()) { job.rej(new Error('rate')); self.busy = false; setTimeout(function () { self.run(); }, 900); return; }
      fetch('https://api.jikan.moe/v4' + job.p).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)); })
        .then(function (d) {
          self.mem[job.p] = { t: Date.now(), d: d }; self.save(); job.res(d);
        }).catch(function (e) { job.rej(e); })
        .then(function () { self.busy = false; setTimeout(function () { self.run(); }, 420); });
    }
  };
  JK.load();

  /* ================= عناصر الواجهة ================= */
  function card(a) {
    var t = title(a);
    return '<div class="card' + (a.nsfw ? ' nsfw' : '') + '"' + (a.nsfw ? ' data-nsfw="1"' : '') + '>' +
      '<a href="' + H('anime/' + a.id) + '" title="' + esc(t) + '">' +
      '<div class="poster"><img loading="lazy" src="' + esc(a.img) + '" alt="' + esc(t) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(t).replace(/'/g, '') + '\')">' +
      (a.score ? '<div class="score">★ ' + a.score.toFixed(2) + '</div>' : '') +
      '<div class="kind">' + esc(tr('type', a.type)) + '</div>' +
      (a.status === 'currently_airing' ? '<div class="badge-live">يعرض الآن</div>' : '') +
      '<div class="ov"><button class="btn sm" data-quick="fav" data-id="' + a.id + '" aria-pressed="false">♡</button></div></div>' +
      '<div class="title">' + esc(t) + '</div>' +
      '<div class="sub">' + esc([tr('type', a.type), a.year || '', a.eps ? a.eps + ' حلقة' : ''].filter(Boolean).join(' · ')) + '</div>' +
      '</a></div>';
  }
  function scroller(it) { return it.length ? '<div class="scroller">' + it.map(card).join('') + '</div>' : '<p class="muted">لا يوجد محتوى.</p>'; }
  function grid(it) { return it.length ? '<div class="grid">' + it.map(card).join('') + '</div>' : ''; }
  function section(t, it, more) {
    return '<section class="section"><div class="section-head"><h2>' + esc(t) + '</h2>' +
      (more ? '<a class="more" href="' + more + '">عرض الكل ←</a>' : '') + '</div>' + scroller(it) + '</section>';
  }
  function empty(t, s) { return '<div class="empty-state"><div class="big">🍥</div><h3>' + esc(t) + '</h3><p>' + esc(s) + '</p></div>'; }
  function nowSeason() {
    var d = new Date(), m = d.getUTCMonth() + 1;
    return { s: m <= 3 ? 'winter' : m <= 6 ? 'spring' : m <= 9 ? 'summer' : 'fall', y: d.getUTCFullYear() };
  }
  function seasonList() {
    var n = nowSeason(), o = [];
    for (var y = n.y + 1; y >= n.y - 8; y--)['fall', 'summer', 'spring', 'winter'].forEach(function (s) { o.push([s + '-' + y, tr('season', s) + ' ' + y]); });
    return o;
  }

  /* ================= القوائم والتقدّم ================= */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { fav: [], watching: [], planned: [] }; } catch (e) { return { fav: [], watching: [], planned: [] }; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } badge(); sync(); }
  function inList(l, id) {
    var d = load();
    if (l === 'watching') return d.watching.some(function (x) { return x.id === +id; });
    return (d[l] || []).indexOf(+id) > -1;
  }
  function watchedOf(id) {
    try { var w = JSON.parse(localStorage.getItem(WATCH) || '{}'); return w[id] || []; } catch (e) { return []; }
  }
  function setWatched(id, arr) {
    try { var w = JSON.parse(localStorage.getItem(WATCH) || '{}'); w[id] = arr; localStorage.setItem(WATCH, JSON.stringify(w)); } catch (e) { }
  }
  function badge() {
    var d = load(), n = d.fav.length + d.watching.length + d.planned.length, el = $('#count');
    if (el) { el.textContent = n; el.style.display = n ? 'grid' : 'none'; }
  }
  function sync() {
    [].forEach.call(document.querySelectorAll('[data-add]'), function (b) {
      var on = inList(b.getAttribute('data-add'), b.getAttribute('data-id'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var lb = b.getAttribute('data-label');
      if (lb && b.lastChild) b.lastChild.textContent = on ? b.getAttribute('data-on-label') : lb;
    });
    [].forEach.call(document.querySelectorAll('[data-quick]'), function (b) {
      var on = inList('fav', b.getAttribute('data-id'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? '♥' : '♡';
    });
  }

  /* ================= المشاهد ================= */
  function viewHome() {
    var n = nowSeason();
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
      '<p class="desc" id="heroSyn">' + esc((f.syn || '').slice(0, 400)) + '</p>' +
      '<div class="hero-actions"><a class="btn primary" href="' + H('anime/' + f.id) + '">تفاصيل الأنمي ←</a>' +
      '<button class="btn" data-add="fav" data-id="' + f.id + '" data-label="أضف إلى المفضلة" data-on-label="في المفضلة ✓" aria-pressed="false">أضف إلى المفضلة</button>' +
      '<a class="btn ghost" href="' + H('random') + '">أنمي عشوائي 🎲</a></div>' +
      '<div class="chips">' + f.genres.slice(0, 6).map(function (g) { return '<a class="chip alt" href="' + H('browse', { genre: g }) + '">' + esc(tr('genre', g)) + '</a>'; }).join('') + '</div>' +
      '</div></div></div>' : '';

    return hero +
      '<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div class="chips">' +
      D.g.slice(0, 14).map(function (g) { return '<a class="chip alt" href="' + H('browse', { genre: g[1] }) + '">' + esc(tr('genre', g[1])) + '</a>'; }).join('') +
      '</div><span class="src-badge"><i class="dot"></i> ' + nf(D.c.length) + ' أنمي · بيانات MyAnimeList</span></div>' +
      section('يُعرض الآن', airing, H('browse', { status: 'currently_airing' })) +
      section('أنمي ' + tr('season', n.s) + ' ' + n.y, seas, H('seasonal', { season: n.s + '-' + n.y })) +
      section('الأعلى تقييماً', top, H('browse', { sort: 'score' })) +
      section('الأكثر شعبية', pop, H('browse', { sort: 'popularity' })) +
      section('أفلام الأنمي', mov, H('browse', { type: 'movie' })) +
      section('قريباً', up, H('browse', { status: 'not_yet_aired' }));
  }

  function filterBar(o) {
    function sel(name, label, opts, val) {
      return '<div class="field"><label>' + esc(label) + '</label><select data-f="' + name + '">' +
        '<option value="">الكل</option>' + opts.map(function (x) {
          return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(val == null ? '' : val) ? ' selected' : '') + '>' + esc(x[1]) + '</option>';
        }).join('') + '</select></div>';
    }
    return '<div class="filters"><form id="filters">' +
      '<input type="hidden" data-f="q" value="' + esc(o.q || '') + '">' +
      sel('type', 'النوع', [['tv', 'مسلسل'], ['movie', 'فيلم'], ['ova', 'أوفا'], ['ona', 'أونا'], ['special', 'خاصة'], ['music', 'موسيقى']], o.type) +
      sel('status', 'الحالة', [['finished_airing', 'مكتمل'], ['currently_airing', 'يُعرض الآن'], ['not_yet_aired', 'لم يُعرض بعد']], o.status) +
      sel('genre', 'التصنيف', D.g.map(function (g) { return [g[1], tr('genre', g[1]) + ' (' + g[2] + ')']; }), o.genre) +
      sel('studio', 'الاستوديو', D.st.slice(0, 120).map(function (s) { return [s[1], s[1]]; }), o.studio) +
      sel('year', 'من سنة', D.y.slice(0, 40).map(function (y) { return [y[0], y[0]]; }), o.year) +
      sel('year2', 'إلى سنة', D.y.slice(0, 40).map(function (y) { return [y[0], y[0]]; }), o.year2) +
      sel('season', 'الموسم', seasonList(), o.season) +
      sel('minScore', 'التقييم من', [['9', '9+ ممتاز'], ['8', '8+ جيد جداً'], ['7', '7+ جيد'], ['6', '6+ مقبول']], o.minScore) +
      sel('rating', 'الفئة العمرية', [['g', 'للجميع'], ['pg', 'إرشاد عائلي'], ['pg_13', '13+'], ['r', '17+']], o.rating) +
      sel('sort', 'الترتيب', [['popularity', 'الأكثر شعبية'], ['score', 'الأعلى تقييماً'], ['newest', 'الأحدث'], ['oldest', 'الأقدم'], ['title', 'أبجدياً'], ['episodes', 'عدد الحلقات']], o.sort || 'popularity') +
      '<button class="btn primary" type="submit">تصفية</button>' +
      '<a class="btn ghost" href="' + H('browse') + '">إعادة تعيين</a></form></div>';
  }

  function viewBrowse(o) {
    var res = browse(o);
    var head = o.q ? 'نتائج البحث عن «' + o.q + '»'
      : o.genre ? 'أنمي ' + tr('genre', o.genre)
      : o.studio ? 'أنمي استوديو ' + o.studio
      : o.status === 'currently_airing' ? 'أنمي يُعرض الآن'
      : o.status === 'not_yet_aired' ? 'أنمي لم يُعرض بعد'
      : o.type === 'movie' ? 'أفلام الأنمي'
      : o.season ? 'أنمي ' + tr('season', o.season.split('-')[0]) + ' ' + o.season.split('-')[1]
      : o.sort === 'score' ? 'الأعلى تقييماً' : 'تصفّح كل الأنمي';
    return '<div style="margin-top:26px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h1 style="margin:0;font-size:1.6rem">' + esc(head) + '</h1>' +
      '<span class="muted small">' + nf(res.total) + ' نتيجة</span></div>' +
      filterBar(o) +
      '<div id="gridWrap">' + (res.items.length ? grid(res.items) : empty('لا توجد نتائج', 'جرّب كلمات أخرى أو أزل بعض الفلاتر.')) + '</div>' +
      (res.page < res.pages ? '<div class="center" style="margin:26px 0"><button class="btn" id="more" data-page="' + res.page + '" data-pages="' + res.pages + '">عرض المزيد (' + (res.pages - res.page) + ' صفحات)</button></div>' : '');
  }

  /* ------------- صفحة الأنمي (تبويبات) ------------- */
  var TABS = [['overview', 'نظرة عامة'], ['episodes', 'الحلقات'], ['characters', 'الشخصيات'], ['related', 'ذات صلة']];

  function viewAnime(id, tab) {
    var a = byId(id);
    if (!a) return empty('الأنمي غير موجود', 'ربما الرابط غير صحيح.');
    tab = tab || 'overview';
    var t = title(a);
    var meta = [
      ['النوع', tr('type', a.type)], ['الحالة', tr('status', a.status)],
      ['الحلقات', a.eps ? a.eps + ' حلقة' : 'غير محدد'],
      ['مدة الحلقة', a.dur ? Math.round(a.dur / 60) + ' دقيقة' : '—'],
      ['تاريخ العرض', fd(a.start) + ' — ' + (a.end ? fd(a.end) : 'مستمر')],
      ['الموسم', a.season && a.year ? tr('season', a.season) + ' ' + a.year : (a.year || '—')],
      ['الاستوديو', a.studios.length ? a.studios.join('، ') : '—'],
      ['التصنيف العمري', a.rating ? tr('rating', a.rating) : '—'],
      ['الأعضاء', mem(a.members)], ['التقييم', a.score ? a.score.toFixed(2) + ' (' + nf(a.scoredBy) + ' مُقيّم)' : '—']
    ];
    var w = watchedOf(a.id).length;
    var pct = a.eps ? Math.min(100, Math.round(w / a.eps * 100)) : 0;

    var html = '<div class="detail-bg-wrap"><div class="detail-bg" style="background-image:url(\'' + esc(a.imgLarge) + '\')"></div></div>' +
      '<div class="detail"><div class="detail-top">' +
      '<img class="detail-poster" src="' + esc(a.img) + '" alt="' + esc(t) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(t).replace(/'/g, '') + '\')">' +
      '<div class="detail-info"><div class="chips">' +
      (a.score ? '<span class="chip score">★ ' + a.score.toFixed(2) + '</span>' : '') +
      (a.rank ? '<span class="chip alt">#' + a.rank + ' عالمياً</span>' : '') +
      '<span class="chip alt">' + esc(tr('status', a.status)) + '</span>' +
      '<span class="chip alt">' + esc(tr('type', a.type)) + '</span>' +
      (a.nsfw ? '<span class="chip" style="background:rgba(251,113,133,.18);border-color:#fb7185">+18</span>' : '') +
      '</div><h1 style="margin-top:12px">' + esc(t) + '</h1>' +
      (((a.titleEn && a.titleEn !== t) || a.titleJa) ? '<div class="alt">' + esc([a.titleEn !== t ? a.titleEn : '', a.titleJa].filter(Boolean).join(' · ')) + '</div>' : '') +
      '<div class="stat-row">' +
      '<div class="stat big"><div class="v">' + (a.score ? a.score.toFixed(2) : '—') + '</div><div class="k">التقييم</div></div>' +
      '<div class="stat"><div class="v">' + mem(a.members) + '</div><div class="k">عضو</div></div>' +
      '<div class="stat"><div class="v">' + (a.eps || '—') + '</div><div class="k">حلقات</div></div>' +
      '<div class="stat"><div class="v">' + w + '</div><div class="k">شاهدتُها</div></div>' +
      '</div>' +
      (a.eps ? '<div class="bar" style="margin:10px 0 14px"><div style="width:' + pct + '%"></div></div><div class="muted small">' + pct + '% مكتمل (' + w + '/' + a.eps + ')</div>' : '') +
      '<div class="row" style="gap:10px;flex-wrap:wrap;margin-top:12px">' +
      '<button class="btn primary" data-add="fav" data-id="' + a.id + '" data-label="أضف إلى المفضلة" data-on-label="في المفضلة ✓" aria-pressed="false">أضف إلى المفضلة</button>' +
      '<button class="btn" data-add="watching" data-id="' + a.id + '" data-label="أشاهده الآن" data-on-label="أشاهده ✓" aria-pressed="false">أشاهده الآن</button>' +
      '<button class="btn" data-add="planned" data-id="' + a.id + '" data-label="أشاهده لاحقاً" data-on-label="مؤجّل ⏱" aria-pressed="false">أشاهده لاحقاً</button>' +
      '<button class="btn ghost" id="share">مشاركة</button>' +
      '<a class="btn ghost" href="https://myanimelist.net/anime/' + a.id + '" target="_blank" rel="noopener">MyAnimeList ↗</a>' +
      '</div><div class="chips" style="margin-top:14px">' +
      a.genres.map(function (g) { return '<a class="chip alt" href="' + H('browse', { genre: g }) + '">' + esc(tr('genre', g)) + '</a>'; }).join('') +
      '</div></div></div>' +
      '<div class="tabs">' + TABS.map(function (x) {
        return '<button class="tab' + (tab === x[0] ? ' active' : '') + '" data-tab="' + x[0] + '" data-id="' + a.id + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<div id="tabBody"><div class="empty-state"><p>جارٍ التحميل…</p></div></div>' +
      '<section class="section"><div class="section-head"><h2>قد يعجبك أيضاً</h2></div>' + scroller(similar(a.id, 14)) + '</section></div>';
    return html;
  }

  function tabOverview(a) {
    var out = '<section class="section"><div class="section-head"><h2>القصة</h2></div>';
    out += a.syn ? '<div class="synopsis clamp" id="syn">' + esc(a.syn) + '</div><button class="btn sm ghost" data-more="#syn" style="margin-top:12px">اقرأ المزيد</button>'
      : '<p class="muted">لا يتوفر ملخص بعد — سيظهر عند الاتصال.</p>';
    out += '<div class="meta-table" style="margin-top:22px">' +
      [['النوع', tr('type', a.type)], ['الحالة', tr('status', a.status)],
      ['الحلقات', a.eps ? a.eps + ' حلقة' : '—'],
      ['مدة الحلقة', a.dur ? Math.round(a.dur / 60) + ' دقيقة' : '—'],
      ['تاريخ العرض', fd(a.start) + ' — ' + (a.end ? fd(a.end) + '' : 'مستمر')],
      ['الموسم', a.season && a.year ? tr('season', a.season) + ' ' + a.year : (a.year || '—')],
      ['الاستوديو', a.studios.length ? a.studios.join('، ') : '—'],
      ['الفئة العمرية', a.rating ? tr('rating', a.rating) : '—']].map(function (m) {
        return '<div><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></div>';
      }).join('') + '</div></section>';
    /* بيانات حيّة: العرض التشويقي + روابط المشاهدة القانونية */
    out += '<section class="section" id="liveBox"><div class="section-head"><h2>العرض التشويقي وروابط المشاهدة</h2></div>' +
      '<div id="live"><p class="muted">جارٍ الجلب من MyAnimeList…</p></div></section>';
    JK.get('/anime/' + a.id + '/full').then(function (d) {
      var x = d && d.data, box = $('#live'); if (!box) return;
      if (!x) { box.innerHTML = '<p class="muted">غير متاح حالياً.</p>'; return; }
      var h = '';
      if (x.trailer && x.trailer.youtube_id) h += '<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/' + esc(x.trailer.youtube_id) + '?rel=0" allowfullscreen loading="lazy" title="ترailer"></iframe></div>';
      var st = (x.streaming || []).filter(function (s) { return s.url; });
      if (st.length) h += '<div class="links" style="margin-top:14px">' + st.map(function (s) {
        return '<a class="btn" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + ' ↗</a>';
      }).join('') + '</div><p class="muted small">روابط المنصّات الرسمية فقط — الموقع لا يستضيف حلقات.</p>';
      var th = (x.theme && (x.theme.openings || []).length) ? '<div class="chips" style="margin-top:14px"><span class="chip alt">الشارة: ' + esc((x.theme.openings || [])[0]) + '</span></div>' : '';
      box.innerHTML = h + th || '<p class="muted">لا يوجد عرض تشويقي أو روابط رسمية لهذا الأنمي.</p>';
    }).catch(function () {
      errBox('#live', 'تعذّر الاتصال بـ MyAnimeList الآن (أو تجاوزت الحد المسموح).');
    });
    return out;
  }

  function tabEpisodes(a) {
    var out = '<section class="section"><div class="section-head"><h2>قائمة الحلقات</h2>' +
      '<span class="muted small">قائمة معلومات فقط — لا يوجد تشغيل داخل الموقع</span></div>' +
      '<div id="eps"><p class="muted">جارٍ جلب الحلقات…</p></div></section>';
    setTimeout(function () { loadEpisodes(a, 1); }, 30);
    return out;
  }

  function loadEpisodes(a, page) {
    var box = $('#eps'); if (!box) return;
    JK.get('/anime/' + a.id + '/episodes?page=' + page).then(function (d) {
      var list = (d && d.data) || [];
      if (!list.length) { box.innerHTML = '<p class="muted">لا توجد بيانات حلقات متاحة لهذا الأنمي.</p>'; return; }
      var w = watchedOf(a.id);
      var html = '<div class="eps">' + list.map(function (e) {
        var on = w.indexOf(e.mal_id) > -1;
        return '<div class="ep' + (on ? ' done' : '') + '" data-epid="' + e.mal_id + '">' +
          '<div class="n">' + (e.mal_id) + '</div>' +
          '<div class="info"><div class="t">' + esc(e.title || 'الحلقة ' + e.mal_id) + '</div>' +
          '<div class="m muted">' + esc([e.aired ? fd(e.aired) : '', e.filler ? 'حلقة حشو' : '', e.recap ? 'ملخّص' : '', e.score ? '★ ' + e.score : ''].filter(Boolean).join(' · ')) + '</div></div>' +
          '<button class="watch" data-watch="' + e.mal_id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + (on ? '✓ شوهدت' : 'تحديد كمشاهَدة') + '</button>' +
          '</div>';
      }).join('') + '</div>';
      var pag = (d.pagination && d.pagination.has_next_page) ? '<div class="center" style="margin-top:16px"><button class="btn" id="epsMore" data-page="' + (page + 1) + '">الحلقات التالية</button></div>' : '';
      if (page === 1) box.innerHTML = html + pag; else {
        box.querySelector('.eps').insertAdjacentHTML('beforeend', list.map(function (e) {
          var on = watchedOf(a.id).indexOf(e.mal_id) > -1;
          return '<div class="ep' + (on ? ' done' : '') + '" data-epid="' + e.mal_id + '"><div class="n">' + e.mal_id + '</div>' +
            '<div class="info"><div class="t">' + esc(e.title || 'الحلقة ' + e.mal_id) + '</div></div>' +
            '<button class="watch" data-watch="' + e.mal_id + '">' + (on ? '✓ شوهدت' : 'تحديد كمشاهَدة') + '</button></div>';
        }).join(''));
        var old = document.getElementById('epsMore'); if (old) old.remove();
        box.insertAdjacentHTML('beforeend', pag);
      }
      var m = document.getElementById('epsMore');
      if (m) m.addEventListener('click', function () { loadEpisodes(a, +m.getAttribute('data-page')); });
    }).catch(function (e) {
      errBox('#eps', String(e.message) === 'rate' ? 'تم تجاوز الحد المسموح لطلبات MyAnimeList (60/دقيقة). انتظر قليلاً.' : 'تعذّر جلب الحلقات الآن — تحقّق من اتصالك أو حاول بعد قليل.');
    });
  }

  function tabCharacters(a) {
    setTimeout(function () {
      JK.get('/anime/' + a.id + '/characters').then(function (d) {
        var box = $('#chars'); if (!box) return;
        var list = (d && d.data) || [];
        box.innerHTML = list.length ? '<div class="char-grid">' + list.slice(0, 24).map(function (c) {
          var va = (c.voice_actors || [])[0];
          return '<div class="char"><img loading="lazy" src="' + esc((c.character.images.webp || {}).image_url || '') + '" alt="' + esc(c.character.name) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(c.character.name).replace(/'/g, '') + '\')">' +
            '<div class="n">' + esc(c.character.name) + '</div><div class="r">' + esc(c.role) + (va ? ' · ' + esc(va.person.name) : '') + '</div></div>';
        }).join('') + '</div>' : '<p class="muted">لا توجد بيانات شخصيات متاحة.</p>';
      }).catch(function () {
        errBox('#chars', 'تعذّر جلب الشخصيات الآن.');
      });
    }, 30);
    return '<section class="section"><div class="section-head"><h2>الشخصيات والمؤدّون</h2></div><div id="chars"><p class="muted">جارٍ الجلب…</p></div></section>';
  }

  function tabRelated(a) {
    setTimeout(function () {
      Promise.all([JK.get('/anime/' + a.id + '/full'), JK.get('/anime/' + a.id + '/recommendations')]).then(function (r) {
        var box = $('#rel'); if (!box) return;
        var full = (r[0] && r[0].data) || {}, recs = (r[1] && r[1].data) || [];
        var rel = (full.relations || []).flatMap ? (full.relations || []).flatMap(function (x) {
          return (x.entry || []).filter(function (e) { return e.type === 'anime'; }).slice(0, 4).map(function (e) {
            return { id: e.mal_id, title: e.name, rel: x.relation };
          });
        }) : [];
        var h = '';
        if (rel.length) h += '<h3 style="margin:0 0 10px">أعمال ذات صلة</h3><div class="links">' + rel.slice(0, 16).map(function (x) {
          return '<a class="chip alt" href="' + H('anime/' + x.id) + '">' + esc(x.rel) + ': ' + esc(x.title) + '</a>';
        }).join('') + '</div>';
        if (recs.length) h += '<h3 style="margin:24px 0 10px">ترشيحات المشاهدين</h3><div class="scroller">' + recs.slice(0, 12).map(function (x) {
          var e = x.entry;
          return '<div class="card"><a href="' + H('anime/' + e.mal_id) + '"><div class="poster">' +
            '<img loading="lazy" src="' + esc((e.images.webp || {}).image_url || '') + '" alt="' + esc(e.title) + '" referrerpolicy="no-referrer">' +
            '</div><div class="title">' + esc(e.title) + '</div></a></div>';
        }).join('') + '</div>';
        box.innerHTML = h || '<p class="muted">لا توجد بيانات إضافية.</p>';
      }).catch(function () {
        errBox('#rel', 'تعذّر جلب الأعمال ذات الصلة والترشيحات.');
      });
    }, 30);
    return '<section class="section"><div class="section-head"><h2>ذات صلة وترشيحات</h2></div><div id="rel"><p class="muted">جارٍ الجلب…</p></div></section>';
  }

  /* رسالة خطأ مع زر إعادة المحاولة */
  function errBox(sel, msg) {
    var b = $(sel); if (!b) return;
    var id = +((document.querySelector('[data-tab].active') || {}).getAttribute
      ? (document.querySelector('[data-tab].active') || { getAttribute: function () { return 0; } }).getAttribute('data-id') : 0);
    b.innerHTML = '<div class="errbox"><p class="muted">' + esc(msg) + '</p>' +
      '<button class="btn" data-retry="' + String(sel).replace('#', '') + '" data-rid="' + (CUR_ID || id) + '" style="padding:6px 14px;font-size:.85rem">⟳ إعادة المحاولة</button></div>';
  }
  var CUR_ID = 0;

  function viewGenres() {
    var max = Math.max.apply(null, D.g.map(function (g) { return g[2]; }));
    return '<div style="margin:26px 0 8px"><h1 style="margin:0 0 6px;font-size:1.6rem">تصنيفات الأنمي</h1>' +
      '<p class="muted">' + D.g.length + ' تصنيفاً</p></div>' +
      '<div class="genre-grid">' + D.g.map(function (g) {
        return '<a class="genre-card" href="' + H('browse', { genre: g[1] }) + '"><b>' + esc(tr('genre', g[1])) + '</b>' +
          '<span>' + nf(g[2]) + ' أنمي · ' + esc(g[1]) + '</span>' +
          '<div style="margin-top:10px;height:5px;border-radius:5px;background:var(--surface2);overflow:hidden"><div style="height:100%;width:' + Math.round(g[2] / max * 100) + '%;background:var(--grad)"></div></div></a>';
      }).join('') + '</div>';
  }

  function viewSeasonal(o) {
    var n = nowSeason(), season = o.season || (n.s + '-' + n.y);
    var res = browse({ season: season, sort: 'popularity', per: 24 });
    return '<div style="margin:26px 0 8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h1 style="margin:0;font-size:1.6rem">أنمي ' +
      esc(tr('season', season.split('-')[0]) + ' ' + season.split('-')[1]) + '</h1><span class="muted small">' + nf(res.total) + ' أنمي</span></div>' +
      '<div class="filters"><form id="seasonForm"><div class="field"><label>الموسم</label><select data-f="season">' +
      seasonList().map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === season ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') +
      '</select></div><button class="btn primary" type="submit">عرض</button><a class="btn ghost" href="' + H('seasonal') + '">الموسم الحالي</a></form></div>' +
      (res.items.length ? grid(res.items) : empty('لا يوجد أنمي لهذا الموسم', 'اختر موسماً آخر.'));
  }

  function viewWatchlist() {
    return '<div style="margin:26px 0 8px"><h1 style="margin:0 0 6px;font-size:1.6rem">قائمتي ❤</h1>' +
      '<p class="muted">قوائمك محفوظة في هذا المتصفح. فعّل الحساب في نسخة الخادم لمزامنتها بين الأجهزة.</p></div>' +
      ['fav:المفضلة:❤', 'watching:أشاهده الآن:▶', 'planned:أشاهده لاحقاً:⏱'].map(function (s) {
        var p = s.split(':');
        return '<section class="list-section" data-list-section="' + p[0] + '"><div class="section-head"><h2>' + p[2] + ' ' + p[1] + '</h2></div>' +
          '<div class="list-grid"></div><div class="empty-state" style="display:none"><p>لا يوجد شيء هنا بعد.</p></div></section>';
      }).join('') +
      '<div style="margin:30px 0"><button class="btn ghost" id="clearAll">حذف كل القوائم</button></div>';
  }

  function viewProfile() {
    var d = load(), all = [].concat(d.fav, d.watching.map(function (x) { return x.id; }), d.planned);
    var eps = 0, sc = [], genres = {}, hours = 0;
    d.watching.forEach(function (x) { eps += (x.ep || 0); });
    Object.keys(JSON.parse(localStorage.getItem(WATCH) || '{}')).forEach(function (k) { eps += watchedOf(k).length; });
    all.forEach(function (id) {
      var a = byId(id); if (!a) return;
      if (a.score) sc.push(a.score);
      a.genres.forEach(function (g) { genres[g] = (genres[g] || 0) + 1; });
      hours += (a.eps || 0) * (a.dur || 1440) / 3600;
    });
    var topGenres = Object.keys(genres).sort(function (a, b) { return genres[b] - genres[a]; }).slice(0, 8);
    var avg = sc.length ? (sc.reduce(function (a, b) { return a + b; }, 0) / sc.length) : 0;
    var prof = {}; try { prof = JSON.parse(localStorage.getItem(PROF) || '{}'); } catch (e) { }
    return '<div style="margin:26px 0 8px"><h1 style="margin:0 0 6px;font-size:1.6rem">ملفي 👤</h1>' +
      '<p class="muted">' + esc(prof.name || 'مستخدم ترايكاتر') + ' · بياناتك محفوظة محلياً في هذا المتصفح</p></div>' +
      '<div class="filters" style="display:flex;gap:18px;flex-wrap:wrap">' +
      [['في المفضلة', d.fav.length], ['أشاهده', d.watching.length], ['لاحقاً', d.planned.length],
      ['حلقات مُتابَعة', eps], ['متوسط التقييم', avg ? avg.toFixed(2) : '—'], ['ساعات مشاهدة تقديرية', Math.round(hours) + ' س']]
        .map(function (x) { return '<div class="stat"><div class="v">' + esc(x[1]) + '</div><div class="k">' + esc(x[0]) + '</div></div>'; }).join('') +
      '</div>' +
      (topGenres.length ? '<section class="section"><div class="section-head"><h2>تصنيفاتك المفضلة</h2></div><div class="chips">' +
        topGenres.map(function (g) { return '<a class="chip" href="' + H('browse', { genre: g }) + '">' + esc(tr('genre', g)) + ' (' + genres[g] + ')</a>'; }).join('') + '</div></section>' : '') +
      '<section class="section"><div class="row" style="gap:10px;flex-wrap:wrap">' +
      '<button class="btn" id="editName">تغيير الاسم</button>' +
      '<button class="btn ghost" id="exportData">تصدير بياناتي (JSON)</button>' +
      '<button class="btn ghost" id="importData">استيراد بياناتي</button></section>';
  }

  function viewAbout() {
    return '<div style="margin:26px 0 8px;max-width:820px"><h1 style="margin:0 0 10px;font-size:1.7rem">عن ترايكاتر أنمي</h1>' +
      '<p class="synopsis">موقع أنمي عربي متكامل: ' + nf(D.c.length) + ' أنمي، بحث بالعربية، فلاتر متقدمة، حلقات، شخصيات، قوائم ومتابعة تقدّم.' +
      ' نسخة الخادم تعمل على <b>Cloudflare Workers</b> وتجلب البيانات حيّة عبر <b>Jikan</b>.</p>' +
      '<h2 style="margin-top:26px">ملاحظة قانونية</h2><p class="synopsis">الموقع لا يستضيف حلقات ولا روابط تحميل أو بثّ مقرصنة؛ قائمة الحلقات للعلم والمتابعة فقط، ويتم عرض روابط المنصّات الرسمية عند توفّرها.</p></div>';
  }

  /* ================= الموجّه ================= */
  function parse() {
    var h = (location.hash || '#/').replace(/^#\/?/, ''), i = h.indexOf('?'), p = i === -1 ? h : h.slice(0, i), q = {};
    if (i > -1) h.slice(i + 1).split('&').forEach(function (kv) {
      if (!kv) return; var j = kv.indexOf('=');
      q[decodeURIComponent(j === -1 ? kv : kv.slice(0, j))] = j === -1 ? '' : decodeURIComponent(kv.slice(j + 1).replace(/\+/g, ' '));
    });
    return { path: p.replace(/\/$/, ''), q: q };
  }

  function route() {
    if (!READY) return;
    var r = parse(), app = $('#app'), seg = r.path.split('/');
    window.scrollTo(0, 0);
    if (seg[0] === '') app.innerHTML = viewHome();
    else if (seg[0] === 'browse' || seg[0] === 'search') app.innerHTML = viewBrowse(r.q);
    else if (seg[0] === 'anime' && seg[1]) {
      var id = +seg[1];
      needSyn([id], function () { });
      app.innerHTML = viewAnime(id, r.q.tab);
      renderTab(id, r.q.tab || 'overview');
    } else if (seg[0] === 'genres') app.innerHTML = viewGenres();
    else if (seg[0] === 'seasonal') app.innerHTML = viewSeasonal(r.q);
    else if (seg[0] === 'watchlist') { app.innerHTML = viewWatchlist(); renderLists(); }
    else if (seg[0] === 'profile') app.innerHTML = viewProfile();
    else if (seg[0] === 'about') app.innerHTML = viewAbout();
    else if (seg[0] === 'random') {
      location.replace(H('anime/' + D.c[Math.floor(Math.random() * D.c.length)][0])); route(); return;
    } else app.innerHTML = empty('404', 'الصفحة غير موجودة.');

    document.title = (seg[0] === 'anime' && seg[1] && byId(+seg[1]) ? title(byId(+seg[1])) + ' — ' : '') + 'ترايكاتر أنمي';
    sync(); applyNsfw(); bind();
  }

  function renderTab(id, tab) {
    var a = byId(id); if (!a) return;
    CUR_ID = id;
    var body = $('#tabBody'); if (!body) return;
    if (tab === 'overview') body.innerHTML = tabOverview(a);
    else if (tab === 'episodes') body.innerHTML = tabEpisodes(a);
    else if (tab === 'characters') body.innerHTML = tabCharacters(a);
    else body.innerHTML = tabRelated(a);
    bind();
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
          var pct = Math.min(100, Math.round(rec.ep / a.eps * 100));
          pro = '<div class="bar" style="margin-top:6px"><div style="width:' + pct + '%"></div></div>' +
            '<div class="progress"><button data-ep="-1" data-id="' + a.id + '" data-max="' + a.eps + '">−</button><span>' + (rec.ep || 0) + '/' + a.eps + '</span><button data-ep="1" data-id="' + a.id + '" data-max="' + a.eps + '">+</button></div>';
        }
        return '<div class="card list-item"><button class="remove" data-remove="' + name + '" data-id="' + a.id + '" title="إزالة">✕</button>' +
          '<a href="' + H('anime/' + a.id) + '"><div class="poster"><img loading="lazy" src="' + esc(a.img) + '" alt="' + esc(t) + '" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + esc(t).replace(/'/g, '') + '\')">' +
          (a.score ? '<div class="score">★ ' + a.score.toFixed(2) + '</div>' : '') + '</div>' +
          '<div class="title">' + esc(t) + '</div></a>' + pro + '</div>';
      }).join('');
    });
    badge();
  }

  /* ================= الأحداث ================= */
  function bind() {
    var f = $('#filters');
    if (f && !f._b) {
      f._b = 1;
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var o = {};
        [].forEach.call(f.querySelectorAll('[data-f]'), function (el) { if (el.value) o[el.getAttribute('data-f')] = el.value; });
        location.hash = H('browse', o);
      });
      [].forEach.call(f.querySelectorAll('select'), function (s) { s.addEventListener('change', function () { f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })); }); });
    }
    var sf = $('#seasonForm');
    if (sf && !sf._b) { sf._b = 1; sf.addEventListener('submit', function (e) { e.preventDefault(); location.hash = H('seasonal', { season: sf.querySelector('[data-f="season"]').value }); }); }
    [].forEach.call(document.querySelectorAll('[data-tab]'), function (b) {
      if (b._b) return; b._b = 1;
      b.addEventListener('click', function () {
        var id = +b.getAttribute('data-id'), t = b.getAttribute('data-tab');
        [].forEach.call(document.querySelectorAll('[data-tab]'), function (x) { x.classList.toggle('active', x === b); });
        renderTab(id, t);
      });
    });
    [].forEach.call(document.querySelectorAll('[data-more]'), function (b) {
      if (b._b) return; b._b = 1;
      b.addEventListener('click', function () {
        var el = $(b.getAttribute('data-more')); if (!el) return;
        b.textContent = el.classList.toggle('clamp') ? 'اقرأ المزيد' : 'إخفاء';
      });
    });
    var m = $('#more');
    if (m && !m._b) {
      m._b = 1;
      m.addEventListener('click', function () {
        var page = +m.getAttribute('data-page') + 1, pages = +m.getAttribute('data-pages'), r = parse();
        r.q.page = page; r.q.per = 24;
        var res = browse(r.q);
        document.querySelector('#gridWrap .grid').insertAdjacentHTML('beforeend', res.items.map(card).join(''));
        if (page < pages) { m.setAttribute('data-page', page); m.textContent = 'عرض المزيد (' + (pages - page) + ' صفحات)'; } else m.remove();
        sync();
      });
    }
    var sh = $('#share');
    if (sh && !sh._b) {
      sh._b = 1;
      sh.addEventListener('click', function () {
        if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () { });
        else if (navigator.clipboard) { navigator.clipboard.writeText(location.href); toast('تم نسخ الرابط ✓'); }
      });
    }
    var ca = $('#clearAll');
    if (ca && !ca._b) { ca._b = 1; ca.addEventListener('click', function () { if (confirm('حذف كل القوائم من هذا المتصفح؟')) { localStorage.removeItem(KEY); renderLists(); } }); }
    var en = $('#editName');
    if (en && !en._b) {
      en._b = 1;
      en.addEventListener('click', function () {
        var p = {}; try { p = JSON.parse(localStorage.getItem(PROF) || '{}'); } catch (e) { }
        var n = prompt('اسم العرض في ملفك:', p.name || '');
        if (n != null) { p.name = n; localStorage.setItem(PROF, JSON.stringify(p)); route(); }
      });
    }
    var ex = $('#exportData');
    if (ex && !ex._b) {
      ex._b = 1;
      ex.addEventListener('click', function () {
        var data = { lists: load(), watched: JSON.parse(localStorage.getItem(WATCH) || '{}'), profile: JSON.parse(localStorage.getItem(PROF) || '{}') };
        var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'traikatr-data.json'; a.click();
        toast('تم تصدير بياناتك ✓');
      });
    }
    var im = $('#importData');
    if (im && !im._b) {
      im._b = 1;
      im.addEventListener('click', function () {
        var i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json';
        i.onchange = function () {
          var fr = new FileReader();
          fr.onload = function () {
            try {
              var d = JSON.parse(fr.result);
              if (d.lists) localStorage.setItem(KEY, JSON.stringify(d.lists));
              if (d.watched) localStorage.setItem(WATCH, JSON.stringify(d.watched));
              if (d.profile) localStorage.setItem(PROF, JSON.stringify(d.profile));
              toast('تم الاستيراد ✓'); route();
            } catch (e) { toast('ملف غير صالح'); }
          };
          fr.readAsText(i.files[0]);
        };
        i.click();
      });
    }
  }

  function applyNsfw() {
    var on = localStorage.getItem(NSFWK) === '1';
    [].forEach.call(document.querySelectorAll('[data-nsfw="1"]'), function (el) { el.classList.toggle('nsfw', !on); });
    var b = $('#nsfwBtn'); if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'إظهار +18 ✓' : 'إظهار +18'; }
  }

  document.addEventListener('click', function (e) {
    var w = e.target.closest('[data-watch]');
    if (w) {
      e.preventDefault();
      var id = +location.hash.split('/')[2], ep = +w.getAttribute('data-watch'), arr = watchedOf(id), i = arr.indexOf(ep);
      if (i > -1) arr.splice(i, 1); else arr.push(ep);
      setWatched(id, arr);
      w.setAttribute('aria-pressed', i > -1 ? 'false' : 'true');
      w.textContent = i > -1 ? 'تحديد كمشاهَدة' : '✓ شوهدت';
      w.parentNode.classList.toggle('done', i === -1);
      toast(i > -1 ? 'أُلغي التحديد' : 'رُصدت الحلقة ✓');
      return;
    }
    var b = e.target.closest('[data-add],[data-quick]');
    if (b) {
      e.preventDefault();
      var list = b.getAttribute('data-add') || b.getAttribute('data-quick'), aid = +b.getAttribute('data-id'), d = load();
      if (list === 'watching') {
        var k = -1; d.watching.forEach(function (x, j2) { if (x.id === aid) k = j2; });
        if (k > -1) { d.watching.splice(k, 1); toast('أُزيل من «أشاهده»'); }
        else { d.watching.push({ id: aid, ep: 0 }); toast('أُضيف إلى «أشاهده»'); }
      } else {
        var arr2 = d[list] || [], j = arr2.indexOf(aid);
        if (j > -1) { arr2.splice(j, 1); toast('أُزيل'); } else { arr2.push(aid); toast(list === 'fav' ? 'أُضيف للمفضلة ❤' : 'أُضيف لقائمة لاحقاً ⏱'); }
        d[list] = arr2;
      }
      save(d);
      if (document.querySelector('[data-list-section]')) renderLists();
      return;
    }
    var ep2 = e.target.closest('[data-ep]');
    if (ep2) {
      e.preventDefault();
      var id2 = +ep2.getAttribute('data-id'), dl = +ep2.getAttribute('data-ep'), mx = +ep2.getAttribute('data-max') || 9999, dd = load();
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

  /* ================= البحث ================= */
  function suggestSetup() {
    var input = $('#q'), box = $('#suggest'), timer = null, sel = -1;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var v = input.value.trim();
      if (v.length < 2) { box.classList.remove('open'); return; }
      timer = setTimeout(function () {
        var items = browse({ q: v, per: 8 }).items; sel = -1;
        box.innerHTML = items.length ? items.map(function (a) {
          return '<a href="' + H('anime/' + a.id) + '"><img loading="lazy" src="' + esc(a.img) + '" alt="" referrerpolicy="no-referrer" onerror="imgFallback(this,\'\')"><div><div class="t">' + esc(title(a)) + '</div>' +
            '<div class="m">' + esc([tr('type', a.type), a.year || '', a.score ? '★ ' + a.score : ''].filter(Boolean).join(' · ')) + '</div></div></a>';
        }).join('') : '<div class="empty">لا توجد نتائج</div>';
        box.classList.add('open');
      }, 180);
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
      e.preventDefault(); var v = input.value.trim();
      location.hash = v ? H('browse', { q: v }) : H('browse');
      box.classList.remove('open');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== input) { e.preventDefault(); input.focus(); }
      if (e.key === 'Escape') input.blur();
    });
  }

  /* ================= التشغيل ================= */
  var SRC = ['data.json', './data.json',
    'https://raw.githubusercontent.com/fsygeb-cmyk/traikatr/arena/01a04c21-traikatr/docs/data.json',
    'https://cdn.jsdelivr.net/gh/fsygeb-cmyk/traikatr@arena/01a04c21-traikatr/docs/data.json'];

  function pull(i, bar) {
    if (i >= SRC.length) {
      $('#app').innerHTML = empty('تعذّر تحميل البيانات', 'تأكد من وجود ملف data.json بجانب index.html.');
      return;
    }
    fetch(SRC[i]).then(function (r) {
      if (!r.ok) throw new Error('bad');
      var len = +r.headers.get('content-length') || 0;
      if (!r.body || !len) return r.json();
      var got = 0, chunks = [], rd = r.body.getReader();
      function step() {
        return rd.read().then(function (x) {
          if (x.done) return JSON.parse(new TextDecoder().decode(new Uint8Array(chunks.reduce(function (a, b) { return a.concat(Array.from(b)); }, []))));
          chunks.push(x.value); got += x.value.length;
          if (bar) bar.style.width = Math.min(100, Math.round(got / len * 100)) + '%';
          return step();
        });
      }
      return step();
    }).then(start).catch(function () { pull(i + 1, bar); });
  }

  function start(d) {
    D = d; IDX = new Map(); SINDEX = [];
    D.c.forEach(function (r, i) {
      IDX.set(r[0], i);
      SINDEX.push({ i: i, t: norm(r[1] + ' ' + r[2] + ' ' + r[3] + ' ' + (D.ar[r[0]] || '')) });
    });
    READY = true;
    $('#yr').textContent = new Date().getFullYear();
    suggestSetup(); route();
    window.addEventListener('hashchange', route);
    badge();
  }

  var bar = document.getElementById('loadBar');
  if (bar) bar.style.display = 'block';
  pull(0, bar);

  /* الوضع الليلي */
  var sv = null; try { sv = localStorage.getItem(THEME); } catch (e) { }
  function setTheme(t) { document.documentElement.setAttribute('data-theme', t); var b = $('#themeBtn'); if (b) b.textContent = t === 'light' ? '☀' : '☾'; }
  setTheme(sv || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  var tb = $('#themeBtn');
  if (tb) tb.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    setTheme(next); try { localStorage.setItem(THEME, next); } catch (e) { }
  });
  var nb = $('#nsfwBtn');
  if (nb) nb.addEventListener('click', function () {
    var on = localStorage.getItem(NSFWK) === '1';
    try { localStorage.setItem(NSFWK, on ? '0' : '1'); } catch (e) { }
    applyNsfw(); route();
  });

  /* تفويض عام على مستوى الصفحة لأزرار إعادة المحاولة (تظهر بعد اكتمال bind) */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-retry]') : null;
    if (!b) return;
    var kind = b.getAttribute('data-retry'), id = +b.getAttribute('data-rid') || CUR_ID;
    var map = { live: 'overview', eps: 'episodes', chars: 'characters', rel: 'related' };
    try { Object.keys(JK.mem).forEach(function (k) { if (k.indexOf('/anime/' + id) === 0) delete JK.mem[k]; }); } catch (er) { }
    JK.save();
    renderTab(id, map[kind] || 'episodes');
  });

  /* PWA */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
})();
