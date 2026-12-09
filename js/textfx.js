/* CRT Insights — how every piece of text arrives.
 *
 *   titles (h1, h2) ...... the Esteem wipe: a bar crosses each line and leaves the words behind
 *                          it. Lines are found automatically and re-found on resize. The cover
 *                          that hides the rest of the line takes the colour of whatever the title
 *                          sits on, so it works on white, tinted and navy panels alike.
 *   small labels ......... typed out letter by letter, with a caret that blinks while it types
 *   paragraphs, lists,
 *   card titles .......... word by word, each word rising a little as it fades in
 *   buttons, links, rows . the whole element rises and fades in
 *
 * Shared by the 14 inner pages and the homepage. A page can pass, before this loads:
 *   window.TXFX = { skip: ".hero", keepRv: true }
 * Opacity and transform only: no filters, no permanent will-change, so long pages stay smooth.
 */
(function(){
"use strict";
var cfg = window.TXFX || {};
var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
var hasIO = "IntersectionObserver" in window;

/* ------------------------------------------------------------------ styles */
var E_OUT = "cubic-bezier(.22,1,.36,1)", E_STD = "cubic-bezier(.2,0,.2,1)", E_WIPE = "cubic-bezier(.76,0,.24,1)";
var css = document.createElement("style");
css.textContent = [
  /* titles: hidden until their lines are built (fonts must be in for the line breaks to be right) */
  "html.js .tw-wait{visibility:hidden}",
  ".tw-h{display:flex;flex-direction:column;align-items:flex-start}",
  ".tw-h.tw-center{align-items:center}",
  ".te-line{position:relative;display:block;max-width:100%;overflow:hidden;padding:0 .12em .16em 0;margin-bottom:-.16em}",
  ".te-text{position:relative;z-index:1;display:block}",
  ".te-line .te-b1{position:absolute;inset:0;z-index:2;transform:translateX(-101%);background:var(--te-bar1,#007AB9)}",
  ".te-line .te-b1::after{content:'';position:absolute;left:100%;top:0;width:400%;height:100%;background:var(--te-bar2,#fff)}",
  ".tw-h.te-done .te-b1{display:none}",
  /* typed labels */
  ".tt-c{opacity:0}",
  ".tt-on .tt-c{opacity:1;transition:opacity .01s linear;transition-delay:calc(var(--c) * var(--cs,22ms) + var(--txd,0ms))}",
  ".tt-car{display:inline-block;width:.08em;height:1em;margin-left:.08em;vertical-align:-.12em;background:currentColor;opacity:0}",
  ".tt-on .tt-car{animation:ttblink .55s steps(1) var(--txd,0ms) 3 both}",
  "@keyframes ttblink{0%{opacity:1}50%{opacity:0}100%{opacity:0}}",
  /* word by word */
  ".ww{display:inline-block;opacity:0;transform:translate3d(0,.42em,0)}",
  ".tx-on .ww{opacity:1;transform:none;transition:opacity .66s " + E_STD + ",transform .78s " + E_OUT + ";transition-delay:calc(var(--w) * 20ms + var(--txd,0ms))}",
  /* whole element */
  "html.js .tf{opacity:0;transform:translate3d(0,22px,0)}",
  "html.js .tf.tx-on{opacity:1;transform:none;transition:opacity .72s " + E_STD + ",transform .85s " + E_OUT + ";transition-delay:var(--txd,0ms)}",
  /* pinned steps on a desktop: their words replay each time the step comes up */
  "@media (min-width:901px){",
  "  .ps-panel .ww{opacity:0;transform:translate3d(0,.42em,0);transition:none}",
  "  .ps-panel.on .ww{opacity:1;transform:none;transition:opacity .9s " + E_STD + ",transform 1.05s " + E_OUT + ";transition-delay:calc(var(--w) * 30ms + var(--txd,0ms) + 200ms)}",
  "  html.js .ps-panel .tf{opacity:0;transform:translate3d(0,16px,0);transition:none}",
  "  html.js .ps-panel.on .tf{opacity:1;transform:none;transition:opacity .9s " + E_STD + ",transform 1.05s " + E_OUT + ";transition-delay:calc(var(--txd,0ms) + 200ms)}",
  "}"
].join("\n");
document.head.appendChild(css);

if (reduced || !hasIO) return;   // everything stays as written, nothing is hidden

/* ------------------------------------------------------------------ what gets which entrance */
var SKIP = [".nav",".mega",".mnav",".statement",".xp-cap",".xp-tabs",".ps-list",".chip",".appwin-nav",
            ".odo b",".swipe-dots",".xp-dots","[aria-hidden='true']",".reveal",".rvb",".tw-h",
            cfg.skip || null].filter(Boolean).join(",");
var TITLE = "main h1, main h2";
var LABEL = "main .eyebrow, main .card-n, main .tag > span";
var SUB = "main .lede, main .sec-head > p, main .head > p";
var WORDS = "main p, main li, main blockquote, main figcaption, main h3, main h4, main div.h3, main .member b, footer h4, footer .foot-top > div > p";
var WHOLE = "main label, main .tlink, main .btn, main .feat, main .odo-l, main .doc-top, main .doc-rows > div, main .doc-meter, " +
            "main .doc-plan > div, main .doc-track, main .member span, footer a, footer .foot-bot > span";

function skip(el){ return !!el.closest(SKIP) || (!cfg.keepRv && !!el.closest(".rv")); }

/* the parent block decides the stagger: the nth element entering in the same block waits n steps */
var nth = new Map();
function stagger(el, step, cap){
  var p = el.parentElement, n = nth.get(p) || 0;
  nth.set(p, n + 1);
  el.style.setProperty("--txd", Math.min(n, cap) * step + "ms");
}
function esc(s){ return s.replace(/&/g,"&amp;").replace(/</g,"&lt;"); }

/* ------------------------------------------------------------------ titles: the wipe */
var titles = [];
document.querySelectorAll(TITLE).forEach(function(h){
  if (h.closest(SKIP) || h.closest(".hero") || h.closest(".ps-panel")) return;
  if (!h.textContent.trim()) return;
  h._src = h.innerHTML;
  h.classList.add("tw-wait");
  titles.push(h);
});

function surface(el){
  // the colour the title sits on, so the cover matches it exactly
  for (var p = el; p && p !== document.documentElement; p = p.parentElement){
    var b = getComputedStyle(p).backgroundColor;
    if (b && b !== "transparent" && !/rgba\(0, 0, 0, 0\)/.test(b)) return b;
  }
  return getComputedStyle(document.body).backgroundColor || "#fff";
}
function isDark(rgb){
  var m = rgb.match(/\d+(\.\d+)?/g); if (!m) return false;
  return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 110;
}
function tokens(h){
  // words with their styling kept: plain words, and words inside an accent (<em class="ac">)
  var box = document.createElement("div"); box.innerHTML = h._src;
  var out = [];
  (function walk(node, ac){
    [].slice.call(node.childNodes).forEach(function(n){
      if (n.nodeType === 3){
        n.textContent.split(/(\s+)/).forEach(function(w){ if (w && !/^\s+$/.test(w)) out.push({ w: w, ac: ac }); });
      } else if (n.nodeType === 1){
        if (n.tagName === "BR") out.push({ br: true });
        else walk(n, ac || n.classList.contains("ac"));
      }
    });
  })(box, false);
  return out;
}
function wordHTML(t){ return t.ac ? '<em class="ac">' + esc(t.w) + "</em>" : esc(t.w); }
function lineHTML(l){
  // neighbouring accent words share one <em> so the italic reads as one phrase
  var out = "", inAc = false;
  l.forEach(function(t, i){
    if (t.ac && !inAc){ out += (i ? " " : "") + '<em class="ac">'; inAc = true; }
    else if (!t.ac && inAc){ out += "</em> "; inAc = false; }
    else if (i) out += " ";
    out += esc(t.w);
  });
  return out + (inAc ? "</em>" : "");
}

function buildTitle(h){
  var toks = tokens(h);
  h.classList.remove("tw-h", "te-done", "tw-center");
  // 1. lay the words out in the title's own flow and read where each line starts. A short
  //    accent phrase (two words) is held together so its italic never splits across lines.
  var acRun = {};
  toks.forEach(function(t, i){
    if (!t.ac || (i && toks[i - 1].ac)) return;
    var j = i; while (j < toks.length && toks[j].ac) j++;
    if (j - i <= 2) for (var k = i; k < j; k++) acRun[k] = i;
  });
  var parts = [];
  toks.forEach(function(t, i){
    if (t.br){ parts.push("<br>"); return; }
    var held = acRun[i] !== undefined, first = held && acRun[i] === i, last = held && acRun[i + 1] !== acRun[i];
    parts.push((first ? '<span style="white-space:nowrap">' : "") + '<span class="tw-m" data-i="' + i + '">' + wordHTML(t) + "</span>" + (last ? "</span>" : ""));
  });
  h.innerHTML = parts.join(" ");
  var lines = [], cur = [], lastTop = null;
  toks.forEach(function(t, i){
    if (t.br){ if (cur.length) lines.push(cur); cur = []; lastTop = null; return; }
    var top = h.querySelector('[data-i="' + i + '"]').offsetTop;
    if (lastTop !== null && top > lastTop + 4){ lines.push(cur); cur = []; }
    cur.push(t); lastTop = top;
  });
  if (cur.length) lines.push(cur);
  // 2. rebuild as one bar per line
  var bg = surface(h.parentElement);
  h.style.setProperty("--te-bar2", bg);
  h.style.setProperty("--te-bar1", isDark(bg) ? "#6CC6F0" : "#007AB9");
  var center = getComputedStyle(h).textAlign === "center";
  h.innerHTML = lines.map(function(l){
    return '<span class="te-line"><span class="te-text">' + lineHTML(l) + '</span><i class="te-b1" aria-hidden="true"></i></span>';
  }).join("");
  h.setAttribute("aria-label", toks.filter(function(t){ return !t.br; }).map(function(t){ return t.w; }).join(" "));
  if (center) h.classList.add("tw-center");
  h.classList.add("tw-h");
  h.classList.remove("tw-wait");
  h._w = h.parentElement.clientWidth;
  return [].slice.call(h.querySelectorAll(".te-line"));
}

var tio = new IntersectionObserver(function(es){
  es.forEach(function(e){ if (e.isIntersecting){ tio.unobserve(e.target); wipe(e.target); } });
}, { threshold: .4, rootMargin: "0px 0px -8% 0px" });

function wipe(line){
  var h = line.closest(".tw-h"); if (!h || h._done || line._wiped) return;
  line._wiped = true;
  // the label above types first; the bar leaves as its last letter lands
  if (h._label && pending.has(h._label)){ reveal(h._label); h._leadUntil = performance.now() + h._label._dur; }
  var lead = Math.max(0, (h._leadUntil || 0) - performance.now());
  if (h._sub && pending.has(h._sub) && !h._subQueued){
    h._subQueued = true;
    var sb = h._sub;
    setTimeout(function(){ reveal(sb); }, lead + 380);
  }
  var i = [].indexOf.call(h.querySelectorAll(".te-line"), line);
  var a = line.querySelector(".te-b1").animate(
    [{ transform: "translateX(-101%)" }, { transform: "translateX(101%)" }],
    { duration: 600, delay: lead + i * 70, easing: E_WIPE, fill: "forwards" });
  h._running = (h._running || 0) + 1;
  a.onfinish = function(){
    h._running--;
    if (!h._running && [].every.call(h.querySelectorAll(".te-line"), function(l){ return l._wiped; })){
      h._done = true; h.classList.add("te-done");
    }
  };
}

var started = false;
function go(){
  if (started) return; started = true;
  titles.forEach(function(h){ buildTitle(h).forEach(function(l){ tio.observe(l); }); });
}
// line breaks depend on the fonts, so wait for them (but never longer than 1.5s)
if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
setTimeout(go, 1500);

// a new width can move the line breaks: rebuild, keeping whatever has already been revealed
var rt = null;
addEventListener("resize", function(){
  clearTimeout(rt);
  rt = setTimeout(function(){
    if (!started) return;
    titles.forEach(function(h){
      if (h.parentElement.clientWidth === h._w || h._running) return;
      var lines = buildTitle(h);
      if (h._done){ h.classList.add("te-done"); return; }
      lines.forEach(function(l){ tio.observe(l); });
    });
  }, 200);
});

/* ------------------------------------------------------------------ everything else */
var pending = new Set();

function splitWords(el){
  // every word in its own span, with links, bold and accents left in place around them
  var w = 0;
  (function walk(node){
    [].slice.call(node.childNodes).forEach(function(n){
      if (n.nodeType === 3){
        var parts = n.textContent.split(/(\s+)/);
        if (!n.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        parts.forEach(function(p){
          if (!p) return;
          if (/^\s+$/.test(p)){ frag.appendChild(document.createTextNode(p)); return; }
          var s = document.createElement("span");
          s.className = "ww"; s.textContent = p; s.style.setProperty("--w", Math.min(w++, 46));
          frag.appendChild(s);
        });
        // in a flex or grid box every span would become its own item: no wrapping, gaps between words.
        // keep the run of words together in one span, as the text was one item before
        if (/flex|grid/.test(getComputedStyle(n.parentNode).display)){
          var run = document.createElement("span"); run.className = "ww-run"; run.appendChild(frag); frag = run;
        }
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1 && !/^(svg|SVG|IMG|INPUT|TEXTAREA|SELECT|BUTTON)$/.test(n.tagName)){
        walk(n);
      }
    });
  })(el);
}
function typeLabel(el){
  var text = el.textContent.replace(/\s+/g, " ").trim();
  el.setAttribute("aria-label", text);
  el.innerHTML = text.split("").map(function(ch, i){
    return ch === " " ? " " : '<span class="tt-c" aria-hidden="true" style="--c:' + i + '">' + esc(ch) + "</span>";
  }).join("") + '<span class="tt-car" aria-hidden="true"></span>';
}

// the title a label introduces: the label is its previous sibling (or its pill is)
function titleAfter(el){
  var n = el.nextElementSibling || (el.parentElement && el.parentElement.classList.contains("tag") && el.parentElement.nextElementSibling);
  return (n && titles.indexOf(n) > -1) ? n : null;
}

// the title a subtitle belongs to: the title is its previous sibling
function titleBefore(el){
  var n = el.previousElementSibling;
  return (n && titles.indexOf(n) > -1) ? n : null;
}

function claim(el, kind){
  if (el.closest(".tx-pick")) return;                 // its block is already entering as a whole
  el.classList.remove("up", "in");                    // a block fade it used to have yields to this
  el.classList.add("tx-pick");
  if (kind === "label"){
    typeLabel(el);
    var t = titleAfter(el);
    if (t){
      // types the moment its title comes into view; the title's wipe waits for the last letter
      el._coupled = true; t._label = el;
      el.style.setProperty("--txd", "0ms");
      el._dur = el.querySelectorAll(".tt-c").length * 22 + 90;
    } else stagger(el, 100, 3);
  }
  else if (kind === "sub"){
    if (el.children.length){ kind = "words"; stagger(el, 100, 5); splitWords(el); }   // links inside: words instead
    else {
      typeLabel(el);
      el.style.setProperty("--cs", "9ms");
      var tb = titleBefore(el);
      if (tb){ el._coupled = true; tb._sub = el; el.style.setProperty("--txd", "0ms"); }
      else stagger(el, 100, 3);
      kind = "label";
    }
  }
  else if (kind === "words"){ stagger(el, 100, 5); splitWords(el); }
  else { stagger(el, 85, 6); el.classList.add("tf"); }
  el._kind = kind;
  pending.add(el);
}
[[LABEL, "label"], [SUB, "sub"], [WORDS, "words"], [WHOLE, "whole"]].forEach(function(pair){
  document.querySelectorAll(pair[0]).forEach(function(el){
    if (skip(el)) return;
    if (!el.textContent.trim()) return;
    claim(el, pair[1]);
  });
});

function reveal(el){
  if (!pending.has(el)) return;
  pending.delete(el); io.unobserve(el);
  el.classList.add(el._kind === "label" ? "tt-on" : "tx-on");
  if (el._kind === "whole" && !el.closest(".ps-panel")){
    // hand a button or link back to its own hover styles once it has arrived
    var d = parseFloat(el.style.getPropertyValue("--txd")) || 0;
    setTimeout(function(){ el.classList.remove("tf", "tx-on"); }, d + 1000);
  }
}
var io = new IntersectionObserver(function(es){
  es.forEach(function(e){ if (e.isIntersecting) reveal(e.target); });
}, { threshold: 0, rootMargin: "0px 0px -10% 0px" });
pending.forEach(function(el){ if (!el._coupled) io.observe(el); });

// the last lines of a page can never cross the trigger line, because the page stops scrolling
// first; at the bottom, anything still waiting on screen comes in
var tick = null;
function atBottom(){
  tick = null;
  if (window.scrollY + innerHeight < document.documentElement.scrollHeight - 6) return;
  pending.forEach(function(el){
    var r = el.getBoundingClientRect();
    if (r.height && r.top < innerHeight && r.bottom > 0) reveal(el);
  });
  titles.forEach(function(h){
    h.querySelectorAll(".te-line").forEach(function(l){
      if (l._wiped) return;
      var r = l.getBoundingClientRect();
      if (r.height && r.top < innerHeight && r.bottom > 0){ tio.unobserve(l); wipe(l); }
    });
  });
}
addEventListener("scroll", function(){ if (!tick) tick = requestAnimationFrame(atBottom); }, { passive: true });
addEventListener("load", atBottom);
})();
