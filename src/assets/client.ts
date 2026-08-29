export const CLIENT_JS = `
(function(){
  'use strict';
  var KEY='traikatr:list:v1', THEME='traikatr:theme', NSFW='traikatr:nsfw';

  /* ---------------- أدوات ---------------- */
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function load(){try{return JSON.parse(localStorage.getItem(KEY))||{fav:[],watching:[],planned:[]};}catch(e){return {fav:[],watching:[],planned:[]};}}
  function save(d){try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}updateBadge();}
  function has(list,id){var d=load();if(list==='watching'){return d.watching.some(function(x){return x.id==id;});}return d[list].indexOf(Number(id))>-1;}
  function toast(msg){
    var t=document.getElementById('toast');if(!t)return;
    t.textContent=msg;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('show');},2200);
  }
  function updateBadge(){
    var d=load(),n=d.fav.length+d.watching.length+d.planned.length;
    document.querySelectorAll('[data-count]').forEach(function(el){el.textContent=n;el.style.display=n?'grid':'none';});
    syncButtons();
  }
  function syncButtons(){
    document.querySelectorAll('[data-add]').forEach(function(b){
      var on=has(b.getAttribute('data-add'),b.getAttribute('data-id'));
      b.setAttribute('aria-pressed',on?'true':'false');
      var label=b.getAttribute('data-label')||'';
      var onLabel=b.getAttribute('data-on-label')||'';
      if(label){b.lastChild&&(b.lastChild.textContent=on?onLabel:label);}
    });
    document.querySelectorAll('[data-quick]').forEach(function(b){
      var on=has(b.getAttribute('data-quick'),b.getAttribute('data-id'));
      b.setAttribute('aria-pressed',on?'true':'false');
      b.textContent=on?'♥':'♡';
      b.title=on?'إزالة من المفضلة':'إضافة إلى المفضلة';
    });
  }

  /* ---------------- الوضع الليلي ---------------- */
  function applyTheme(t){document.documentElement.setAttribute('data-theme',t);}
  var saved=null;try{saved=localStorage.getItem(THEME);}catch(e){}
  applyTheme(saved||(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'));
  document.querySelectorAll('[data-theme-toggle]').forEach(function(b){
    b.addEventListener('click',function(){
      var cur=document.documentElement.getAttribute('data-theme')==='light'?'light':'dark';
      var next=cur==='light'?'dark':'light';applyTheme(next);try{localStorage.setItem(THEME,next);}catch(e){}
      b.textContent=next==='light'?'☀':'☾';
    });
    b.textContent=(document.documentElement.getAttribute('data-theme')==='light')?'☀':'☾';
  });

  /* ---------------- المحتوى الحساس ---------------- */
  var nsfwOn=false;try{nsfwOn=localStorage.getItem(NSFW)==='1';}catch(e){}
  function applyNsfw(){
    document.querySelectorAll('[data-nsfw="1"]').forEach(function(el){el.classList.toggle('nsfw',!nsfwOn);});
    document.querySelectorAll('[data-nsfw-toggle]').forEach(function(b){b.setAttribute('aria-pressed',nsfwOn?'true':'false');b.textContent=nsfwOn?'إظهار +18 ✓':'إظهار +18';});
  }
  applyNsfw();
  document.querySelectorAll('[data-nsfw-toggle]').forEach(function(b){
    b.addEventListener('click',function(){nsfwOn=!nsfwOn;try{localStorage.setItem(NSFW,nsfwOn?'1':'0');}catch(e){}applyNsfw();});
  });

  /* ---------------- البحث بالاقتراحات ---------------- */
  var input=document.getElementById('q'), box=document.getElementById('suggest'), timer=null, sel=-1;
  if(input&&box){
    input.addEventListener('input',function(){
      clearTimeout(timer);var v=input.value.trim();
      if(v.length<2){box.classList.remove('open');return;}
      timer=setTimeout(function(){
        fetch('/api/suggest?q='+encodeURIComponent(v)).then(function(r){return r.json();}).then(function(data){
          var items=(data&&data.items)||[];sel=-1;
          if(!items.length){box.innerHTML='<div class="empty">لا توجد نتائج</div>';box.classList.add('open');return;}
          box.innerHTML=items.map(function(a){
            return '<a href="/anime/'+a.id+'"><img loading="lazy" src="'+esc(a.img)+'" alt=""><div><div class="t">'+esc(a.titleAr||a.titleEn||a.title)+'</div><div class="m">'+esc(a.type)+' · '+esc(a.year||'')+' · '+(a.score?('★ '+a.score):'')+'</div></div></a>';
          }).join('');
          box.classList.add('open');
        }).catch(function(){box.classList.remove('open');});
      },220);
    });
    input.addEventListener('keydown',function(e){
      var links=box.querySelectorAll('a');
      if(!links.length)return;
      if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(sel+1,links.length-1);mark(links);}
      else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(sel-1,0);mark(links);}
      else if(e.key==='Enter'&&sel>-1){e.preventDefault();links[sel].click();}
      else if(e.key==='Escape'){box.classList.remove('open');}
    });
    function mark(links){
      links.forEach(function(l,i){l.classList.toggle('sel',i===sel);});
      if(links[sel])links[sel].scrollIntoView({block:'nearest'});
    }
    document.addEventListener('click',function(e){if(!e.target.closest('.search'))box.classList.remove('open');});
  }

  /* ---------------- القوائم ---------------- */
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-add],[data-quick]');if(!b)return;
    e.preventDefault();
    var list=b.getAttribute('data-add')||b.getAttribute('data-quick');
    var id=Number(b.getAttribute('data-id'));var d=load();
    if(list==='watching'){
      var i=d.watching.findIndex(function(x){return x.id===id;});
      if(i>-1){d.watching.splice(i,1);toast('أُزيل من قائمة «أشاهده»');}
      else{d.watching.push({id:id,ep:0});toast('أُضيف إلى قائمة «أشاهده»');}
    }else{
      var arr=d[list]||[];var j=arr.indexOf(id);
      if(j>-1){arr.splice(j,1);toast('أُزيل من القائمة');}else{arr.push(id);toast(list==='fav'?'أُضيف إلى المفضلة ❤':'أُضيف إلى «أشاهده لاحقاً» ⏱');}
      d[list]=arr;
    }
    save(d);
    if(window.renderLists)window.renderLists();
    if(typeof syncAccount==='function')syncAccount();
  });

  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-ep]');if(!b)return;
    e.preventDefault();
    var id=Number(b.getAttribute('data-id')),delta=Number(b.getAttribute('data-ep')),d=load();
    var it=d.watching.find(function(x){return x.id===id;});if(!it)return;
    var max=Number(b.getAttribute('data-max'))||9999;
    it.ep=Math.max(0,Math.min(max,it.ep+delta));
    save(d);if(window.renderLists)window.renderLists();
  });

  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-remove]');if(!b)return;
    e.preventDefault();
    var id=Number(b.getAttribute('data-id')),list=b.getAttribute('data-remove'),d=load();
    if(list==='watching'){d.watching=d.watching.filter(function(x){return x.id!==id;});}
    else{d[list]=(d[list]||[]).filter(function(x){return x!==id;});}
    save(d);if(window.renderLists)window.renderLists();
  });

  /* ---------------- صفحة قائمتي ---------------- */
  function card(a,list){
    var title=a.titleAr||a.titleEn||a.title;
    var ep='';
    if(list==='watching'&&a.episodes){
      var cur=(a.progress||0);
      ep='<div class="progress"><button data-ep="-1" data-id="'+a.id+'" data-max="'+a.episodes+'">−</button><span>'+cur+' / '+a.episodes+'</span><button data-ep="1" data-id="'+a.id+'" data-max="'+a.episodes+'">+</button></div>';
    }
    return '<div class="card list-item">'+
      '<button class="remove" data-remove="'+list+'" data-id="'+a.id+'" title="إزالة">✕</button>'+
      '<a href="/anime/'+a.id+'"><div class="poster"><img loading="lazy" src="'+esc(a.img)+'" alt="'+esc(title)+'">'+
      (a.score?'<div class="score">★ '+a.score+'</div>':'')+'</div>'+
      '<div class="title">'+esc(title)+'</div><div class="sub">'+esc(a.type)+' · '+esc(a.year||'')+'</div></a>'+ep+'</div>';
  }

  function renderLists(){
    var d=load();
    var ids=[].concat(d.fav,d.watching.map(function(x){return x.id;}),d.planned);
    document.querySelectorAll('[data-list-section]').forEach(function(sec){
      var name=sec.getAttribute('data-list-section');
      var items=name==='watching'?d.watching.map(function(x){return x.id;}):(d[name]||[]);
      var grid=sec.querySelector('.list-grid'),empty=sec.querySelector('.empty-state');
      if(!grid)return;
      if(!items.length){grid.innerHTML='';if(empty)empty.style.display='block';return;}
      if(empty)empty.style.display='none';
      fetch('/api/list?ids='+items.join(',')).then(function(r){return r.json();}).then(function(res){
        var map={};(res.items||[]).forEach(function(a){map[a.id]=a;});
        var html='';
        items.slice().reverse().forEach(function(id){
          var a=map[id];if(!a)return;
          if(name==='watching'){var rec=d.watching.find(function(x){return x.id===id;});a.progress=rec?rec.ep:0;}
          html+=card(a,name);
        });
        grid.innerHTML=html;
      });
    });
    updateBadge();
  }
  window.renderLists=renderLists;
  if(document.querySelector('[data-list-section]'))renderLists();
  updateBadge();


  /* ---------------- الحلقات: تحديد المشاهَدة ---------------- */
  function watchedOf(id){try{return (JSON.parse(localStorage.getItem('traikatr:watched:v1')||'{}')[id])||[];}catch(e){return [];}}
  function setWatched(id,arr){try{var w=JSON.parse(localStorage.getItem('traikatr:watched:v1')||'{}');w[id]=arr;localStorage.setItem('traikatr:watched:v1',JSON.stringify(w));}catch(e){}}
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-watch]');if(!b)return;
    e.preventDefault();
    var m=/\/anime\/(\d+)/.exec(location.pathname);if(!m)return;
    var id=+m[1],ep=+b.getAttribute('data-watch'),arr=watchedOf(id),i=arr.indexOf(ep);
    if(i>-1){arr.splice(i,1);b.setAttribute('aria-pressed','false');b.textContent='تحديد كمشاهَدة';b.parentNode.classList.remove('done');}
    else{arr.push(ep);b.setAttribute('aria-pressed','true');b.textContent='✓ شوهدت';b.parentNode.classList.add('done');}
    setWatched(id,arr);toast(i>-1?'أُلغي التحديد':'رُصدت الحلقة ✓');syncAccount();
  });
  var em=document.getElementById('epsMore');
  if(em){
    em.addEventListener('click',function(){
      var page=+em.getAttribute('data-page');
      fetch('/api/episodes/'+location.pathname.split('/').pop()+'?page='+page).then(function(r){return r.json();}).then(function(d){
        var box=document.getElementById('eps');if(!box||!d.items)return;
        d.items.forEach(function(e){
          if(document.querySelector('[data-ep-row="'+e.id+'"]'))return;
          box.insertAdjacentHTML('beforeend','<div class="ep" data-ep-row="'+e.id+'"><div class="n">'+e.id+'</div><div class="info"><div class="t">'+esc(e.title)+'</div><div class="m muted">'+esc(e.aired||'')+'</div></div><button class="watch" data-watch="'+e.id+'" aria-pressed="false">تحديد كمشاهَدة</button></div>');
        });
        if(d.hasNext){em.setAttribute('data-page',page+1);}else{em.remove();}
      });
    });
  }

  /* ---------------- مزامنة الحساب (إن كان مسجّلاً) ---------------- */
  var ACCOUNT=null;
  function syncAccount(){
    if(!ACCOUNT)return;
    var data={lists:load(),watched:(function(){try{return JSON.parse(localStorage.getItem('traikatr:watched:v1')||'{}');}catch(e){return {};}})(),ratings:{}};
    fetch('/api/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}).catch(function(){});
  }
  fetch('/api/me').then(function(r){return r.json();}).then(function(d){
    if(!d||!d.ok)return;
    ACCOUNT=d;
    var loc=load(),changed=false;
    if(d.lists){
      ['fav','planned'].forEach(function(k){ (d.lists[k]||[]).forEach(function(id){ if(loc[k].indexOf(id)===-1){loc[k].push(id);changed=true;} }); });
      (d.lists.watching||[]).forEach(function(x){ if(!loc.watching.some(function(y){return y.id===x.id;})){loc.watching.push(x);changed=true;} });
      if(changed){save(loc);if(window.renderLists)window.renderLists();}
    }
    if(d.watched){try{var w=JSON.parse(localStorage.getItem('traikatr:watched:v1')||'{}');Object.keys(d.watched).forEach(function(k){ if(!w[k])w[k]=d.watched[k]; });localStorage.setItem('traikatr:watched:v1',JSON.stringify(w));}catch(e){}}
    document.querySelectorAll('[data-account-name]').forEach(function(el){el.textContent=d.name||'حسابي';});
  }).catch(function(){});

  /* ---------------- الفلاتر: إرسال تلقائي ---------------- */
  var form=document.getElementById('filters');
  if(form){
    form.querySelectorAll('select').forEach(function(s){s.addEventListener('change',function(){form.submit();});});
  }

  /* ---------------- «اقرأ المزيد» للملخص ---------------- */
  document.querySelectorAll('[data-more]').forEach(function(b){
    b.addEventListener('click',function(){
      var el=document.querySelector(b.getAttribute('data-more'));
      if(!el)return;var clamped=el.classList.toggle('clamp');
      b.textContent=clamped?'اقرأ المزيد':'إخفاء';
    });
  });

  /* ---------------- أزرار مشاركة ---------------- */
  document.querySelectorAll('[data-share]').forEach(function(b){
    b.addEventListener('click',function(e){
      e.preventDefault();
      var url=location.href,title=document.title;
      if(navigator.share){navigator.share({title:title,url:url}).catch(function(){});}
      else if(navigator.clipboard){navigator.clipboard.writeText(url);toast('تم نسخ الرابط ✓');}
    });
  });
})();
`
