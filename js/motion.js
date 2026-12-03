/* CRT Insights v4 — scroll motion layer, after the three references.
 *
 *   statement scrub ....... Renaissance: words light up one by one as you read down
 *   pinned steps .......... Renaissance: sticky process, step list tracks the scroll
 *   photo zoom-out ........ Renaissance "Image Reveal": 1.16 -> 1 as it enters
 *   card tilt-in .......... Daylö: cards rise and straighten from a slight angle
 *   surfaces .............. Daylö: CTA panel and app windows grow 0.9 -> 1
 *   floating chips ........ Daylö: notes around the product drift with the scroll
 *   odometer .............. Renaissance: digits roll into place
 *   expanding columns ..... Labrina: industry photos widen on hover, cycle on their own
 *   nav hide .............. Renaissance: the bar steps aside on the way down
 *
 * Performance: geometry is read once (load, resize, layout change) into plain numbers.
 * The per-frame pass only reads scrollY and writes transform/opacity, and only when a
 * value has actually changed. No filters, no blur, nothing that repaints a large area.
 */
(function(){
"use strict";
var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
var $  = function(s,c){ return (c||document).querySelector(s); };
var $$ = function(s,c){ return [].slice.call((c||document).querySelectorAll(s)); };
var clamp = function(v,a,b){ return v<a?a:(v>b?b:v); };
var vh = innerHeight, sy = scrollY;
var absTop = function(el){ var r = el.getBoundingClientRect(); return r.top + scrollY; };
var desk = matchMedia("(min-width: 901px)");

/* ------------------------------------------------------------ 1. statement scrub */
var statements = $$("[data-scrub]").map(function(el){
  // words keep the accent face they were written in
  var words = [];
  [].slice.call(el.childNodes).forEach(function(n){
    var ac = n.nodeType === 1 && n.classList.contains("ac");
    (n.textContent || "").split(/\s+/).forEach(function(w){ if (w) words.push({ w: w, ac: ac }); });
  });
  el.setAttribute("aria-label", words.map(function(o){ return o.w; }).join(" "));
  el.innerHTML = words.map(function(o){
    var s = '<span class="sw" aria-hidden="true">' + o.w + '</span>';
    return o.ac ? '<em class="ac">' + s + '</em>' : s;
  }).join(" ");
  return { el:el, w:$$(".sw", el), last:[], top:0, h:0 };
});

/* ------------------------------------------------------------ 2. pinned steps */
var pins = $$("[data-pinsteps]").map(function(sec){
  return { sec:sec, track:$(".ps-track",sec), list:$$(".ps-list li",sec), panels:$$(".ps-panel",sec),
           anchors:$$(".ps-anchor",sec), bar:$(".ps-bar i",sec), n:$$(".ps-panel",sec).length,
           top:0, len:1, active:-1, lastBar:-1 };
});

/* ------------------------------------------------------------ 3. photo zoom-out */
var photos = $$(".photo:not(.shot) img").filter(function(im){
  return !im.closest(".pinsteps,.xpand,.member,.icard");
}).map(function(im){ im.style.transition = "none"; return { im:im, fig:im.parentNode, top:0, last:-1 }; });

/* ------------------------------------------------------------ 4. card tilt-in */
var TILT = [-3, 2.2, -1.6, 2.8, -2.2, 1.6];
var cards = [];
$$(".grid").forEach(function(g){
  if (g.closest(".pinsteps,.xpand")) return;
  var kids = [].slice.call(g.children).filter(function(k){ return k.matches(".card,article"); });
  if (kids.length < 3) return;
  var cols = getComputedStyle(g).gridTemplateColumns.split(" ").length || 1;
  kids.forEach(function(k, i){
    k.classList.remove("up");
    cards.push({ el:k, rot:TILT[i % TILT.length], lag:(i % cols) * 70, top:0, last:-1 });
  });
});

/* ------------------------------------------------------------ 5. surfaces */
var surfs = $$("[data-surf]").map(function(el){
  return { el:el, from:parseFloat(el.getAttribute("data-surf")) || .9, top:0, last:-1 };
});

/* ------------------------------------------------------------ 6. floating chips */
var floats = $$("[data-float]").map(function(el){
  var a = el.getAttribute("data-float").split(",");
  return { el:el, k:parseFloat(a[0]) || .05, rot:parseFloat(a[1]) || 0, mid:0, last:"" };
});

/* ------------------------------------------------------------ 6b. swipe rows on a phone
 * The card in focus is full size; its neighbours shrink and fade as they move away, hugging
 * the focused card. Photos drift inside their cards. The row slides in as the page scrolls to
 * it, and nudges once so a reader can see it moves. Only runs while the row is a swipe row. */
var rows = $$(".xp-stage, .pinsteps .ps-right").map(function(row){
  var cards = [].slice.call(row.children).filter(function(c){ return c.matches(".xp, .ps-panel"); });
  return { row:row, cards:cards, imgs:cards.map(function(c){ return c.querySelector("img"); }),
           offs:[], step:1, on:false, top:0, lastIn:-1, hinted:false, touched:false, raf:null,
           track: row.closest("[data-drive]"), driven:false, tTop:0, tLen:1, max:0, lastX:-1 };
});
function flow(r){
  if (!r.on) return;
  var x = r.row.scrollLeft;                      // the only read
  r.cards.forEach(function(c, i){
    var d = (r.offs[i] - x) / r.step;
    var a = Math.min(Math.abs(d), 1);
    c.style.transformOrigin = d > 0 ? "left center" : "right center";
    c.style.transform = "scale(" + (1 - .12 * a).toFixed(3) + ")";
    c.style.opacity = (1 - .5 * a).toFixed(3);
    var im = r.imgs[i];
    if (im) im.style.transform = "translate3d(" + (-d * 28).toFixed(1) + "px,0,0) scale(1.14)";
  });
}
rows.forEach(function(r){
  r.row.addEventListener("scroll", function(){
    if (r.raf) return;
    r.raf = requestAnimationFrame(function(){ r.raf = null; flow(r); });
  }, { passive: true });
  ["touchstart", "pointerdown", "wheel"].forEach(function(ev){
    r.row.addEventListener(ev, function(){ r.touched = true; }, { passive: true });
  });
  if ("IntersectionObserver" in window){
    var hio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (!e.isIntersecting || !r.on || r.driven || r.hinted || r.touched || reduced || r.row.scrollLeft > 4) return;
        r.hinted = true; hio.disconnect();
        setTimeout(function(){
          if (r.touched) return;
          // snapping would cancel a part-way scroll, so it is lifted for the length of the nudge
          r.row.style.scrollSnapType = "none";
          r.row.scrollTo({ left: r.step * .32, behavior: "smooth" });
          setTimeout(function(){
            if (!r.touched) r.row.scrollTo({ left: 0, behavior: "smooth" });
            setTimeout(function(){ r.row.style.scrollSnapType = ""; }, 650);
          }, 620);
        }, 450);
      });
    }, { threshold: .65 });
    hio.observe(r.row);
  }
});

// a dot on a page-driven row scrolls the page to where that card sits in the focus
function driveTo(rowEl, i){
  for (var j = 0; j < rows.length; j++){
    var r = rows[j];
    if (r.row !== rowEl || !r.driven) continue;
    var y = r.tTop + (r.cards.length > 1 ? i / (r.cards.length - 1) : 0) * r.tLen + 2;
    window.scrollTo({ top: y, behavior: "smooth" });
    return true;
  }
  return false;
}

/* ------------------------------------------------------------ geometry, read once */
function measure(){
  vh = innerHeight;
  statements.forEach(function(s){ s.top = absTop(s.el); s.h = s.el.offsetHeight; });
  pins.forEach(function(p){
    p.top = absTop(p.track);
    p.len = Math.max(1, p.track.offsetHeight - vh);
    p.anchors.forEach(function(a){ a.style.top = ""; });
  });
  photos.forEach(function(o){ o.top = absTop(o.fig); });
  cards.forEach(function(o){ o.el.style.transform = ""; o.top = absTop(o.el); o.last = -1; });
  surfs.forEach(function(o){ var t = o.el.style.transform; o.el.style.transform = ""; o.top = absTop(o.el); o.el.style.transform = t; });
  floats.forEach(function(o){ var t = o.el.style.transform; o.el.style.transform = ""; var r = o.el.getBoundingClientRect(); o.mid = r.top + scrollY + r.height/2; o.el.style.transform = t; });
  rows.forEach(function(r){
    r.on = getComputedStyle(r.row).overflowX !== "visible";   // the layout decides, not a width
    if (!r.on){
      r.row.style.transform = "";
      r.cards.forEach(function(c, i){ c.style.transform = ""; c.style.opacity = ""; c.style.transformOrigin = ""; if (r.imgs[i]) r.imgs[i].style.transform = ""; });
      return;
    }
    r.offs = r.cards.map(function(c){ return c.offsetLeft - r.cards[0].offsetLeft; });
    r.step = r.cards.length > 1 ? (r.offs[1] || 1) : 1;
    var pin = r.track && r.row.parentElement && r.row.closest(".xp-pin, .ps-stage");
    r.driven = !!(pin && getComputedStyle(pin).position === "sticky");
    if (r.driven){
      r.tTop = absTop(r.track);
      r.tLen = Math.max(1, r.track.offsetHeight - vh);
      r.max = Math.min(r.offs[r.offs.length - 1], r.row.scrollWidth - r.row.clientWidth);
      r.lastX = -1;
    }
    var t = r.row.style.transform; r.row.style.transform = ""; r.top = absTop(r.row); r.row.style.transform = t;
    r.lastIn = -1;
    flow(r);
  });
}

/* ------------------------------------------------------------ per frame: writes only */
function paint(){
  var y = sy;

  statements.forEach(function(s){
    // lights from when the paragraph is 15% up the screen until its end reaches 45% from the top
    var p = clamp((y + vh*0.85 - s.top) / (s.h + vh*0.4), 0, 1);
    var lit = p * s.w.length * 1.08;
    for (var i = 0; i < s.w.length; i++){
      var o = Math.round((0.14 + 0.86 * clamp(lit - i, 0, 1)) * 50) / 50;
      if (s.last[i] !== o){ s.last[i] = o; s.w[i].style.opacity = o; }
    }
  });

  if (desk.matches) pins.forEach(function(p){
    var prog = clamp((y - p.top) / p.len, 0, 1);
    var act = Math.min(p.n - 1, Math.floor(prog * p.n));
    if (act !== p.active){
      p.active = act;
      p.panels.forEach(function(el, i){
        el.classList.toggle("on", i === act);
        el.classList.toggle("past", i < act);
      });
      p.list.forEach(function(li, i){
        li.classList.toggle("on", i === act);
        li.classList.toggle("done", i < act);
      });
    }
    var b = Math.round(prog * 1000) / 1000;
    if (p.bar && b !== p.lastBar){ p.lastBar = b; p.bar.style.transform = "scaleX(" + b + ")"; }
  });

  photos.forEach(function(o){
    var p = clamp((y + vh - o.top) / (vh * 0.85), 0, 1);
    var s = Math.round((1.16 - 0.16 * p) * 1000) / 1000;
    if (s !== o.last){ o.last = s; o.im.style.scale = s; }
  });

  cards.forEach(function(o){
    var p = clamp((y + vh - o.top - 40 - o.lag) / (vh * 0.5), 0, 1);
    p = Math.round(p * 100) / 100;
    if (p === o.last) return;
    o.last = p;
    if (p >= 1){ o.el.style.transform = ""; o.el.style.opacity = ""; o.el.classList.remove("tilting"); return; }
    if (!o.tilt){ o.tilt = true; o.el.classList.add("tilting"); }
    if (p < 1 && !o.el.classList.contains("tilting")) o.el.classList.add("tilting");
    var e = 1 - Math.pow(1 - p, 3);
    o.el.style.opacity = clamp(p * 1.7, 0, 1);
    o.el.style.transform = "translate3d(0," + (80 * (1 - e)).toFixed(1) + "px,0) rotate(" + (o.rot * (1 - e)).toFixed(2) + "deg)";
  });

  surfs.forEach(function(o){
    var p = clamp((y + vh - o.top) / (vh * 0.9), 0, 1);
    p = Math.round(p * 200) / 200;
    if (p === o.last) return;
    o.last = p;
    var e = 1 - Math.pow(1 - p, 2);
    o.el.style.transform = p >= 1 ? "" : "translate3d(0," + (60 * (1 - e)).toFixed(1) + "px,0) scale(" + (o.from + (1 - o.from) * e).toFixed(4) + ")";
  });

  rows.forEach(function(r){
    if (!r.on || !r.driven) return;
    // the page scroll walks the cards sideways; it lingers on each card and moves between them
    var p = clamp((y - r.tTop) / r.tLen, 0, 1) * (r.cards.length - 1);
    var k = Math.floor(p), t = p - k;
    var e = k + (0.5 - 0.5 * Math.cos(Math.PI * clamp((t - .12) / .76, 0, 1)));
    var x = Math.round(Math.min(r.max, e * r.step));
    if (x !== r.lastX){ r.lastX = x; r.row.scrollLeft = x; }
  });

  rows.forEach(function(r){
    if (!r.on || r.driven) return;
    // the row glides in from the side as the page scrolls up to it
    var p = clamp((y + vh - r.top) / (vh * .75), 0, 1);
    p = Math.round(p * 100) / 100;
    if (p === r.lastIn) return;
    r.lastIn = p;
    var e = 1 - Math.pow(1 - p, 3);
    r.row.style.transform = p >= 1 ? "" : "translate3d(" + (90 * (1 - e)).toFixed(1) + "px,0,0)";
  });

  floats.forEach(function(o){
    var d = (o.mid - (y + vh / 2));
    var t = "translate3d(0," + (d * o.k).toFixed(1) + "px,0) rotate(" + (o.rot + d * o.k * 0.04).toFixed(2) + "deg)";
    if (t !== o.last){ o.last = t; o.el.style.transform = t; }
  });
}

/* ------------------------------------------------------------ 7. odometer */
$$("[data-odo]").forEach(function(el){
  var txt = el.getAttribute("data-odo");
  el.setAttribute("aria-label", txt);
  el.innerHTML = txt.split("").map(function(ch, i){
    if (!/[0-9]/.test(ch)) return '<span class="odo-ch" aria-hidden="true">' + ch + '</span>';
    var strip = ""; for (var d = 0; d <= 9; d++) strip += "<i>" + d + "</i>";
    // two full turns before landing, so short numbers still roll
    for (var d2 = 0; d2 <= 9; d2++) strip += "<i>" + d2 + "</i>";
    return '<span class="odo-d" aria-hidden="true" style="--to:' + (10 + parseInt(ch, 10)) + ';--k:' + i + '"><span class="odo-s">' + strip + '</span></span>';
  }).join("");
  if (reduced || !("IntersectionObserver" in window)) { el.classList.add("go"); return; }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ el.classList.add("go"); io.disconnect(); } });
  }, { threshold: .6 });
  io.observe(el);
});

/* ------------------------------------------------------------ 8. expanding columns */
$$("[data-xpand]").forEach(function(box){
  var tabs = $$(".xp-tab", box), cols = $$(".xp", box), caps = $$(".xp-cap .xp-c", box);
  var stage = $(".xp-stage", box), dots = $$(".xp-dots button", box);
  var cur = 0, timer = null, hovering = false, seen = false;
  function show(i){
    cur = i;
    [tabs, cols, caps].forEach(function(set){ set.forEach(function(el, j){ el.classList.toggle("on", j === i); }); });
  }
  function auto(){
    clearInterval(timer);
    if (reduced) return;
    // cycles on its own only on a desktop; on a phone the reader swipes
    timer = setInterval(function(){ if (!hovering && seen && desk.matches) show((cur + 1) % cols.length); }, 3400);
  }
  // phone: dots follow the swipe, and a dot jumps to its card
  function dotsOn(i){ dots.forEach(function(d, j){ d.classList.toggle("on", j === i); }); }
  if (stage && dots.length){
    var st = null;
    stage.addEventListener("scroll", function(){
      if (st) return;
      st = requestAnimationFrame(function(){
        st = null;
        var step = cols.length > 1 ? (cols[1].offsetLeft - cols[0].offsetLeft) : 1;
        dotsOn(Math.max(0, Math.min(cols.length - 1, Math.round(stage.scrollLeft / step))));
      });
    }, { passive: true });
    dots.forEach(function(d, i){
      d.addEventListener("click", function(){ driveTo(stage, i) || stage.scrollTo({ left: cols[i].offsetLeft - cols[0].offsetLeft, behavior: "smooth" }); });
    });
    dotsOn(0);
  }
  tabs.forEach(function(t, i){ t.addEventListener("mouseenter", function(){ show(i); }); t.addEventListener("focus", function(){ show(i); }); });
  cols.forEach(function(c, i){ c.addEventListener("mouseenter", function(){ show(i); }); });
  box.addEventListener("mouseenter", function(){ hovering = true; });
  box.addEventListener("mouseleave", function(){ hovering = false; });
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(es){ seen = es[0].isIntersecting; }, { threshold: .3 }).observe(box);
  } else seen = true;
  show(0); auto();
});

/* ------------------------------------------------------------ 8b. pinned steps on a phone: swipe */
pins.forEach(function(p){
  var row = $(".ps-right", p.sec), dots = $$(".ps-dots button", p.sec);
  if (!row || !dots.length) return;
  function step(){ return p.panels.length > 1 ? (p.panels[1].offsetLeft - p.panels[0].offsetLeft) : 1; }
  function on(i){ dots.forEach(function(d, j){ d.classList.toggle("on", j === i); }); }
  var t = null;
  row.addEventListener("scroll", function(){
    if (t) return;
    t = requestAnimationFrame(function(){ t = null; on(Math.max(0, Math.min(p.n - 1, Math.round(row.scrollLeft / step())))); });
  }, { passive: true });
  dots.forEach(function(d, i){ d.addEventListener("click", function(){ driveTo(row, i) || row.scrollTo({ left: i * step(), behavior: "smooth" }); }); });
  on(0);
  p.goTo = function(i, smooth){ if (driveTo(row, i)) return; row.scrollTo({ left: i * step(), behavior: smooth ? "smooth" : "auto" }); on(i); };
});
// a menu link such as services.html#migration opens the right card on a phone
function openAnchor(id, smooth){
  if (desk.matches || !id) return;
  var a = document.getElementById(id);
  if (!a || !a.classList.contains("ps-anchor")) return;
  var i = parseInt(a.style.getPropertyValue("--i"), 10) || 0;
  pins.forEach(function(p){ if (p.sec.contains(a) && p.goTo) setTimeout(function(){ p.goTo(i, smooth); }, 60); });
}
document.addEventListener("click", function(e){
  var l = e.target.closest('a[href*="#"]'); if (!l) return;
  var h = l.getAttribute("href"), id = h.slice(h.indexOf("#") + 1);
  var samePage = h.charAt(0) === "#" || h.split("#")[0] === location.pathname.split("/").pop();
  if (samePage) openAnchor(id, true);
});
addEventListener("load", function(){ if (location.hash) openAnchor(location.hash.slice(1), false); });
addEventListener("hashchange", function(){ openAnchor(location.hash.slice(1), true); });

/* ------------------------------------------------------------ 9. nav steps aside */
var nav = $("#nav"), lastY = scrollY;
function navTick(y){
  if (!nav) return;
  if (nav.classList.contains("mega-open") || nav.classList.contains("open")) { nav.classList.remove("nav-hide"); lastY = y; return; }
  if (y < 140) nav.classList.remove("nav-hide");
  else if (y - lastY > 8) nav.classList.add("nav-hide");
  else if (lastY - y > 8) nav.classList.remove("nav-hide");
  if (Math.abs(y - lastY) > 8) lastY = y;
}

/* ------------------------------------------------------------ run */
if (reduced){
  statements.forEach(function(s){ s.w.forEach(function(w){ w.style.opacity = 1; }); });
  pins.forEach(function(p){ p.sec.classList.add("ps-static"); });
  return;
}
var ticking = false;
function frame(){ ticking = false; sy = scrollY; paint(); navTick(sy); }
function onScroll(){ if (!ticking){ ticking = true; requestAnimationFrame(frame); } }
var mt = null;
function remeasure(){ clearTimeout(mt); mt = setTimeout(function(){ measure(); paint(); }, 120); }

measure(); paint();
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", remeasure);
addEventListener("load", function(){ measure(); paint(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ measure(); paint(); });
if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(document.body);
desk.addEventListener("change", function(){
  pins.forEach(function(p){ p.active = -1; p.panels.forEach(function(el){ el.classList.remove("on","past"); }); });
  remeasure();
});
})();
