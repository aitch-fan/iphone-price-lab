(function(){
  "use strict";
  var main = document.getElementById("gmain");
  if(!main) return;
  var img = main.querySelector("img"), cnt = main.querySelector(".count");
  var thumbs = Array.prototype.slice.call(document.querySelectorAll(".thumbs button"));
  var srcs = thumbs.length ? thumbs.map(function(b){return b.dataset.src}) : [img.getAttribute("src")];
  var i = 0;
  function show(n){
    i = (n + srcs.length) % srcs.length;
    img.src = srcs[i];
    if(cnt) cnt.textContent = (i+1) + " / " + srcs.length;
    thumbs.forEach(function(b,k){b.setAttribute("aria-current", k===i)});
    if(thumbs[i]) thumbs[i].scrollIntoView({block:"nearest",inline:"nearest"});
    if(lb.classList.contains("open")){lbImg.src = srcs[i]; lbCap.textContent = (i+1)+" / "+srcs.length}
  }
  thumbs.forEach(function(b,k){b.addEventListener("click",function(){show(k)})});
  var prev = main.querySelector(".prev"), next = main.querySelector(".next");
  if(prev) prev.addEventListener("click",function(e){e.stopPropagation();show(i-1)});
  if(next) next.addEventListener("click",function(e){e.stopPropagation();show(i+1)});

  var lb = document.createElement("div");
  lb.className = "lb"; lb.setAttribute("role","dialog"); lb.setAttribute("aria-label","사진 크게 보기");
  lb.innerHTML = '<img alt=""><button class="x" aria-label="닫기"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'+
    (srcs.length>1?'<button class="l" aria-label="이전"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m15 18-6-6 6-6"/></svg></button><button class="r" aria-label="다음"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m9 18 6-6-6-6"/></svg></button>':'')+
    '<div class="cap"></div>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector("img"), lbCap = lb.querySelector(".cap");
  function open(){lb.classList.add("open");lbImg.src=srcs[i];lbCap.textContent=(i+1)+" / "+srcs.length;document.body.style.overflow="hidden"}
  function close(){lb.classList.remove("open");document.body.style.overflow=""}
  main.addEventListener("click",open);
  lb.querySelector(".x").addEventListener("click",close);
  lb.addEventListener("click",function(e){if(e.target===lb)close()});
  var l = lb.querySelector(".l"), r = lb.querySelector(".r");
  if(l) l.addEventListener("click",function(){show(i-1)});
  if(r) r.addEventListener("click",function(){show(i+1)});
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape")close();
    else if(e.key==="ArrowLeft")show(i-1);
    else if(e.key==="ArrowRight")show(i+1);
  });
  var sx=null;
  [main,lb].forEach(function(el){
    el.addEventListener("touchstart",function(e){sx=e.touches[0].clientX},{passive:true});
    el.addEventListener("touchend",function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>40){show(dx<0?i+1:i-1)}sx=null});
  });
})();
