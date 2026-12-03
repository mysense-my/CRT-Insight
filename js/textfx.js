/* CRT Insights — every piece of text enters as it reaches the screen.
 *
 * Headings, paragraphs, list items, labels, links, buttons, the rows inside the demo screens
 * and the footer all rise and fade in, staggered within their block. Anything that already has
 * its own entrance (word-split headings, block fades, the statement scrub, the homepage hero) is
 * left alone so nothing animates twice.
 *
 * Used by the 14 inner pages and the homepage. A page can pass extra skips before this loads:
 *   window.TXFX = { skip: ".hero", keepRv: true }
 *
 * Cost: one IntersectionObserver, CSS transitions on opacity and transform only, and the
 * helper classes are removed once an element has arrived, so hover styles work as before.
 */
(function(){
"use strict";
if (!("IntersectionObserver" in window)) return;
if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

var cfg = window.TXFX || {};

var css = document.createElement("style");
css.textContent =
  "html.js .tx{opacity:0;transform:translate3d(0,18px,0)}" +
  "html.js .tx.tx-on{opacity:1;transform:none;transition:opacity .75s cubic-bezier(.2,0,.2,1),transform .95s cubic-bezier(.22,1,.36,1);transition-delay:var(--txd,0ms)}" +
  "@media (min-width:901px){" +
    "html.js .ps-panel .tx{opacity:0;transform:translate3d(0,14px,0);transition:none}" +
    "html.js .ps-panel.on .tx{opacity:1;transform:none;transition:opacity .6s cubic-bezier(.2,0,.2,1),transform .85s cubic-bezier(.22,1,.36,1);transition-delay:calc(var(--txd,0ms) + 160ms)}" +
  "}";
document.head.appendChild(css);

var TEXT = [
  "main h1","main h2","main h3","main h4","main p","main li","main blockquote","main figcaption","main label",
  "main .eyebrow","main .card-n","main .tlink","main .btn","main .feat","main .odo-l",
  "main .doc-top","main .doc-rows > div","main .doc-meter","main .doc-plan > div","main .doc-track",
  "main .member b","main .member span",
  "footer h4","footer a","footer p","footer .foot-bot > span"
].join(",");

var SKIP = [
  ".nav",".mega",".mnav",".rvb",".reveal",".statement",".up",".xp-cap",".xp-tabs",".ps-list",
  ".chip",".appwin-nav",".odo b",".swipe-dots",".xp-dots","[aria-hidden='true']","[hidden]",
  cfg.keepRv ? null : ".rv",
  cfg.skip || null
].filter(Boolean).join(",");

var picked = [];
document.querySelectorAll(TEXT).forEach(function(el){
  if (el.closest(SKIP)) return;
  if (el.parentElement && el.parentElement.closest(".tx")) return;   // its block already enters
  if (!el.textContent.trim() && !el.querySelector("img,svg")) return;
  picked.push(el);
});

// stagger within each block: the nth text in the same parent waits n steps (capped)
var count = new Map();
picked.forEach(function(el){
  var p = el.parentElement, n = count.get(p) || 0;
  count.set(p, n + 1);
  el.style.setProperty("--txd", Math.min(n, 6) * 70 + "ms");
  el.classList.add("tx");
});

function settle(el){
  // once it has arrived, hand the element back to its own styles (hover, transitions)
  var d = parseFloat(el.style.getPropertyValue("--txd")) || 0;
  setTimeout(function(){ el.classList.remove("tx", "tx-on"); el.style.removeProperty("--txd"); }, d + 1100);
}

var io = new IntersectionObserver(function(es){
  es.forEach(function(e){
    if (!e.isIntersecting) return;
    reveal(e.target);   // pinned steps keep their classes so they can replay (see reveal)
  });
}, { threshold: 0, rootMargin: "0px 0px -6% 0px" });

// on a desktop the pinned steps' text replays each time its step comes up (the CSS above wins
// there); on a phone the same elements simply enter like everything else
var pending = new Set(picked);
picked.forEach(function(el){ io.observe(el); });

// the last lines of a page (the footer's legal row) can never cross the trigger line, because
// the page stops scrolling first; at the bottom, anything still waiting on screen comes in
function reveal(el){ if (!pending.has(el)) return; pending.delete(el); io.unobserve(el); el.classList.add("tx-on"); if (!el.closest(".ps-panel")) settle(el); }
var tick = null;
function atBottom(){
  tick = null;
  if (window.scrollY + innerHeight < document.documentElement.scrollHeight - 6) return;
  pending.forEach(function(el){
    var r = el.getBoundingClientRect();
    if (r.height && r.top < innerHeight && r.bottom > 0) reveal(el);
  });
}
addEventListener("scroll", function(){ if (!tick) tick = requestAnimationFrame(atBottom); }, { passive: true });
addEventListener("load", atBottom);
})();
