/* Read more on long customer quotes (homepage stories and the Customers page).
   A quote shows its first lines. Read more eases the rest open; anything else the reader does
   (a tap or click elsewhere, moving focus, Escape, swiping the row, scrolling the card out of view)
   closes it again. The homepage row stands still while a quote is open. */
(function(){
  var all = [].slice.call(document.querySelectorAll(".rm"));
  if(!all.length) return;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var openRm = null, rowX = 0, idle = 0, lastW = innerWidth;
  function smooth(){ return (typeof lenis !== "undefined" && lenis) ? lenis : null; }

  function card(rm){ return rm.closest("article") || rm; }
  function lineH(rm){ var p = rm._b.querySelector("p") || rm._b; return parseFloat(getComputedStyle(p).lineHeight) || 26; }
  function limit(rm){ return Math.round(lineH(rm) * (+rm.getAttribute("data-lines") || 6)); }
  function label(rm, text){
    var s = rm._btn.firstElementChild;
    if(reduced || s.textContent === text){ s.textContent = text; return; }
    s.classList.add("swap");
    setTimeout(function(){ s.textContent = text; s.classList.remove("swap"); }, 140);
  }
  function hold(rm, on){ var t = rm.closest(".story-ticker"); if(t) t.classList.toggle("rm-hold", on); }

  /* keep one point of the page still while a card above it changes height */
  function shiftBy(dy){
    var y = Math.max(0, scrollY + dy), l = smooth();
    if(l) l.scrollTo(y, { immediate:true, force:true }); else scrollTo(0, y);
  }
  function pin(getY){
    var html = document.documentElement, y0 = getY();
    html.style.overflowAnchor = "none";
    function fix(){ var d = getY() - y0; if(Math.abs(d) >= .5) shiftBy(d); }
    return {
      now: function(){ fix(); requestAnimationFrame(function(){ html.style.overflowAnchor = ""; }); },
      over: function(ms){
        var t0 = performance.now();
        (function f(t){ fix(); if(t - t0 < ms) requestAnimationFrame(f); else html.style.overflowAnchor = ""; })(t0);
      }
    };
  }

  function open(rm){
    if(openRm && openRm !== rm){
      var a = openRm, at = card(a).getBoundingClientRect().top, bt = card(rm).getBoundingClientRect().top;
      close(a, { anchor: at < bt - 1 ? card(rm) : null });
    }
    rm.classList.add("is-open");
    rm._b.style.maxHeight = rm._b.scrollHeight + "px";
    openRm = rm; hold(rm, true);
    var row = rm.closest(".story-ticker"); rowX = row ? row.scrollLeft : 0;
    rm._btn.setAttribute("aria-expanded", "true");
    label(rm, "Show less");
  }

  function close(rm, o){
    o = o || {};
    if(!rm.classList.contains("is-open")) return;
    var b = rm._b, c = card(rm), p = null;
    if(o.anchor) p = pin(function(){ return o.anchor.getBoundingClientRect().top; });
    else if(c.getBoundingClientRect().top < 0) p = pin(function(){ return c.getBoundingClientRect().bottom; });
    var instant = o.instant || reduced;
    if(instant) b.style.transition = "none";
    rm.classList.remove("is-open");
    b.style.maxHeight = limit(rm) + "px";
    if(instant){ void b.offsetHeight; b.style.transition = ""; if(p) p.now(); }
    else if(p) p.over(700);
    if(openRm === rm) openRm = null;
    hold(rm, false);
    rm._btn.setAttribute("aria-expanded", "false");
    label(rm, "Read more");
  }

  /* cards in a grid line up at the height of the tallest closed one */
  function even(){
    [].forEach.call(document.querySelectorAll("[data-rm-even]"), function(g){
      g.style.removeProperty("--rm-min");
      var cols = getComputedStyle(g).gridTemplateColumns.split(" ").filter(Boolean).length;
      if(cols < 2) return;
      var m = 0;
      [].forEach.call(g.children, function(c){ m = Math.max(m, c.offsetHeight); });
      g.style.setProperty("--rm-min", m + "px");
    });
  }

  /* which quotes are long enough to need the button, at this width */
  function measure(){
    openRm = null;
    all.forEach(function(rm){
      var b = rm._b;
      rm.classList.remove("is-open"); hold(rm, false);
      b.style.transition = "none"; b.style.maxHeight = "none";
      var lim = limit(rm), clamp = b.scrollHeight > lim + lineH(rm) * 1.2;
      rm.classList.toggle("is-clamp", clamp);
      b.style.maxHeight = clamp ? lim + "px" : "none";
      rm._btn.setAttribute("aria-expanded", "false");
      rm._btn.firstElementChild.textContent = "Read more";
      void b.offsetHeight; b.style.transition = "";
    });
    even();
  }

  all.forEach(function(rm){
    rm._b = rm.querySelector(".rm-body");
    rm._btn = rm.querySelector(".rm-btn");
    if(rm.closest(".dup")) rm._btn.tabIndex = -1;
    rm._btn.addEventListener("click", function(){ rm.classList.contains("is-open") ? close(rm) : open(rm); });
  });
  measure();
  addEventListener("load", function(){ if(!openRm) measure(); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if(!openRm) measure(); });
  addEventListener("resize", function(){ if(innerWidth !== lastW){ lastW = innerWidth; measure(); } });

  /* anything else closes the open quote */
  document.addEventListener("pointerdown", function(e){
    if(!openRm || card(openRm).contains(e.target)) return;
    if(e.target.closest && e.target.closest(".rm-btn")) return;   // another quote's button: it swaps on click
    close(openRm);
  }, true);
  document.addEventListener("focusin", function(e){
    if(!openRm || card(openRm).contains(e.target)) return;
    if(e.target.closest && e.target.closest(".rm-btn")) return;
    close(openRm);
  });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && openRm){ var btn = openRm._btn; close(openRm); btn.focus({ preventScroll:true }); }
  });
  [].forEach.call(document.querySelectorAll(".story-ticker"), function(row){
    row.addEventListener("scroll", function(){
      if(openRm && row.contains(openRm) && Math.abs(row.scrollLeft - rowX) > 24) close(openRm);
    }, { passive:true });
  });
  /* reading a long quote may need the page to scroll, so it stays open until the card has left the screen */
  addEventListener("scroll", function(){
    if(!openRm) return;
    clearTimeout(idle);
    idle = setTimeout(function(){
      if(!openRm) return;
      var r = card(openRm).getBoundingClientRect();
      if(r.bottom < 0 || r.top > innerHeight) close(openRm, { instant:true });
    }, 160);
  }, { passive:true });
})();
