export const CSS = `
:root{
  --bg:#08080f; --bg2:#0e0e18; --surface:#14141f; --surface2:#1c1c2b; --line:#26263a;
  --text:#eceaf5; --muted:#9c9cb5; --accent:#8b5cf6; --accent2:#22d3ee; --star:#fbbf24;
  --ok:#34d399; --danger:#fb7185; --radius:16px; --shadow:0 10px 30px rgba(0,0,0,.45);
  --grad:linear-gradient(135deg,#8b5cf6,#22d3ee);
}
html[data-theme="light"]{
  --bg:#f5f5fa; --bg2:#ffffff; --surface:#ffffff; --surface2:#f0f0f7; --line:#e2e2ee;
  --text:#14141f; --muted:#5f5f78; --shadow:0 10px 24px rgba(20,20,40,.10);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{
  margin:0; background:var(--bg); color:var(--text);
  font-family:"Cairo","Tajawal","Segoe UI",system-ui,-apple-system,"Noto Kufi Arabic",Tahoma,sans-serif;
  font-size:16px; line-height:1.7; -webkit-font-smoothing:antialiased;
}
a{color:inherit;text-decoration:none}
img{display:block;max-width:100%}
button,input,select{font:inherit;color:inherit}
::selection{background:var(--accent);color:#fff}
::-webkit-scrollbar{height:10px;width:10px}
::-webkit-scrollbar-thumb{background:var(--line);border-radius:10px}
::-webkit-scrollbar-track{background:transparent}

.container{width:min(1280px,94vw);margin-inline:auto}
.row{display:flex;gap:14px;align-items:center}
.muted{color:var(--muted)}
.small{font-size:.85rem}
.center{text-align:center}

/* ---------------- الشريط العلوي ---------------- */
.header{
  position:sticky; top:0; z-index:60; backdrop-filter:blur(14px);
  background:color-mix(in srgb,var(--bg) 82%,transparent);
  border-bottom:1px solid var(--line);
}
.header-inner{display:flex;align-items:center;gap:16px;padding:12px 0}
.logo{display:flex;align-items:center;gap:10px;font-weight:900;font-size:1.35rem;letter-spacing:-.02em;white-space:nowrap}
.logo-mark{
  width:38px;height:38px;border-radius:12px;background:var(--grad);
  display:grid;place-items:center;font-weight:900;color:#fff;box-shadow:0 6px 18px rgba(139,92,246,.45);
}
.logo span{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.nav{display:flex;gap:4px;margin-inline-start:8px}
.nav a{padding:8px 12px;border-radius:10px;font-size:.95rem;color:var(--muted);font-weight:600;white-space:nowrap}
.nav a:hover{background:var(--surface2);color:var(--text)}
.nav a.active{background:var(--surface2);color:var(--text)}
.spacer{flex:1}

/* ---------------- البحث ---------------- */
.search{position:relative;flex:1;max-width:420px;min-width:150px}
.search input{
  width:100%;padding:11px 44px 11px 14px;border-radius:12px;border:1px solid var(--line);
  background:var(--surface);transition:.2s;
}
.search input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent)}
.search .icon{position:absolute;inset-inline-end:14px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none}
.suggest{
  position:absolute;inset-inline:0;top:calc(100% + 8px);background:var(--surface);border:1px solid var(--line);
  border-radius:14px;overflow:hidden;box-shadow:var(--shadow);z-index:80;display:none;max-height:70vh;overflow-y:auto
}
.suggest.open{display:block}
.suggest a{display:flex;gap:12px;padding:10px 12px;align-items:center;border-bottom:1px solid var(--line)}
.suggest a:last-child{border-bottom:0}
.suggest a:hover,.suggest a.sel{background:var(--surface2)}
.suggest img{width:44px;height:62px;object-fit:cover;border-radius:8px;background:var(--surface2)}
.suggest .t{font-weight:700;font-size:.95rem;line-height:1.3}
.suggest .m{font-size:.78rem;color:var(--muted)}
.suggest .empty{padding:16px;text-align:center;color:var(--muted)}

.icon-btn{
  width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--surface);
  display:grid;place-items:center;cursor:pointer;transition:.2s;position:relative;flex:none
}
.icon-btn:hover{border-color:var(--accent);transform:translateY(-1px)}
.badge-count{
  position:absolute;top:-6px;inset-inline-end:-6px;background:var(--accent);color:#fff;font-size:.7rem;
  min-width:20px;height:20px;border-radius:10px;display:grid;place-items:center;font-weight:800;padding:0 5px
}

/* ---------------- الهيرو ---------------- */
.hero{position:relative;margin:22px 0 34px;border-radius:26px;overflow:hidden;min-height:420px;display:flex;align-items:flex-end}
.hero-bg{position:absolute;inset:0;background-size:cover;background-position:center;filter:blur(2px) saturate(1.2);transform:scale(1.06)}
.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,var(--bg) 6%,color-mix(in srgb,var(--bg) 72%,transparent) 55%,color-mix(in srgb,var(--bg) 35%,transparent))}
.hero-inner{position:relative;z-index:2;display:flex;gap:28px;padding:28px;align-items:flex-end;flex-wrap:wrap;width:100%}
.hero-poster{width:190px;border-radius:16px;box-shadow:var(--shadow);flex:none;border:1px solid var(--line)}
.hero-body{flex:1;min-width:260px}
.hero h1{margin:0 0 6px;font-size:clamp(1.6rem,3.4vw,2.7rem);line-height:1.2;font-weight:900}
.hero .sub{color:var(--muted);margin-bottom:10px}
.hero .desc{color:color-mix(in srgb,var(--text) 82%,transparent);max-width:640px;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.hero-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}

.chip{
  display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;font-size:.82rem;font-weight:700;
  background:color-mix(in srgb,var(--accent) 16%,transparent);border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);
  color:color-mix(in srgb,var(--text) 90%,transparent)
}
.chip.alt{background:var(--surface2);border-color:var(--line)}
.chip.score{background:color-mix(in srgb,var(--star) 18%,transparent);border-color:color-mix(in srgb,var(--star) 40%,transparent);color:var(--star)}
.btn{
  display:inline-flex;align-items:center;gap:8px;padding:11px 20px;border-radius:12px;font-weight:800;cursor:pointer;
  border:1px solid var(--line);background:var(--surface);transition:.2s;font-size:.95rem
}
.btn:hover{transform:translateY(-2px);border-color:var(--accent)}
.btn.primary{background:var(--grad);border-color:transparent;color:#fff;box-shadow:0 8px 22px rgba(139,92,246,.35)}
.btn.ghost{background:color-mix(in srgb,var(--surface) 60%,transparent)}
.btn.sm{padding:7px 14px;font-size:.85rem;border-radius:10px}
.btn[aria-pressed="true"]{background:var(--grad);color:#fff;border-color:transparent}

/* ---------------- الأقسام ---------------- */
.section{margin:38px 0}
.section-head{display:flex;align-items:center;gap:12px;margin-bottom:16px}
.section-head h2{margin:0;font-size:1.35rem;font-weight:900;display:flex;align-items:center;gap:10px}
.section-head h2::before{content:"";width:5px;height:22px;border-radius:4px;background:var(--grad)}
.section-head .more{margin-inline-start:auto;color:var(--muted);font-size:.9rem;font-weight:700}
.section-head .more:hover{color:var(--accent2)}

.scroller{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px;padding-inline:2px}
.scroller::-webkit-scrollbar{height:8px}
.card{flex:0 0 auto;width:168px;scroll-snap-align:start;position:relative;transition:.25s}
.card:hover{transform:translateY(-6px)}
.card .poster{
  position:relative;aspect-ratio:2/3;border-radius:14px;overflow:hidden;border:1px solid var(--line);box-shadow:var(--shadow);
  background:linear-gradient(135deg,rgba(139,92,246,.30),rgba(34,211,238,.22)),var(--surface2)
}
.card img{width:100%;height:100%;object-fit:cover;transition:.4s}
.card:hover img{transform:scale(1.06)}
.card .ov{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.85),transparent 55%);opacity:0;transition:.25s;display:flex;align-items:flex-end;padding:10px}
.card:hover .ov{opacity:1}
.card .score{
  position:absolute;top:8px;inset-inline-start:8px;background:rgba(0,0,0,.72);backdrop-filter:blur(6px);
  color:var(--star);font-weight:900;font-size:.8rem;padding:3px 8px;border-radius:8px;display:flex;gap:4px;align-items:center
}
.card .kind{position:absolute;top:8px;inset-inline-end:8px;background:rgba(0,0,0,.72);backdrop-filter:blur(6px);font-size:.7rem;font-weight:800;padding:3px 8px;border-radius:8px}
.card .badge-live{position:absolute;bottom:8px;inset-inline-start:8px;background:#e11d48;color:#fff;font-size:.68rem;font-weight:800;padding:3px 8px;border-radius:8px}
.card .title{margin-top:8px;font-size:.9rem;font-weight:800;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.4em}
.card .sub{font-size:.76rem;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nsfw img{filter:blur(14px)}
.nsfw .poster::after{content:"+18";position:absolute;inset:0;display:grid;place-items:center;font-weight:900;color:#fff;background:rgba(0,0,0,.35);font-size:1.4rem}

.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(158px,1fr))}
.grid .card{width:auto}

/* ---------------- الفلاتر ---------------- */
.filters{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:16px;margin:22px 0 26px}
.filters form{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end}
.field{display:flex;flex-direction:column;gap:6px;min-width:130px;flex:1}
.field label{font-size:.78rem;color:var(--muted);font-weight:700}
.field select,.field input{
  padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg2);width:100%
}
.field select:focus,.field input:focus{outline:none;border-color:var(--accent)}
.filters .btn{height:42px}

.pager{display:flex;gap:8px;justify-content:center;align-items:center;margin:32px 0;flex-wrap:wrap}
.pager a,.pager span{padding:9px 15px;border-radius:10px;background:var(--surface);border:1px solid var(--line);font-weight:700;font-size:.9rem}
.pager a:hover{border-color:var(--accent)}
.pager .cur{background:var(--grad);color:#fff;border-color:transparent}

/* ---------------- صفحة التفاصيل ---------------- */
.detail-bg{position:absolute;inset:0;height:440px;background-size:cover;background-position:center;opacity:.30;filter:blur(30px) saturate(1.4)}
.detail-bg-wrap{position:relative;height:440px;overflow:hidden;margin-bottom:-340px}
.detail-bg-wrap::after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,transparent,var(--bg) 88%)}
.detail{position:relative;z-index:2}
.detail-top{display:flex;gap:26px;flex-wrap:wrap;padding-top:40px}
.detail-poster{width:250px;flex:none;border-radius:18px;box-shadow:var(--shadow);border:1px solid var(--line)}
.detail-info{flex:1;min-width:280px}
.detail h1{margin:0 0 6px;font-size:clamp(1.4rem,3vw,2.3rem);line-height:1.2;font-weight:900}
.detail .alt{color:var(--muted);margin-bottom:14px}
.stat-row{display:flex;gap:22px;flex-wrap:wrap;margin:16px 0;align-items:center}
.stat .v{font-size:1.5rem;font-weight:900;line-height:1.1}
.stat .k{font-size:.78rem;color:var(--muted);font-weight:700}
.stat.big .v{font-size:2.3rem;color:var(--star)}
.meta-table{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px 22px;margin:20px 0}
.meta-table div{display:flex;gap:8px;font-size:.92rem;border-bottom:1px dashed var(--line);padding-bottom:8px}
.meta-table b{color:var(--muted);font-weight:700;min-width:88px}
.synopsis{line-height:1.9;font-size:1.02rem;color:color-mix(in srgb,var(--text) 88%,transparent);white-space:pre-line}
.synopsis.clamp{display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden}
.player{position:relative;width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;border:1px solid var(--line);background:#000;margin-top:10px}
.player iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.char-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:14px}
.char{background:var(--surface);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.char img{width:100%;aspect-ratio:3/4;object-fit:cover;background:var(--surface2)}
.char .n{padding:8px 10px;font-size:.85rem;font-weight:800;line-height:1.3}
.char .r{padding:0 10px 10px;font-size:.75rem;color:var(--muted)}
.links{display:flex;gap:10px;flex-wrap:wrap}

/* ---------------- قائمتي ---------------- */
.list-section{margin:26px 0}
.list-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(158px,1fr))}
.list-item{position:relative}
.list-item .remove{
  position:absolute;top:8px;inset-inline-end:8px;z-index:3;width:28px;height:28px;border-radius:9px;border:0;
  background:rgba(0,0,0,.7);color:#fff;cursor:pointer;display:grid;place-items:center;font-size:1rem;line-height:1
}
.list-item .remove:hover{background:var(--danger)}
.progress{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:.8rem;color:var(--muted);justify-content:center}
.progress button{width:24px;height:24px;border-radius:7px;border:1px solid var(--line);background:var(--surface2);cursor:pointer;line-height:1}
.empty-state{text-align:center;padding:60px 20px;color:var(--muted)}
.empty-state .big{font-size:3rem;margin-bottom:10px}

/* ---------------- التصنيفات ---------------- */
.genre-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}
.genre-card{
  padding:18px;border-radius:16px;border:1px solid var(--line);background:var(--surface);transition:.2s;position:relative;overflow:hidden
}
.genre-card::before{content:"";position:absolute;inset:0;background:var(--grad);opacity:0;transition:.25s}
.genre-card:hover{transform:translateY(-4px);border-color:var(--accent)}
.genre-card:hover::before{opacity:.10}
.genre-card b{display:block;font-size:1.05rem;position:relative}
.genre-card span{font-size:.8rem;color:var(--muted);position:relative}

/* ---------------- التذييل ---------------- */
.footer{margin-top:60px;border-top:1px solid var(--line);background:var(--bg2);padding:34px 0}
.footer .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px}
.footer h4{margin:0 0 10px;font-size:1rem}
.footer p,.footer li{color:var(--muted);font-size:.88rem;margin:4px 0}
.footer ul{list-style:none;padding:0;margin:0}
.footer a:hover{color:var(--accent2)}

/* ---------------- التبويبات والحلقات ---------------- */
.tabs{display:flex;gap:6px;margin:26px 0 6px;border-bottom:1px solid var(--line);overflow-x:auto}
.tab{
  padding:10px 18px;border:0;background:transparent;color:var(--muted);font-weight:800;cursor:pointer;
  border-bottom:3px solid transparent;white-space:nowrap;font-size:.95rem
}
.tab:hover{color:var(--text)}
.tab.active{color:var(--text);border-bottom-color:var(--accent)}
.eps{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.ep{
  display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;padding:10px 14px;
  background:var(--surface);border:1px solid var(--line);border-radius:12px;transition:.2s
}
.ep:hover{border-color:var(--accent)}
.ep.done{opacity:.6;background:color-mix(in srgb,var(--ok) 8%,var(--surface))}
.ep .n{font-size:1.2rem;font-weight:900;color:var(--accent);text-align:center}
.ep .t{font-weight:700;line-height:1.4}
.ep .m{font-size:.78rem}
.ep .watch{
  padding:7px 14px;border-radius:10px;border:1px solid var(--line);background:var(--bg2);cursor:pointer;
  font-size:.82rem;font-weight:700;white-space:nowrap
}
.ep .watch[aria-pressed="true"]{background:var(--ok);color:#062;border-color:transparent}
.bar{height:8px;border-radius:8px;background:var(--surface2);overflow:hidden;border:1px solid var(--line)}
.bar div{height:100%;background:var(--grad);transition:width .4s}
#loadBar{display:none;position:fixed;top:0;inset-inline-start:0;height:3px;width:0;background:var(--grad);z-index:999;transition:width .2s}
.stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:16px}

.toast{
  position:fixed;bottom:24px;inset-inline-start:50%;transform:translate(-50%,80px);background:var(--surface);
  border:1px solid var(--line);padding:12px 20px;border-radius:12px;box-shadow:var(--shadow);z-index:200;
  opacity:0;transition:.3s;font-weight:700;display:flex;gap:10px;align-items:center
}
.toast.show{opacity:1;transform:translate(-50%,0)}
.src-badge{
  display:inline-flex;align-items:center;gap:6px;font-size:.75rem;color:var(--muted);
  border:1px solid var(--line);border-radius:999px;padding:3px 10px;background:var(--surface)
}
.dot{width:7px;height:7px;border-radius:50%;background:var(--ok)}
.dot.off{background:var(--muted)}

.hero-skeleton{height:420px;border-radius:26px;background:var(--surface2);animation:pulse 1.4s infinite}
@keyframes pulse{0%,100%{opacity:.6}50%{opacity:.35}}

@media (max-width:860px){
  .header-inner{flex-wrap:wrap;gap:10px;padding:10px 0}
  .logo{font-size:1.1rem}
  .logo-mark{width:32px;height:32px}
  .search{order:3;flex-basis:100%;max-width:none}
  .nav{order:4;width:100%;overflow-x:auto;margin:0;padding-bottom:2px}
  .nav a{padding:6px 10px;font-size:.88rem;white-space:nowrap}
  .hero{min-height:340px}
  .hero-inner{padding:18px}
  .hero-poster{width:120px}
  .hero .desc{-webkit-line-clamp:3}
  .detail-poster{width:150px;margin-inline:auto}
  .detail-top{padding-top:20px;justify-content:center}
  .detail-bg-wrap{height:300px;margin-bottom:-250px}
  .stat.big .v{font-size:1.8rem}
  .grid{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px}
  .section-head h2{font-size:1.15rem}
  .meta-table{grid-template-columns:1fr}
}
`
