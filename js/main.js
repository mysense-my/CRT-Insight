/* CRT Insights — interaction engine */
(function(){
"use strict";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------- *
 * 1. Appear-on-view (and load cascade for hero)
 * ---------------------------------------------------------- */
const appearIO = new IntersectionObserver((ents)=>{
  ents.forEach(e=>{
    if(e.isIntersecting){ e.target.classList.add("in"); appearIO.unobserve(e.target); }
  });
},{ threshold:.18, rootMargin:"0px 0px -40px 0px" });

document.querySelectorAll(".ap").forEach(el=>{
  // elements already in the first viewport cascade on load instead
  const r = el.getBoundingClientRect();
  if(r.top < innerHeight * .96){
    requestAnimationFrame(()=> requestAnimationFrame(()=> el.classList.add("in")));
  }else{
    appearIO.observe(el);
  }
});

/* ---------------------------------------------------------- *
 * 2. Word-by-word scroll reveal
 * ---------------------------------------------------------- */
const reveals = [];
document.querySelectorAll(".word-reveal").forEach(el=>{
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = "";
  words.forEach(w=>{
    const s = document.createElement("span");
    s.className = "w"; s.textContent = w;
    el.appendChild(s);
  });
  reveals.push({ el, spans:[...el.children] });
});

function updateReveals(){
  reveals.forEach(r=>{
    const rect = r.el.getBoundingClientRect();
    // progress: 0 when top hits 88% of viewport, 1 when bottom passes 42%
    const start = innerHeight * .88;
    const end   = innerHeight * .42;
    const span  = (rect.height + (start - end));
    let p = (start - rect.top) / span;
    p = Math.max(0, Math.min(1, p));
    const lit = Math.round(p * r.spans.length);
    r.spans.forEach((s,i)=> s.classList.toggle("lit", i < lit));
  });
}

/* ---------------------------------------------------------- *
 * 3. Ticker marquee — 50px/s, content duplicated for loop
 * ---------------------------------------------------------- */
document.querySelectorAll(".ticker-track").forEach(track=>{
  const items = [...track.children];
  // duplicate until we cover 2x viewport width
  let w = track.scrollWidth;
  while(w < innerWidth * 2.2){
    items.forEach(it=> track.appendChild(it.cloneNode(true)));
    w = track.scrollWidth;
  }
  if(reduced) return;
  const half = track.scrollWidth / 2;
  let x = 0, last = performance.now();
  function tick(now){
    const dt = (now - last) / 1000; last = now;
    x -= 50 * dt;                         // 50 px per second, leftward
    if(-x >= half) x += half;
    track.style.transform = `translateX(${x}px)`;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
});

/* ---------------------------------------------------------- *
 * 4. Count-up stats
 * ---------------------------------------------------------- */
const cntIO = new IntersectionObserver((ents)=>{
  ents.forEach(e=>{
    if(!e.isIntersecting) return;
    cntIO.unobserve(e.target);
    const el   = e.target;
    const end  = parseFloat(el.dataset.count);
    const pre  = el.dataset.prefix || "";
    const suf  = el.dataset.suffix || "";
    const t0   = performance.now(), dur = 1600;
    function step(now){
      let p = Math.min(1, (now - t0) / dur);
      p = 1 - Math.pow(1 - p, 3);         // ease-out cubic
      el.textContent = pre + Math.round(end * p) + suf;
      if(p < 1) requestAnimationFrame(step);
    }
    if(reduced){ el.textContent = pre + end + suf; return; }
    requestAnimationFrame(step);
  });
},{ threshold:.5 });
document.querySelectorAll("[data-count]").forEach(el=> cntIO.observe(el));

/* ---------------------------------------------------------- *
 * 5. How-it-works: active step sync + sticky visual
 * ---------------------------------------------------------- */
const steps  = [...document.querySelectorAll(".step")];
const slides = [...document.querySelectorAll(".hv-slide")];
function updateSteps(){
  if(!steps.length) return;
  const mid = innerHeight * .5;
  let active = 0;
  steps.forEach((s,i)=>{
    if(s.getBoundingClientRect().top < mid) active = i;
  });
  steps.forEach((s,i)=> s.classList.toggle("dim", i !== active));
  slides.forEach((s,i)=> s.classList.toggle("on", i === active));
}

/* ---------------------------------------------------------- *
 * 6. Services stacking cards — each card eases back as the
 *    next one slides over it
 * ---------------------------------------------------------- */
const stackCards = [...document.querySelectorAll(".stack-card")];
let stackTops = [];
function measureStack(){
  stackTops = stackCards.map(c => parseFloat(getComputedStyle(c).top) || 0);
}
function updateStack(){
  if(reduced || stackCards.length < 2) return;
  const last = stackCards.length - 1;
  stackCards.forEach((card, i)=>{
    if(i === last) return;
    const nextTop = stackCards[i + 1].getBoundingClientRect().top;
    const start = innerHeight, end = stackTops[i + 1];
    const p = Math.min(1, Math.max(0, (start - nextTop) / (start - end)));
    card.style.transform = "scale(" + (1 - p * .05).toFixed(4) + ")";
  });
}

/* ---------------------------------------------------------- *
 * 7. Hero dashboard settles flat as it scrolls into view.
 *    transform-origin is the top edge, so the element's own
 *    top stays put and can be measured while it tilts.
 * ---------------------------------------------------------- */
const dash = document.querySelector(".dash");
function updateTilt(){
  if(!dash || reduced) return;
  const top = dash.getBoundingClientRect().top;
  const start = innerHeight * .95, end = innerHeight * .2;
  const p = Math.min(1, Math.max(0, (start - top) / (start - end)));
  const e = 1 - Math.pow(1 - p, 2);
  const tilt = innerWidth < 860 ? 8 : 16;
  dash.style.transform = "perspective(1600px) rotateX(" + ((1 - e) * tilt).toFixed(2) +
                         "deg) scale(" + (.94 + e * .06).toFixed(4) + ")";
}

/* ---------------------------------------------------------- *
 * 8. Feature photos drift a little slower than the page.
 *    Measured from the parent so the transform doesn't feed
 *    back into its own position.
 * ---------------------------------------------------------- */
const lifts = [...document.querySelectorAll("[data-lift]")];
function updateLift(){
  if(!lifts.length) return;
  const off = reduced || innerWidth < 860;
  lifts.forEach(el=>{
    if(off){ el.style.transform = ""; return; }
    const r = el.parentElement.getBoundingClientRect();
    const offset = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    el.style.transform = "translate3d(0," + (offset * -44).toFixed(1) + "px,0)";
  });
}

/* ---------------------------------------------------------- *
 * 9. Smooth scrolling (Lenis) + the scroll driver
 * ---------------------------------------------------------- */
const navEl = document.querySelector(".nav");
function updateAll(){
  updateReveals();
  updateSteps();
  updateStack();
  updateTilt();
  updateLift();
  if(navEl) navEl.classList.toggle("scrolled", scrollY > 24);
}

let lenis = null;
let closeMenuForNav = null;
if(!reduced && typeof Lenis === "function"){
  lenis = new Lenis({ lerp:.075, wheelMultiplier:.95, smoothWheel:true });
  lenis.on("scroll", updateAll);
  requestAnimationFrame(function raf(t){ lenis.raf(t); requestAnimationFrame(raf); });
}else{
  let ticking = false;
  addEventListener("scroll", ()=>{
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(()=>{ updateAll(); ticking = false; });
  }, { passive:true });
}
addEventListener("resize", ()=>{ measureStack(); updateAll(); });
measureStack();
updateAll();

document.querySelectorAll('a[href^="#"]').forEach(a=>{
  a.addEventListener("click", e=>{
    const hash = a.getAttribute("href");
    if(hash.length < 2) return;
    const target = hash === "#top" ? 0 : document.querySelector(hash);
    if(target === null) return;
    e.preventDefault();
    if(closeMenuForNav) closeMenuForNav();
    if(lenis){
      lenis.scrollTo(target, { offset: target === 0 ? 0 : -84, duration: 1.4 });
    }else{
      const y = target === 0 ? 0 : target.getBoundingClientRect().top + scrollY - 84;
      scrollTo({ top:y, behavior: reduced ? "auto" : "smooth" });
    }
  });
});

/* ---------------------------------------------------------- *
 * 10. FAQ accordion
 * ---------------------------------------------------------- */
document.querySelectorAll(".faq-item").forEach((item, i)=>{
  const q = item.querySelector(".faq-q");
  const a = item.querySelector(".faq-a");
  a.id = a.id || "faq-a-" + i;
  q.setAttribute("aria-expanded", "false");
  q.setAttribute("aria-controls", a.id);
  const collapse = (o)=>{
    const p = o.querySelector(".faq-a");
    p.style.maxHeight = p.scrollHeight + "px";   // pin current height first
    requestAnimationFrame(()=> p.style.maxHeight = "0px");
    o.classList.remove("open");
    o.querySelector(".faq-q").setAttribute("aria-expanded", "false");
  };
  a.addEventListener("transitionend", ()=>{
    // let open answers reflow freely after the animation
    if(item.classList.contains("open")) a.style.maxHeight = "none";
  });
  q.addEventListener("click", ()=>{
    const open = item.classList.contains("open");
    document.querySelectorAll(".faq-item.open").forEach(collapse);
    if(!open){
      item.classList.add("open");
      q.setAttribute("aria-expanded", "true");
      a.style.maxHeight = a.scrollHeight + "px";
    }
  });
});

/* ---------------------------------------------------------- *
 * 11. Video lightbox — the YouTube player is only injected on
 *    click, so nothing is requested (and no cookies are set)
 *    until a visitor actually chooses to watch.
 * ---------------------------------------------------------- */
const lb = document.querySelector(".lightbox");
if(lb){
  const stage    = lb.querySelector(".lb-inner");
  const fallback = stage.innerHTML;
  let lastTrigger = null;

  const open = (trigger)=>{
    const id = trigger.dataset.video;
    if(id){
      // data-start skips a video's intro; the scrubber still shows the full clip
      const start = parseInt(trigger.dataset.start, 10);
      const f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id +
              "?autoplay=1&rel=0&modestbranding=1&playsinline=1" +
              (start > 0 ? "&start=" + start : "");
      f.title = trigger.getAttribute("aria-label") || "Video";
      f.allow = "accelerometer; autoplay; encrypted-media; picture-in-picture; web-share";
      f.allowFullscreen = true;
      f.setAttribute("style","width:100%;height:100%;border:0;display:block");
      stage.replaceChildren(f);
    }
    lastTrigger = trigger;
    lb.classList.add("open");
    if(lenis) lenis.stop(); else document.documentElement.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  };

  const close = ()=>{
    lb.classList.remove("open");
    if(lenis) lenis.start(); else document.documentElement.style.overflow = "";
    // swapping the iframe out is what actually stops playback
    setTimeout(()=>{ stage.innerHTML = fallback; }, 360);
    if(lastTrigger) lastTrigger.focus();
  };

  document.querySelectorAll("[data-lightbox]").forEach(btn=>{
    btn.addEventListener("click", ()=> open(btn));
    btn.addEventListener("keydown", e=>{
      if(e.key === "Enter" || e.key === " "){ e.preventDefault(); open(btn); }
    });
  });
  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.addEventListener("click", e=>{ if(e.target === lb) close(); });
  addEventListener("keydown", e=>{ if(e.key === "Escape" && lb.classList.contains("open")) close(); });
}

/* ---------------------------------------------------------- *
 * 12. Small-screen menu sheet
 * ---------------------------------------------------------- */
const burger = document.querySelector(".nav-burger");
const sheet  = document.getElementById("mobile-menu");
if(burger && sheet){
  const root  = document.documentElement;
  const scrim = document.querySelector(".menu-scrim");
  const links = [...sheet.querySelectorAll(".mm-links a")];
  const outside = [document.querySelector("main"), document.querySelector("footer")].filter(Boolean);
  let isOpen = false;

  const markCurrent = ()=>{
    const line = innerHeight * .4;
    let current = null;
    links.forEach(a=>{
      const sec = document.querySelector(a.getAttribute("href"));
      if(sec && sec.getBoundingClientRect().top <= line) current = a;
    });
    links.forEach(a=>{
      const on = a === current;
      a.classList.toggle("is-active", on);
      if(on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
  };

  const open = ()=>{
    if(isOpen) return;
    isOpen = true;
    markCurrent();
    root.classList.add("menu-open");
    burger.classList.add("open");
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Close menu");
    outside.forEach(el => el.inert = true);
    if(lenis) lenis.stop(); else root.style.overflow = "hidden";
  };

  const close = ({ restoreFocus = true } = {})=>{
    if(!isOpen) return;
    isOpen = false;
    root.classList.remove("menu-open");
    burger.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
    outside.forEach(el => el.inert = false);
    if(lenis) lenis.start(); else root.style.overflow = "";
    if(restoreFocus) burger.focus({ preventScroll:true });
  };
  closeMenuForNav = ()=> close({ restoreFocus:false });

  burger.addEventListener("click", ()=> isOpen ? close() : open());
  if(scrim) scrim.addEventListener("click", ()=> close());

  addEventListener("keydown", e=>{
    if(!isOpen) return;
    if(e.key === "Escape"){ e.preventDefault(); close(); return; }
    if(e.key !== "Tab") return;
    // keep focus on the X and the sheet while it is open
    const stops = [burger, ...sheet.querySelectorAll("a[href], button")];
    const first = stops[0], last = stops[stops.length - 1];
    if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  });

  matchMedia("(min-width: 941px)").addEventListener("change", ev=>{
    if(ev.matches) close({ restoreFocus:false });
  });
}

/* ---------------------------------------------------------- *
 * 13. Dot-matrix LED art
 *     data-dot="glyph" canvases — draws the glyph as a field
 *     of glowing dots, brighter on card hover.
 * ---------------------------------------------------------- */
const GLYPHS = {
  // each glyph painted on a 30x20 grid via canvas strokes
  compass:(g)=>{ g.arc(15,10,7.2,0,Math.PI*2); g.moveTo(18.5,6.5); g.lineTo(16.4,11.4); g.lineTo(11.5,13.5); g.lineTo(13.6,8.6); g.closePath(); },
  rocket:(g)=>{ g.moveTo(9,16); g.lineTo(15,3.5); g.lineTo(21,16); g.moveTo(11.4,11); g.lineTo(18.6,11); g.moveTo(15,16); g.lineTo(15,18.5); },
  shield:(g)=>{ g.moveTo(15,3); g.lineTo(22,6); g.lineTo(22,11); g.quadraticCurveTo(22,16,15,18.5); g.quadraticCurveTo(8,16,8,11); g.lineTo(8,6); g.closePath(); g.moveTo(12,10.5); g.lineTo(14.4,13); g.lineTo(18.6,8); },
  chat:(g)=>{ g.moveTo(7.5,5); g.lineTo(22.5,5); g.lineTo(22.5,13.5); g.lineTo(13,13.5); g.lineTo(9.5,17); g.lineTo(9.5,13.5); g.lineTo(7.5,13.5); g.closePath(); },
  gear:(g)=>{ g.arc(15,10.5,4.4,0,Math.PI*2); g.moveTo(15,3.4); g.lineTo(15,5.6); g.moveTo(15,15.4); g.lineTo(15,17.6); g.moveTo(8,10.5); g.lineTo(10.2,10.5); g.moveTo(19.8,10.5); g.lineTo(22,10.5); g.moveTo(10.1,5.6); g.lineTo(11.6,7.1); g.moveTo(18.4,13.9); g.lineTo(19.9,15.4); g.moveTo(19.9,5.6); g.lineTo(18.4,7.1); g.moveTo(11.6,13.9); g.lineTo(10.1,15.4); },
  wrench:(g)=>{ g.moveTo(20.5,4.5); g.quadraticCurveTo(23,7,21,9.5); g.quadraticCurveTo(19,11.5,16.5,10.5); g.lineTo(10,17); g.quadraticCurveTo(8.5,18.5,7,17); g.quadraticCurveTo(5.5,15.5,7,14); g.lineTo(13.5,7.5); g.quadraticCurveTo(12.5,5,14.5,3); g.quadraticCurveTo(16.5,1.5,18.5,2.5); g.lineTo(16,5); g.lineTo(19,8); g.closePath(); },
  arrow:(g)=>{ g.moveTo(7,15.5); g.lineTo(13,9.5); g.lineTo(16.5,13); g.lineTo(23,6.5); g.moveTo(18.5,6.5); g.lineTo(23,6.5); g.lineTo(23,11); },
  chart:(g)=>{ g.moveTo(8,17); g.lineTo(8,11); g.moveTo(13,17); g.lineTo(13,7); g.moveTo(18,17); g.lineTo(18,12.5); g.moveTo(23,17); g.lineTo(23,4.5); },
  cap:(g)=>{ g.moveTo(15,4.5); g.lineTo(24,9); g.lineTo(15,13.5); g.lineTo(6,9); g.closePath(); g.moveTo(10.5,11.3); g.lineTo(10.5,15); g.quadraticCurveTo(15,18,19.5,15); g.lineTo(19.5,11.3); },
  headset:(g)=>{ g.moveTo(8.5,14.5); g.lineTo(8.5,10.5); g.quadraticCurveTo(8.5,4,15,4); g.quadraticCurveTo(21.5,4,21.5,10.5); g.lineTo(21.5,14.5); g.moveTo(8.5,11.5); g.lineTo(6.8,12); g.lineTo(6.8,15); g.lineTo(8.5,15.5); g.closePath(); g.moveTo(21.5,11.5); g.lineTo(23.2,12); g.lineTo(23.2,15); g.lineTo(21.5,15.5); g.closePath(); g.moveTo(21.5,15.5); g.quadraticCurveTo(21,18.2,17,18.2); },
  cloud:(g)=>{ g.moveTo(10,15.5); g.quadraticCurveTo(6,15.5,6,12); g.quadraticCurveTo(6,8.8,9.4,8.6); g.quadraticCurveTo(10.4,4.5,15,4.5); g.quadraticCurveTo(19.6,4.5,20.6,8.6); g.quadraticCurveTo(24,8.8,24,12); g.quadraticCurveTo(24,15.5,20,15.5); g.closePath(); },
  doc:(g)=>{ g.moveTo(9.5,3.5); g.lineTo(17.5,3.5); g.lineTo(21,7); g.lineTo(21,17.5); g.lineTo(9.5,17.5); g.closePath(); g.moveTo(12,9); g.lineTo(18.5,9); g.moveTo(12,12); g.lineTo(18.5,12); g.moveTo(12,15); g.lineTo(16,15); },
};

function drawDots(cv, hover){
  const glyph = GLYPHS[cv.dataset.dot];
  if(!glyph) return;
  const W = cv.clientWidth  || 300;
  const H = cv.clientHeight || 160;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext("2d");
  ctx.scale(dpr, dpr);

  // 1) paint glyph on hidden low-res grid
  const gw = 60, gh = 40;
  const off = document.createElement("canvas");
  off.width = gw; off.height = gh;
  const g = off.getContext("2d");
  g.scale(2, 2);
  g.strokeStyle = "#fff"; g.lineWidth = 2.1; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); glyph(g); g.stroke();
  const data = g.getImageData(0, 0, gw, gh).data;

  // 2) rasterise as LED dots
  const cell = Math.min(W / gw, H / gh);
  const ox = (W - cell * gw) / 2, oy = (H - cell * gh) / 2;
  for(let y = 0; y < gh; y++){
    for(let x = 0; x < gw; x++){
      const a = data[(y * gw + x) * 4 + 3] / 255;
      const cxp = ox + x * cell + cell / 2;
      const cyp = oy + y * cell + cell / 2;
      if(a > .12){
        ctx.fillStyle = hover
          ? `rgba(0,43,93,${.4 + a * .6})`
          : `rgba(0,122,185,${.28 + a * .6})`;
        ctx.beginPath(); ctx.arc(cxp, cyp, cell * .32, 0, Math.PI * 2); ctx.fill();
      }else if((x + y) % 2 === 0){
        ctx.fillStyle = "rgba(0,122,185,.09)";
        ctx.beginPath(); ctx.arc(cxp, cyp, cell * .2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

const dotCanvases = [...document.querySelectorAll("canvas[data-dot]")];
dotCanvases.forEach(cv=>{
  requestAnimationFrame(()=> drawDots(cv, false));
  const host = cv.closest(".ind-card");
  if(host){
    host.addEventListener("mouseenter", ()=> drawDots(cv, true));
    host.addEventListener("mouseleave", ()=> drawDots(cv, false));
  }
});
let resizeT;
addEventListener("resize", ()=>{
  clearTimeout(resizeT);
  resizeT = setTimeout(()=> dotCanvases.forEach(cv=> drawDots(cv, false)), 180);
});

/* ---------------------------------------------------------- *
 * 14. Orbit satellites — JS-driven so icons stay upright
 *     (ring circles are rotation-invariant; only sats move)
 * ---------------------------------------------------------- */
const orbits = [];
document.querySelectorAll(".ring").forEach(ring=>{
  const speed = parseFloat(ring.dataset.speed || "4");   // deg per second
  const sats = [...ring.querySelectorAll(".sat")];
  const n = sats.length;
  sats.forEach((sat, i)=>{
    const offset = (360 / n) * i + (parseFloat(ring.dataset.phase) || 0);
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:absolute;inset:0;pointer-events:none;";
    ring.appendChild(wrap);
    wrap.appendChild(sat);
    sat.style.pointerEvents = "auto";
    const inner = sat.firstElementChild;
    if(inner){ inner.style.display = "grid"; inner.style.placeItems = "center"; }
    orbits.push({ wrap, inner, offset, speed });
  });
});
if(orbits.length && !reduced){
  let orbitVisible = false;
  const stage = document.querySelector(".orbit-stage");
  new IntersectionObserver(es=> es.forEach(e=> orbitVisible = e.isIntersecting),
    { rootMargin:"120px" }).observe(stage);
  const t0 = performance.now();
  (function orbitTick(now){
    if(orbitVisible){
      const t = (now - t0) / 1000;
      orbits.forEach(o=>{
        const a = o.offset + o.speed * t;
        o.wrap.style.transform = "rotate(" + a + "deg)";
        if(o.inner) o.inner.style.transform = "rotate(" + (-a) + "deg)";
      });
    }
    requestAnimationFrame(orbitTick);
  })(t0);
}

/* ---------------------------------------------------------- *
 * 15. Event ribbon carousel
 * ---------------------------------------------------------- */
document.querySelectorAll(".events").forEach(sec=>{
  const rail = sec.querySelector(".ev-rail");
  const prev = sec.querySelector('[data-ev="prev"]');
  const next = sec.querySelector('[data-ev="next"]');
  if(!rail || !prev || !next) return;
  const step = ()=>{
    const card = rail.querySelector(".ev-card");
    const gap  = parseFloat(getComputedStyle(rail).gap) || 20;
    return card ? card.getBoundingClientRect().width + gap : rail.clientWidth * .8;
  };
  const sync = ()=>{
    const max = rail.scrollWidth - rail.clientWidth - 2;
    prev.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft >= max;
  };
  prev.addEventListener("click", ()=> rail.scrollBy({left:-step(), behavior:"smooth"}));
  next.addEventListener("click", ()=> rail.scrollBy({left: step(), behavior:"smooth"}));
  rail.addEventListener("scroll", sync, {passive:true});
  addEventListener("resize", sync);
  sync();
});

})();
