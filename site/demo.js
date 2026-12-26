/* Site chrome — demo frame. Loads one demo stage from <pack>/components.html (the pack's own
   catalog of real components) and renders it with that pack's stylesheets, fonts, icon sprite and
   JS, at natural size. The parent page (components.html) sizes the iframe from the height this
   frame reports, and can switch theme / variants with a "demo-attrs" message. */
(function () {
  var q = new URLSearchParams(location.search);
  var p = q.get("p"), c = q.get("c"), d = q.get("d");
  var root = document.documentElement;
  var ATTRS = ["theme", "accent", "tone", "density", "contrast"];
  function applyAttrs() {
    ATTRS.forEach(function (a) {
      if (q.get(a)) root.setAttribute("data-" + a, q.get(a));
      else root.removeAttribute("data-" + a);
    });
  }
  applyAttrs();
  if (!/^[a-z]+$/.test(p || "")) return;
  if (p === "atelier") {
    root.setAttribute("data-atelier-preview", "");
    document.addEventListener("atelier:appearance", function (e) {
      var accent = e.detail.accent;
      q.set("accent", accent);
      if (parent !== window) parent.postMessage({ type: "demo-accent", accent: accent }, location.origin);
    });
  }
  var base = new URL("../" + p + "/components.html", location.href);

  var reportRaf = 0;
  function reportNow() {
    reportRaf = 0;
    // Measure the stage itself (+ the 16px body padding) so the frame grows for wrapped stages and shrinks cleanly.
    var st = document.querySelector("body > .demo__stage");
    var h = Math.ceil((st || document.body).getBoundingClientRect().height + (st ? 32 : 0));
    parent.postMessage({ type: "demo-size", h: h }, "*");
  }
  function report() {
    if (!reportRaf) reportRaf = requestAnimationFrame(reportNow);
  }

  // Placeholder links in demos (href="#") would jump this frame to its top.
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href="#"]'); if (a) e.preventDefault(); });

  var isCompare = c === "compare" && (!d || d === "weekly-report");
  var cmpUrl = new URL("../site/compare/" + p + ".html", location.href);
  Promise.all([
    fetch(base).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }),
    isCompare ? fetch(cmpUrl).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }) : Promise.resolve("")
  ]).then(function (pair) {
    var text = pair[0], cmpText = pair[1];
    var doc = new DOMParser().parseFromString(text, "text/html");
    // DOMParser documents run without scripting, so <noscript> fallbacks parse as real elements: skip them.
    // Web fonts stay non-blocking (media="print" until loaded) so a stalled font host never blanks the frame;
    // the pack's own stylesheets apply at once.
    doc.head.querySelectorAll('link[rel="stylesheet"], link[rel="preconnect"], style').forEach(function (n) {
      if (n.closest("noscript")) return;
      var copy = document.importNode(n, true);
      if (n.getAttribute("href")) copy.setAttribute("href", new URL(n.getAttribute("href"), base).href);
      if (copy.rel === "stylesheet") {
        copy.removeAttribute("onload");
        if (/fonts\.googleapis\.com/.test(copy.href)) {
          copy.media = "print";
          copy.onload = function () { copy.media = "all"; report(); };
        } else copy.media = "all";
      }
      document.head.appendChild(copy);
    });
    var frameCss = document.createElement("style");
    frameCss.textContent = isCompare
      ? "html{margin:0;height:100%}body{margin:0;min-height:100%;height:auto;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:16px!important;overflow-x:hidden}.demo__stage{margin:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:18px 22px;width:min(100%,760px);min-width:0;padding:40px 28px}@media(max-width:480px){.demo__stage{padding:24px 12px}}.spec{display:flex;flex-direction:column;gap:16px}.line{display:flex;align-items:center;justify-content:space-between;gap:12px}.line--start{justify-content:flex-start;flex-wrap:wrap}.demo__stage>article{width:min(100%,360px)}"
      : "html{margin:0;height:100%}body{margin:0;min-height:100%;height:auto;box-sizing:border-box;display:grid!important;grid-template-columns:minmax(0,1fr);align-content:center;align-content:safe center;padding:16px!important;overflow-x:hidden}body>svg{position:absolute;width:0;height:0}.demo__stage{margin:0;min-width:0;max-width:100%}";
    document.head.appendChild(frameCss);

    var symbol = doc.body.querySelector("svg symbol");
    if (symbol) document.body.appendChild(document.importNode(symbol.closest("svg"), true));

    var stage = null, demo = null;
    if (isCompare) {
      var cmpDoc = new DOMParser().parseFromString(cmpText, "text/html");
      var art = cmpDoc.querySelector("article");
      if (!art) { document.body.textContent = "Demo not found."; report(); return; }
      stage = document.createElement("div");
      stage.className = p === "clay" ? "demo__stage clay-board" : "demo__stage";
      stage.appendChild(document.importNode(art, true));
    } else {
      var safeId = /^[a-z0-9_-]+$/i;
      demo = (safeId.test(c || "") && safeId.test(d || ""))
        ? doc.querySelector('[data-component="' + c + '"] [data-demo="' + d + '"]')
        : null;
      if (!demo) { document.body.textContent = "Demo not found."; report(); return; }
      stage = document.importNode(demo.querySelector(".demo__stage"), true);
      if (demo.getAttribute("data-min-height")) stage.style.minHeight = demo.getAttribute("data-min-height") + "px";
    }
    document.body.appendChild(stage);

    // Show dialogs open without stealing focus from the parent page; the button reopens them.
    if (demo && demo.hasAttribute("data-open-dialog")) stage.querySelectorAll("dialog").forEach(function (dl) { dl.setAttribute("open", ""); });

    var src = doc.querySelector('script[src$="js/' + p + '.js"]');
    if (src) {
      var s = document.createElement("script");
      s.src = new URL(src.getAttribute("src"), base).href;
      // Match source.js: older cached Atelier scripts ignore data-atelier-preview and write preferences.
      if (p === "atelier") s.src += "?preview=1";
      // Some packs restore a saved appearance onto <html> when their script loads (Atelier does);
      // the theme / variant this frame was asked for wins.
      s.onload = applyAttrs;
      document.body.appendChild(s);
    }
    if ("ResizeObserver" in window) new ResizeObserver(report).observe(stage);
    report();
    if (document.fonts) document.fonts.ready.then(report);
  }).catch(function () {
    document.body.textContent = "Could not load " + p + "/components.html (open this site over http, not file://).";
    report();
  });

  window.addEventListener("message", function (e) {
    var m = e.data;
    if (!m || m.type !== "demo-attrs" || e.source !== parent) return;
    Object.keys(m.attrs || {}).forEach(function (a) {
      if (ATTRS.indexOf(a) === -1) return;
      if (m.attrs[a]) q.set(a, m.attrs[a]);
      else q.delete(a);
    });
    applyAttrs();
    setTimeout(report, 50);
  });
})();
