/* Phone and tablet menu: the sheet grows out of the header bar when it opens, and shrinks
 * back into it when it closes (10 Dec 2026). Works beside each page's own menu script: it
 * watches the burger's aria-expanded, which both main.js files set, so neither needs changing.
 * Open and close are tuned separately: a slower, softer open and a quicker close. */
(function(){
  var nav = document.getElementById("nav");
  var shell = nav && nav.querySelector(".nav-shell");
  var burger = nav && nav.querySelector(".burger");
  if(!shell || !burger || !window.Element || !Element.prototype.animate) return;

  // each row rises in a beat after the one above (rows the page script already timed keep theirs)
  var rows = nav.querySelectorAll(".mnav > *");
  for(var i = 0; i < rows.length; i++){
    if(!rows[i].style.getPropertyValue("--md")) rows[i].style.setProperty("--md", (.14 + i * .035).toFixed(3) + "s");
  }

  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var FULL = "inset(0px 0px 0px 0px round 0px)";
  var anim = null, saved = null;

  // the rounded bar's box and corners, relative to the open sheet's box
  function clipTo(bar, sheet, radius){
    return "inset(" + Math.max(0, bar.top - sheet.top) + "px " + Math.max(0, sheet.right - bar.right) + "px " +
           Math.max(0, sheet.bottom - bar.bottom) + "px " + Math.max(0, bar.left - sheet.left) + "px round " + radius + ")";
  }
  function hold(){ // the nav's own top/transform transition would move the sheet mid-animation
    if(saved === null){ saved = nav.style.transition; nav.style.transition = "none"; }
  }
  function release(){
    if(saved !== null){ nav.style.transition = saved; saved = null; }
  }
  // switch classes with the bar's own transitions (corners, glass) off, so a measurement reads the
  // final state and the bar does not animate its corners again once the sheet hands back to it
  function quiet(fn){
    var t = shell.style.transition;
    shell.style.transition = "none";
    var out = fn();
    shell.getBoundingClientRect();
    shell.style.transition = t;
    return out;
  }
  function stop(){
    if(anim){ anim.onfinish = null; anim.cancel(); anim = null; }
    nav.classList.remove("closing");
    release();
  }

  function expand(){
    hold();
    // measure the closed bar without a paint in between: off, read, back on
    var from = quiet(function(){
      nav.classList.remove("open");
      var bar = shell.getBoundingClientRect(), radius = getComputedStyle(shell).borderTopLeftRadius;
      nav.classList.add("open");
      return clipTo(bar, shell.getBoundingClientRect(), radius);
    });
    anim = shell.animate([{ clipPath: from }, { clipPath: FULL }],
                         { duration: 640, easing: "cubic-bezier(.33,1,.68,1)" });
    anim.onfinish = function(){ anim = null; release(); };
  }

  function shrink(){
    hold();
    var to = quiet(function(){
      var bar = shell.getBoundingClientRect(), radius = getComputedStyle(shell).borderTopLeftRadius;
      // keep the sheet on screen while it folds back into the bar
      nav.classList.add("open", "closing");
      return clipTo(bar, shell.getBoundingClientRect(), radius);
    });
    anim = shell.animate([{ clipPath: FULL }, { clipPath: to }],
                         { duration: 440, easing: "cubic-bezier(.55,0,.25,1)" });
    anim.onfinish = function(){
      anim = null;
      quiet(function(){ nav.classList.remove("open", "closing"); });
      release();
    };
  }

  var was = burger.getAttribute("aria-expanded") === "true";
  new MutationObserver(function(){
    var on = burger.getAttribute("aria-expanded") === "true";
    if(on === was) return;
    was = on;
    var midClose = nav.classList.contains("closing");
    stop();
    if(reduce.matches || getComputedStyle(burger).display === "none"){
      nav.classList.toggle("open", on);
      return;
    }
    if(on){
      nav.classList.add("open");   // a tap during the close: the page script saw "open" already there
      expand();
    } else if(!midClose){
      shrink();
    }
  }).observe(burger, { attributes: true, attributeFilter: ["aria-expanded"] });
})();
