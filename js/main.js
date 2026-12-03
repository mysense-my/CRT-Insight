/* CRT Insights v4 — motion + interaction
   One rAF loop drives every scroll transform. Reads are batched before writes. */
(function(){
"use strict";
var root=document.documentElement;
root.classList.add("js");
var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
var clamp=function(v,a,b){return Math.min(b===undefined?1:b,Math.max(a===undefined?0:a,v))};

/* ---------------------------------------------------------------
 * 1. Split headings into words (and chars where asked)
 * --------------------------------------------------------------- */
/* h1 and h2 are left whole: js/textfx.js builds their lines for the wipe */
$$(".rv").filter(function(el){ return !/^H[12]$/.test(el.tagName); }).forEach(function(el){
  var txt=el.textContent.replace(/\s+/g," ").trim();
  el.setAttribute("aria-label",txt);
  el.textContent="";
  txt.split(" ").forEach(function(word,i,all){
    var w=document.createElement("span"); w.className="w"; w.setAttribute("aria-hidden","true");
    var inner=document.createElement("i"); inner.textContent=word;
    w.style.setProperty("--i",i);
    w.appendChild(inner); el.appendChild(w);
    if(i<all.length-1) el.appendChild(document.createTextNode(" "));
  });
});
$$(".rvb").forEach(function(el){
  var txt=el.textContent.replace(/\s+/g," ").trim();
  el.setAttribute("aria-label",txt); el.textContent="";
  var n=0;
  txt.split("").forEach(function(ch){
    if(ch===" "){ el.appendChild(document.createTextNode(" ")); return; }
    var s=document.createElement("span"); s.className="c"; s.setAttribute("aria-hidden","true");
    s.textContent=ch; s.style.setProperty("--i",n++); el.appendChild(s);
  });
});

/* ---------------------------------------------------------------
 * 2. Entrance reveals
 * --------------------------------------------------------------- */
var revealables=$$(".rv,.rvb,.up");
if("IntersectionObserver" in window && !reduced){
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } });
  },{threshold:.25,rootMargin:"0px 0px -8% 0px"});
  revealables.forEach(function(el){ io.observe(el); });
}else{
  revealables.forEach(function(el){ el.classList.add("in"); });
}

/* ---------------------------------------------------------------
 * 3. Lenis smooth scroll
 * --------------------------------------------------------------- */
var lenis=null;
if(!reduced && typeof Lenis==="function"){
  lenis=new Lenis({lerp:.1,smoothWheel:true,wheelMultiplier:1});
}

/* ---------------------------------------------------------------
 * 4. Scroll-transform engine
 *    data-sx="y:60;rotate:4;scale:1.12;x:-40"  = the FROM state.
 *    data-sx-range="0.9"  how much of the viewport the move takes.
 *    data-sx-once         stop updating once settled.
 *    Progress 0 at first sight -> 1 when settled.
 * --------------------------------------------------------------- */
/* media columns ride slower than the copy beside them */
$$(".row-media .photo, .showcase-card .photo").forEach(function(f){
  if(!f.hasAttribute("data-sx")){ f.setAttribute("data-sx","y:52"); f.setAttribute("data-sx-range","1.1"); }
});
var sxEls=$$("[data-sx]").map(function(el){
  var spec={}, raw=el.getAttribute("data-sx")||"";
  raw.split(";").forEach(function(pair){
    var kv=pair.split(":"); if(kv.length!==2) return;
    spec[kv[0].trim()]=parseFloat(kv[1]);
  });
  return {
    el:el, spec:spec,
    range:parseFloat(el.getAttribute("data-sx-range"))||.85,
    once:el.hasAttribute("data-sx-once"),
    done:false, top:0, h:0, p:-1
  };
});
/* every photo drifts against the page unless it opts out */
$$(".photo img").forEach(function(im){
  if(im.closest(".photo.shot")) return;
  if(!im.hasAttribute("data-par") && !im.closest("[data-no-par]")) im.setAttribute("data-par",".05");
});
/* parallax: data-par="0.18" moves the element against the page */
var parEls=$$("[data-par]").map(function(el){
  return {el:el,k:parseFloat(el.getAttribute("data-par"))||.15,top:0,h:0};
});
/* scroll-scaled showcase: data-grow="0.6,1.08" */
var growEls=$$("[data-grow]").map(function(el){
  var a=(el.getAttribute("data-grow")||"0.7,1").split(",");
  return {el:el,from:parseFloat(a[0]),to:parseFloat(a[1]),top:0,h:0};
});

function measure(){
  var sy=window.scrollY||window.pageYOffset;
  sxEls.forEach(function(o){ var r=o.el.getBoundingClientRect(); o.top=r.top+sy; o.h=r.height; });
  parEls.forEach(function(o){ var r=o.el.getBoundingClientRect(); o.top=r.top+sy; o.h=r.height; });
  growEls.forEach(function(o){ var r=o.el.getBoundingClientRect(); o.top=r.top+sy; o.h=r.height; });
}

function paint(sy){
  var vh=window.innerHeight;
  /* --- all reads already done in measure(); this pass only writes --- */
  for(var i=0;i<sxEls.length;i++){
    var o=sxEls[i];
    if(o.once && o.done) continue;
    var startY=o.top-vh;                     /* element first touches viewport */
    var dist=vh*o.range;
    var p=clamp((sy-startY)/dist);
    if(p===o.p) continue;
    o.p=p;
    var inv=1-p, s=o.spec, t="";
    if(s.x||s.y) t+="translate3d("+((s.x||0)*inv).toFixed(2)+"px,"+((s.y||0)*inv).toFixed(2)+"px,0) ";
    if(s.rotate) t+="rotate("+((s.rotate)*inv).toFixed(3)+"deg) ";
    if(s.scale) t+="scale("+(1+(s.scale-1)*inv).toFixed(4)+") ";
    o.el.style.transform=t||"none";
    if(s.opacity!==undefined) o.el.style.opacity=(s.opacity+(1-s.opacity)*p).toFixed(3);
    if(p>=1 && o.once) o.done=true;
  }
  for(var j=0;j<parEls.length;j++){
    var q=parEls[j];
    var mid=q.top+q.h/2-(sy+vh/2);
    var off=mid*q.k*-1, cap=q.h*.055;
    if(off>cap) off=cap; else if(off<-cap) off=-cap;
    q.el.style.transform="translate3d(0,"+off.toFixed(2)+"px,0)";
  }
  for(var k=0;k<growEls.length;k++){
    var g=growEls[k];
    var gp=clamp((sy+vh-g.top)/(vh*.9));
    g.el.style.transform="scale("+(g.from+(g.to-g.from)*gp).toFixed(4)+")";
  }
}

var ticking=false, lastY=-1;
function frame(){
  var sy=window.scrollY||window.pageYOffset;
  if(sy!==lastY){ lastY=sy; paint(sy); }
  ticking=false;
}
function onScroll(){ if(!ticking){ ticking=true; requestAnimationFrame(frame); } }

if(!reduced && (sxEls.length||parEls.length||growEls.length)){
  measure(); paint(window.scrollY||0);
  addEventListener("scroll",onScroll,{passive:true});
  addEventListener("resize",function(){ measure(); lastY=-1; onScroll(); });
  addEventListener("load",function(){ measure(); lastY=-1; onScroll(); });
}
if(lenis){
  lenis.on("scroll",onScroll);
  requestAnimationFrame(function raf(t){ lenis.raf(t); requestAnimationFrame(raf); });
}

/* ---------------------------------------------------------------
 * 5. Counters
 * --------------------------------------------------------------- */
$$("[data-count]").forEach(function(el){
  var target=parseFloat(el.getAttribute("data-count"));
  var suffix=el.getAttribute("data-suffix")||"";
  var dec=parseInt(el.getAttribute("data-dec")||"0",10);
  if(reduced || !("IntersectionObserver" in window)){ el.textContent=target.toFixed(dec)+suffix; return; }
  el.textContent="0"+suffix;
  var ob=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      ob.unobserve(el);
      var t0=performance.now(), dur=1800;
      (function step(now){
        var p=clamp((now-t0)/dur);
        var e2=1-Math.pow(1-p,3);
        el.textContent=(target*e2).toFixed(dec)+suffix;
        if(p<1) requestAnimationFrame(step);
      })(t0);
    });
  },{threshold:.6});
  ob.observe(el);
});

/* ---------------------------------------------------------------
 * 6. Logo marquee — speed measured from the real track width
 * --------------------------------------------------------------- */
$$(".marq").forEach(function(m){
  var track=$(".marq-track",m); if(!track) return;
  track.innerHTML+=track.innerHTML;
  var speed=parseFloat(m.getAttribute("data-speed"))||60;
  var w=track.scrollWidth/2;
  if(reduced||!w) return;
  var x=0,last=performance.now(),boost=0,prevY=window.scrollY||0;
  addEventListener("scroll",function(){
    var y=window.scrollY||0;
    boost=clamp(Math.abs(y-prevY)*7,0,420); prevY=y;
  },{passive:true});
  (function tick(now){
    var dt=Math.min((now-last)/1000,.05); last=now;
    x-=(speed+boost)*dt; if(x<=-w) x+=w;
    boost*=.92;
    track.style.transform="translate3d("+x.toFixed(2)+"px,0,0)";
    requestAnimationFrame(tick);
  })(last);
});

/* ---------------------------------------------------------------
 * 7. Sticky rail scroll-spy
 * --------------------------------------------------------------- */
$$(".rail-wrap").forEach(function(wrap){
  var btns=$$(".rail button",wrap), cards=$$(".rail-cards > *",wrap);
  if(!btns.length||btns.length!==cards.length) return;
  function activate(i){ btns.forEach(function(b,k){ b.classList.toggle("on",k===i); }); }
  activate(0);
  if(!("IntersectionObserver" in window)) return;
  var spy=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting) activate(cards.indexOf(e.target)); });
  },{rootMargin:"-45% 0px -45% 0px"});
  cards.forEach(function(c){ spy.observe(c); });
  btns.forEach(function(b,i){ b.addEventListener("click",function(){
    var y=cards[i].getBoundingClientRect().top+(window.scrollY||0)-140;
    if(lenis) lenis.scrollTo(y,{duration:1.1}); else window.scrollTo({top:y,behavior:"smooth"});
  }); });
});

/* ---------------------------------------------------------------
 * 8. Accordions
 * --------------------------------------------------------------- */
$$(".qa").forEach(function(qa){
  var btn=$("button",qa), ans=$(".ans",qa);
  if(!btn||!ans) return;
  btn.setAttribute("aria-expanded","false");
  btn.addEventListener("click",function(){
    var open=qa.classList.toggle("open");
    btn.setAttribute("aria-expanded",String(open));
    ans.style.height=open?ans.firstElementChild.offsetHeight+"px":"0px";
  });
});

/* ---------------------------------------------------------------
 * 9. Nav: mega menu, mobile sheet, scroll-spy
 * --------------------------------------------------------------- */
var nav=$("#nav"), shell=$(".nav-shell"), mega=$("#mega"), burger=$(".burger"), panel=$("#nav-panel");
if(mega && shell){
  var megaIn=$(".mega-in",mega), cols=$$(".mega-col",mega), deskQ=matchMedia("(min-width:1101px)");
  var tO,tC,open=false;
  function setMega(v){
    if(v&&!deskQ.matches) return;
    if(open===v) return; open=v;
    nav.classList.toggle("mega-open",v);
    mega.style.height=v?megaIn.offsetHeight+"px":"0px";
    if(!v) cols.forEach(function(c){ c.classList.remove("dim"); });
  }
  var links=$(".nav-links");
  if(links) links.addEventListener("mouseenter",function(){ clearTimeout(tC); clearTimeout(tO); tO=setTimeout(function(){setMega(true)},70); });
  mega.addEventListener("mouseenter",function(){ clearTimeout(tC); });
  shell.addEventListener("mouseleave",function(){ clearTimeout(tO); clearTimeout(tC); tC=setTimeout(function(){setMega(false)},160); });
  shell.addEventListener("focusin",function(){ clearTimeout(tC); setMega(true); });
  shell.addEventListener("focusout",function(e){ if(!shell.contains(e.relatedTarget)) setMega(false); });
  $$(".nav-links [data-mega]").forEach(function(a){
    a.addEventListener("mouseenter",function(){ cols.forEach(function(c){ c.classList.toggle("dim",c.dataset.mega!==a.dataset.mega); }); });
    a.addEventListener("mouseleave",function(){ cols.forEach(function(c){ c.classList.remove("dim"); }); });
  });
  mega.addEventListener("click",function(e){ if(e.target.closest("a")) setMega(false); });
  addEventListener("keydown",function(e){ if(e.key==="Escape") setMega(false); });
  deskQ.addEventListener("change",function(){ setMega(false); });
}
if(burger && panel && nav){
  var navOpen=false;
  var mRows=$$(".mrow[aria-expanded]",panel);
  function setNav(v){
    if(navOpen===v) return; navOpen=v;
    nav.classList.toggle("open",v);
    burger.setAttribute("aria-expanded",String(v));
    burger.setAttribute("aria-label",v?"Close menu":"Open menu");
    document.body.style.overflow=v?"hidden":"";
    if(lenis){ v?lenis.stop():lenis.start(); }
    if(!v) setTimeout(function(){ mRows.forEach(function(r){ r.setAttribute("aria-expanded","false"); r.nextElementSibling.style.height="0px"; }); },320);
  }
  burger.addEventListener("click",function(){ setNav(!navOpen); });
  addEventListener("keydown",function(e){ if(e.key==="Escape"&&navOpen) setNav(false); });
  matchMedia("(min-width:1101px)").addEventListener("change",function(e){ if(e.matches) setNav(false); });
  panel.addEventListener("click",function(e){ if(e.target.closest("a")) setNav(false); });
  mRows.forEach(function(row){
    var sub=row.nextElementSibling;
    row.addEventListener("click",function(){
      var v=row.getAttribute("aria-expanded")!=="true";
      mRows.forEach(function(o){ if(o!==row){ o.setAttribute("aria-expanded","false"); o.nextElementSibling.style.height="0px"; } });
      row.setAttribute("aria-expanded",String(v));
      sub.style.height=v?sub.firstElementChild.offsetHeight+"px":"0px";
    });
  });
}

/* ---------------------------------------------------------------
 * 10. In-page anchors clear the nav
 * --------------------------------------------------------------- */
document.addEventListener("click",function(e){
  var a=e.target.closest('a[href^="#"]'); if(!a) return;
  var id=a.getAttribute("href"); if(id==="#"||id.length<2) return;
  var t=document.querySelector(id); if(!t) return;
  e.preventDefault();
  var y=t.getBoundingClientRect().top+(window.scrollY||0)-110;
  if(lenis) lenis.scrollTo(y,{duration:1.2}); else window.scrollTo({top:y,behavior:"smooth"});
});

/* ---------------------------------------------------------------
 * 11. Contact form — mockup, nothing is sent
 * --------------------------------------------------------------- */
var cform=$("#cform");
if(cform){
  // the deck's form: one "What would you like help with?" choice, one message, one button
  var status=$("#form-status"), done=$("#form-done"), again=$("#form-again");
  cform.addEventListener("submit",function(e){
    e.preventDefault();
    var missing=["f-name","f-email"].filter(function(id){ return !$("#"+id).value.trim(); });
    if(missing.length){ status.textContent="Please add your name and email."; $("#"+missing[0]).focus(); return; }
    cform.hidden=true; done.hidden=false;
  });
  if(again) again.addEventListener("click",function(){
    cform.reset(); status.textContent=""; done.hidden=true; cform.hidden=false;
  });
}

/* Insights: filter chips over the cards; a group heading hides with its cards */
var chips=$$(".filters .fchip[data-f]");
if(chips.length){
  var posts=$$(".post[data-cat]"), grps=$$("[data-grp]"), grids=$$(".posts");
  chips.forEach(function(c){
    c.addEventListener("click",function(){
      var f=c.getAttribute("data-f");
      chips.forEach(function(x){ x.classList.toggle("on", x===c); x.setAttribute("aria-selected", x===c ? "true" : "false"); });
      posts.forEach(function(p){ p.classList.toggle("hide", f!=="all" && p.getAttribute("data-cat")!==f); });
      grids.forEach(function(g){ g.classList.toggle("hide", !$$(".post:not(.hide)", g).length); });
      grps.forEach(function(h){ h.classList.toggle("hide", f!=="all" && h.getAttribute("data-grp").split(" ").indexOf(f)<0); });
      window.dispatchEvent(new Event("resize"));
    });
  });
}

/* Live in 5 line and the cost timeline fill once, when they come into view */
var fills=$$(".line5, .tl");
if(fills.length){
  if(!("IntersectionObserver" in window)) fills.forEach(function(el){ el.classList.add("on"); });
  else {
    var fio=new IntersectionObserver(function(es){
      es.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add("on"); fio.unobserve(en.target); } });
    },{rootMargin:"0px 0px -18% 0px"});
    fills.forEach(function(el){ fio.observe(el); });
  }
}

})();
