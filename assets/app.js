(function(){
  "use strict";
  var DATA = window.LISTINGS || [];
  var MODELS = {"15":"iPhone 15","15pro":"iPhone 15 Pro","16":"iPhone 16","16pro":"iPhone 16 Pro"};
  var SPLIT = {"Train":"학습","Validation":"검증","Test":"테스트","Calibration":"보정","기타 보류":"보류"};
  var PAGE = 48;
  var state = {q:"", model:"", cap:"", split:"", sort:"recent", shown:PAGE};
  var $ = function(s){return document.querySelector(s)};
  var grid = $("#grid"), meta = $("#count"), moreBtn = $("#more"), empty = $("#empty");

  function won(n){return n.toLocaleString("ko-KR")}
  function manwon(n){var m=n/10000;return (m%1===0?m.toFixed(0):m.toFixed(1))}
  function cap(c){return c>=1024?(c/1024)+"TB":c+"GB"}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function median(a){if(!a.length)return 0;var s=a.slice().sort(function(x,y){return x-y});var m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2}

  // saved query from URL hash
  try{
    var h = new URLSearchParams(location.hash.slice(1));
    ["q","model","cap","split","sort"].forEach(function(k){if(h.get(k))state[k]=h.get(k)});
  }catch(e){}

  // hero stats
  var prices = DATA.map(function(d){return d.p});
  $("#st-total").textContent = won(DATA.length);
  $("#st-median").innerHTML = manwon(median(prices)) + "<small>만원</small>";
  $("#st-photos").textContent = won(DATA.reduce(function(a,d){return a+d.n},0));
  var dates = DATA.map(function(d){return d.d}).filter(Boolean).sort();
  $("#st-range").textContent = dates.length ? dates[0].slice(0,7).replace("-",".") + " – " + dates[dates.length-1].slice(0,7).replace("-",".") : "-";

  // model cards with histogram
  var mc = $("#models");
  var allMin = Math.min.apply(null,prices), allMax = Math.max.apply(null,prices);
  Object.keys(MODELS).forEach(function(k){
    var ps = DATA.filter(function(d){return d.m===k}).map(function(d){return d.p}).sort(function(a,b){return a-b});
    if(!ps.length)return;
    var lo = ps[Math.floor(ps.length*.1)], hi = ps[Math.floor(ps.length*.9)];
    var bins = new Array(18).fill(0), bmin = 200000, bmax = 1500000;
    ps.forEach(function(p){var i=Math.min(17,Math.max(0,Math.floor((p-bmin)/(bmax-bmin)*18)));bins[i]++});
    var mx = Math.max.apply(null,bins);
    var b = document.createElement("button");
    b.className = "model-card"; b.type="button"; b.dataset.model = k;
    b.innerHTML = '<div class="name">'+MODELS[k]+' <span class="muted" style="font-weight:600;font-size:13px">· '+ps.length+'건</span></div>'+
      '<div class="med">'+manwon(median(ps))+'만원</div>'+
      '<div class="rng">중앙값 · 대부분 '+manwon(lo)+'–'+manwon(hi)+'만원</div>'+
      '<div class="spark" aria-hidden="true">'+bins.map(function(v){return '<i style="height:'+(v/mx*100)+'%"></i>'}).join("")+'</div>';
    b.onclick = function(){state.model = state.model===k?"":k; state.shown=PAGE; sync(); render(); document.getElementById("listings").scrollIntoView({behavior:"smooth"})};
    mc.appendChild(b);
  });

  // chips
  function chips(el, key, opts){
    el.innerHTML = opts.map(function(o){return '<button type="button" class="chip" data-v="'+o[0]+'">'+o[1]+'</button>'}).join("");
    el.addEventListener("click",function(e){var t=e.target.closest(".chip");if(!t)return;state[key]=t.dataset.v;state.shown=PAGE;sync();render()});
  }
  chips($("#chips-model"),"model",[["","전체 기종"]].concat(Object.keys(MODELS).map(function(k){return [k,MODELS[k]]})));
  chips($("#chips-cap"),"cap",[["","전체 용량"],["128","128GB"],["256","256GB"],["512","512GB"],["1024","1TB"]]);

  var qi = $("#q"), ss = $("#sort"), sp = $("#split");
  qi.value = state.q; ss.value = state.sort; sp.value = state.split;
  var t;
  qi.addEventListener("input",function(){clearTimeout(t);t=setTimeout(function(){state.q=qi.value.trim();state.shown=PAGE;sync();render()},120)});
  ss.addEventListener("change",function(){state.sort=ss.value;state.shown=PAGE;sync();render()});
  sp.addEventListener("change",function(){state.split=sp.value;state.shown=PAGE;sync();render()});
  moreBtn.addEventListener("click",function(){state.shown+=PAGE;render(true)});
  $("#reset").addEventListener("click",function(){state={q:"",model:"",cap:"",split:"",sort:"recent",shown:PAGE};qi.value="";ss.value="recent";sp.value="";sync();render()});

  function sync(){
    document.querySelectorAll("#chips-model .chip").forEach(function(c){c.setAttribute("aria-pressed",c.dataset.v===state.model)});
    document.querySelectorAll("#chips-cap .chip").forEach(function(c){c.setAttribute("aria-pressed",c.dataset.v===state.cap)});
    document.querySelectorAll(".model-card").forEach(function(c){c.setAttribute("aria-pressed",c.dataset.model===state.model)});
    var p = new URLSearchParams();
    ["q","model","cap","split"].forEach(function(k){if(state[k])p.set(k,state[k])});
    if(state.sort!=="recent")p.set("sort",state.sort);
    var s = p.toString();
    try{history.replaceState(null,"",s?"#"+s:location.pathname+location.search)}catch(e){}
  }

  function filtered(){
    var q = state.q.toLowerCase();
    var r = DATA.filter(function(d){
      if(state.model && d.m!==state.model)return false;
      if(state.cap && String(d.c)!==state.cap)return false;
      if(state.split && d.s!==state.split)return false;
      if(q && d.k.indexOf(q)<0)return false;
      return true;
    });
    var by = {
      recent:function(a,b){return (b.d||"").localeCompare(a.d||"")},
      priceAsc:function(a,b){return a.p-b.p},
      priceDesc:function(a,b){return b.p-a.p},
      views:function(a,b){return (b.v||0)-(a.v||0)},
      battery:function(a,b){return (b.b||0)-(a.b||0)}
    }[state.sort] || null;
    if(by) r.sort(by);
    return r;
  }

  function card(d){
    var tags = [];
    if(d.c) tags.push('<span class="tag">'+cap(d.c)+'</span>');
    if(d.b) tags.push('<span class="tag '+(d.b>=90?"good":d.b<85?"warn":"")+'">배터리 '+d.b+'%</span>');
    if(d.col) tags.push('<span class="tag">'+esc(d.col)+'</span>');
    if(d.box===1) tags.push('<span class="tag">풀박스</span>');
    if(d.def===1) tags.push('<span class="tag bad">기능 하자</span>');
    if(d.pr) tags.push('<span class="tag accent">AI 예측 '+manwon(d.pr)+'만</span>');
    var img = d.n ? '<img loading="lazy" decoding="async" src="thumbs/'+d.id+'.webp" alt="">' : '<div class="noimg">사진 없음</div>';
    return '<a class="card fade-in" href="listings/'+d.id+'/">'+
      '<div class="thumb">'+img+'<span class="badge">'+MODELS[d.m]+'</span>'+(d.n?'<span class="badge right">'+d.n+'장</span>':'')+'</div>'+
      '<div class="card-body"><div class="card-title">'+esc(d.t)+'</div>'+
      '<div class="price">'+won(d.p)+'<small>원</small></div>'+
      '<div class="specs">'+tags.join("")+'</div>'+
      '<div class="card-foot"><span>'+(d.d?d.d.slice(0,10).replace(/-/g,"."):"")+'</span>'+
      (d.v!=null?'<span>조회 '+won(d.v)+'</span>':'')+(d.ch!=null?'<span>채팅 '+d.ch+'</span>':'')+'</div>'+
      '</div></a>';
  }

  function render(append){
    var r = filtered();
    meta.innerHTML = '<span><b>'+won(r.length)+'</b>건의 판매완료 매물'+(r.length?' · 평균 <b>'+manwon(r.reduce(function(a,d){return a+d.p},0)/r.length)+'만원</b>':'')+'</span>';
    var slice = r.slice(0,state.shown);
    grid.innerHTML = slice.map(card).join("");
    moreBtn.parentNode.hidden = r.length<=state.shown;
    moreBtn.textContent = "더 보기 ("+won(Math.min(PAGE,r.length-state.shown))+"건 더 · "+won(r.length-state.shown)+"건 남음)";
    empty.hidden = r.length>0;
  }

  var tb = $(".toolbar");
  if("IntersectionObserver" in window){
    var sentinel = $("#tb-sentinel");
    new IntersectionObserver(function(e){tb.classList.toggle("stuck",!e[0].isIntersecting)},{rootMargin:"-61px 0px 0px 0px"}).observe(sentinel);
  }
  sync(); render();
})();
