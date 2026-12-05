/* The St. James: page wiring and the design studio.
   The studio never asks a server for a new picture. Each view comes as one rendered base picture plus small parts rendered in every finish:
   coverage masks (how much of each pixel belongs to the siding, the stone, the windows ...), "replace" layers (a part in another finish),
   "region" layers (the picture where shapes change) and colour transfers learned from real renders. The parts are combined pixel by pixel in
   compose.js, on a worker thread when the browser has one (studio-worker.js), so the page stays smooth while a picture is drawn. */
(function () {
  "use strict";
  var S = window.SJ, $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function each(list, f) { Array.prototype.forEach.call(list, f); }
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var REDUCE = mq("(prefers-reduced-motion: reduce)"), COARSE = mq("(pointer: coarse)");
  function scrollTo(t, off) { window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - (off || 0), behavior: REDUCE ? "auto" : "smooth" }); }

  /* ---------- views: the page is a home screen and a view for each part (finishes, rooms, 3D, plans); the tab bar, the menu and the home tiles switch between them.
     An element with data-go names the view it opens (and with data-to, where in it to scroll); a link to a place inside the page opens the view that place is in. ---------- */
  var VIEW = "home", HASH0 = location.hash.slice(1); /* the address the page was opened at: a link to a part of the page (#plans) opens that view */
  function goView(v, target, push) {
    if (!document.querySelector('[data-view="' + v + '"]')) v = "home";
    var changed = v !== VIEW; VIEW = v;
    each(document.querySelectorAll("[data-view]"), function (e) { e.classList.toggle("on", e.dataset.view === v); });
    each(document.querySelectorAll("[data-go]"), function (g) { var on = g.dataset.go === v && !g.dataset.to; g.classList.toggle("on", on); if (g.tagName === "BUTTON") g.setAttribute("aria-current", on ? "page" : "false"); });
    if (changed && push !== false) { try { history.pushState({ view: v }, "", location.href); } catch (e) { } }
    if (target) { var behavior = changed ? "auto" : (REDUCE ? "auto" : "smooth"); window.scrollTo({ top: target.getBoundingClientRect().top + window.pageYOffset - (window.innerWidth > 900 ? 70 : 8), behavior: behavior }); }
    else if (changed) window.scrollTo(0, 0);
  }
  document.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest("[data-go]");
    if (g) { e.preventDefault(); goView(g.dataset.go, g.dataset.to ? $(g.dataset.to) : null); return; }
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; var t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return;
    e.preventDefault(); var sec = t.closest("[data-view]"); if (sec) goView(sec.dataset.view, document.querySelector('[data-view="' + sec.dataset.view + '"]') === t ? null : t); else scrollTo(t, 52);
  });
  window.addEventListener("popstate", function (e) { goView((e.state && e.state.view) || "home", null, false); });

  /* ---------- hero, stats, gallery, plans, lot, specifications ---------- */
  var hero = $("hero"); hero.querySelector("img.a").src = S.hero.day; var nb = hero.querySelector("img.b");
  each(hero.querySelectorAll(".tog button"), function (b) {
    b.onclick = function () { if (!nb.src) nb.src = S.hero.night; hero.classList.toggle("night", b.dataset.m === "night"); each(hero.querySelectorAll(".tog button"), function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); };
  });
  $("heroN").textContent = "1 / " + S.views.length; hero.addEventListener("click", function (e) { if (!e.target.closest(".tog")) show(0); });
  if ($("tRooms")) $("tRooms").textContent = S.views.length + " pictures in your finishes";
  S.stats.forEach(function (s) { $("stats").appendChild(el("div", "", "<b>" + s[0] + "</b><span>" + s[1] + "</span>")); });
  /* The pictures further down the page are the studio's own views, each drawn in the choices made (see "every room" below). The large view shows one of them. */
  var lb = $("lb"), lbi = 0, lbSeq = 0, lbImg = lb.querySelector("img");
  function lbOpen(on) { lb.classList.toggle("on", on); document.documentElement.classList.toggle("lock", on); }
  function show(i) {
    var n = S.views.length, v = S.views[lbi = (i + n) % n], my = ++lbSeq;
    lb.querySelector("p").textContent = v.name + "  ·  " + (lbi + 1) + " of " + n; lbImg.src = "v/" + v.id + "/base.jpg"; lbOpen(true);
    if (roomDefault(v)) { CLIENT.cancel("lb"); return; }
    lb.classList.add("work");
    roomPicture(v, "lb").then(function (c) { if (c && my === lbSeq) lbImg.src = c.toDataURL("image/jpeg", 0.9); }).catch(function () { }).then(function () { if (my === lbSeq) lb.classList.remove("work"); });
  }
  lb.querySelector(".go").onclick = function (e) { e.stopPropagation(); var v = S.views[lbi]; lbOpen(false); setView(v.id); goView("studio"); };
  lb.querySelector(".x").onclick = function () { lbOpen(false); }; lb.querySelector(".p").onclick = function (e) { e.stopPropagation(); show(lbi - 1); }; lb.querySelector(".n").onclick = function (e) { e.stopPropagation(); show(lbi + 1); };
  lb.onclick = function (e) { if (e.target === lb) lbOpen(false); };
  (function () { var x0 = null, y0 = 0; lb.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } else x0 = null; }, { passive: true });
    lb.addEventListener("touchend", function (e) { if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(lbi + (dx < 0 ? 1 : -1)); else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) lbOpen(false); }, { passive: true }); })();
  document.addEventListener("keydown", function (e) { if (!lb.classList.contains("on")) return; if (e.key === "Escape") lbOpen(false); if (e.key === "ArrowLeft") show(lbi - 1); if (e.key === "ArrowRight") show(lbi + 1); });
  $("planlead").textContent = S.plan_lead;
  var planI = 0;
  S.plans.forEach(function (p, i) {
    var b = el("button", i ? "" : "on", p.name + "<small>" + p.note + "</small>");
    b.onclick = function () { planI = i; each($("lv").children, function (x) { x.classList.toggle("on", x === b); }); $("sheetIn").innerHTML = p.svg; };
    $("lv").appendChild(b); if (!i) $("sheetIn").innerHTML = p.svg;
  });
  var planUrls = {};
  function planUrl(i) { return planUrls[i] || (planUrls[i] = URL.createObjectURL(new Blob([S.plans[i].svg], { type: "image/svg+xml" }))); }
  function vbRatio(svg) { var m = /viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg); return m ? +m[3] / +m[4] : 1.5; }
  $("sheet").onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("sheet").onclick(); } };
  $("sheet").onclick = function () { viewer.open(S.plans.map(function (p, i) { return { num: p.name, title: p.note, src: function () { return planUrl(i); }, ratio: vbRatio(p.svg) }; }), planI); };
  $("lotlead").textContent = S.lot.lead; $("lotsheet").innerHTML = S.lot.svg; $("lotfacts").innerHTML = S.lot.facts;
  S.specs.forEach(function (s) { $("spec").appendChild(el("div", "", "<h3>" + s.h + "</h3><ul>" + s.items.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul>")); });
  $("foot").innerHTML = S.foot.map(function (p) { return "<p>" + p + "</p>"; }).join("");
  /* posters for the walk-through and the 3D model: pictures the page already has, set when they come near the screen */
  function poster(box, url) { var go = box.querySelector(".go"); if (!go) return; var set = function () { go.style.backgroundImage = "url(" + url + ")"; };
    if (!window.IntersectionObserver) return set(); var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); set(); } }, { rootMargin: "600px 0px" }); io.observe(box); }
  var tb = $("tourbox");
  if (S.tour) {
    var go = el("button", "go", "<b>Walk through the house</b><span>Start the 360&deg; walk-through</span>"); go.type = "button";
    go.onclick = function () { if (COARSE && window.innerWidth < 700) { window.open(S.tour.src, "_blank", "noopener"); return; } tb.innerHTML = '<iframe allowfullscreen title="360 degree walk-through" src="' + S.tour.src + '"></iframe>'; tb.classList.add("live"); };
    tb.appendChild(go); poster(tb, S.tour.poster || "v/great/base.jpg");
  }
  else tb.parentNode.parentNode.style.display = "none";

  /* ---------- the 3D model: opened in place with the choices made so far, and kept in step with them both ways. On a phone it opens on its own page. ---------- */
  var m3 = $("m3dbox");
  function own3d() { return COARSE && window.innerWidth < 700; }
  function open3d() {
    if (!S.model3d) return; if (own3d()) { window.open(S.model3d.src + "#d=" + hashOf(), "_blank", "noopener"); return; }
    if ($("f3d")) return; m3.innerHTML = '<iframe id="f3d" allowfullscreen title="The St. James in 3D" src="' + S.model3d.src + "#d=" + hashOf() + '"></iframe>'; m3.classList.add("live");
  }
  if (S.model3d) {
    var go3 = el("button", "go", "<b>See your design in 3D</b><span>" + (own3d() ? "Open the 3D model" : "Open the 3D model here") + "</span>"); go3.type = "button"; go3.onclick = open3d; m3.appendChild(go3); poster(m3, S.model3d.poster || "v/yard/base.jpg");
    $("b3d").hidden = false; $("b3d").onclick = function () { if (own3d()) { open3d(); return; } goView("model"); open3d(); };
    $("m3dfull").onclick = function () { $("m3dfull").href = S.model3d.src + "#d=" + hashOf(); };
    window.addEventListener("message", function (e) {
      if (!e.data || typeof e.data.sj3d !== "string") return; var kn = e.data.known, has = function (k) { return !kn || kn.indexOf(k) >= 0; };      /* a choice the 3D model does not know (it was baked before the choice existed) keeps its value */
      Object.keys(state).forEach(function (k) { var q = k.indexOf(":"); if (q > 0) { if (has(k.slice(q + 1))) delete state[k]; } else if (has(k)) state[k] = D[k]; }); readHash(e.data.sj3d);
      panel(); summary(true); render();
    });
  } else { $("model3d").style.display = "none"; $("nav3d").style.display = "none"; }

  /* ---------- design studio ----------
     State: one choice per group for the house, and for the bathrooms a second layer: "ba:<group>" for all bathrooms and "<bath>:<group>" for one bathroom (cabinets, tops, tile, paint and
     hardware there no longer follow the kitchen). A view of a bathroom is drawn with that bathroom's own choices. */
  var cv = $("cv"), ctx = cv.getContext("2d"), fadeCv = $("cvFade");
  var D = S.defaults, state = {}, view = null, man = null, manView = null, seq = 0, last = null, baseImg = null, baseView = null, mans = {}, allBaths = true, OPT = {}, BK = {}, BATHS = S.baths || [];
  S.opts.forEach(function (o) { OPT[o.key] = o; }); (S.bathkeys || []).forEach(function (k) { BK[k] = 1; });
  Object.keys(D).forEach(function (k) { state[k] = D[k]; });
  var qv = (location.search.match(/[?&]v=([\w-]+)/) || [])[1];      /* ?v=<id> opens one view directly (used to check new layer sets; there, any known choice key is taken from the link) */
  function readHash(h) {
    (h || "").split(",").forEach(function (kv) {
      var p = kv.split("."); if (p.length !== 2) return; var q = p[0].split(":"), k = q[q.length - 1], sc = q.length === 2 ? q[0] : "";
      if (D[k] == null || (OPT[k] && !OPT[k].ch.some(function (c) { return c.id === p[1]; }))) return;      /* (a choice the page does not list yet, made in the 3D model, is kept as it came) */
      if (!sc) state[k] = p[1]; else if (BK[k] && (sc === "ba" || BATHS.some(function (b) { return b.id === sc; }))) state[sc + ":" + k] = p[1];
    });
  }
  readHash((location.hash.match(/d=([^&]+)/) || ["", ""])[1]);
  function bathVal(sc, k) { var v = state[sc + ":" + k]; if (v == null) v = state["ba:" + k]; return v == null ? D[k] : v; }
  function eff(sc) { var e = {}; Object.keys(D).forEach(function (k) { e[k] = sc && BK[k] ? bathVal(sc, k) : state[k]; }); return e; }      /* the choices one view is drawn with */
  function vw(id) { return S.views.filter(function (v) { return v.id === id; })[0]; }
  function choose(sc, k, id) {
    if (!(sc && BK[k])) { state[k] = id; return; }
    if (allBaths) { BATHS.forEach(function (b) { delete state[b.id + ":" + k]; }); if (id === D[k]) delete state["ba:" + k]; else state["ba:" + k] = id; }
    else { var inh = state["ba:" + k] == null ? D[k] : state["ba:" + k]; if (id === inh) delete state[sc + ":" + k]; else state[sc + ":" + k] = id; }
  }
  function cname(k, id) { var o = OPT[k], c = o && o.ch.filter(function (c) { return c.id === id; })[0]; return c ? c.name : (o ? o.ch[0].name : id); }
  function ccss(k, id) { var o = OPT[k], c = o && o.ch.filter(function (c) { return c.id === id; })[0]; return c && c.css || ""; }
  var busyT = 0;
  function busy(on) { clearTimeout(busyT); if (on) busyT = setTimeout(function () { $("busy").classList.add("on"); }, 140); else $("busy").classList.remove("on"); }
  function img(url) { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error(url)); }; im.src = url; }); }

  /* the pictures are combined on a worker thread; where the browser cannot (no worker, or no off-screen canvas there), here, with the same arithmetic */
  var CLIENT = (function () {
    var wk = null, pend = {}, nid = 0, local = null, lseq = {};
    function decodeHere(url, w, h) { return img(url).then(function (im) { var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }); }
    try { wk = new Worker("studio-worker.js"); } catch (e) { wk = null; }
    var ready = new Promise(function (res) {
      if (!wk) return res(false);
      var to = setTimeout(function () { res(false); }, 5000);
      wk.onmessage = function (e) { var q = e.data; if (q.type === "ready") { clearTimeout(to); if (q.ok) wk.postMessage({ type: "init", D: D }); res(!!q.ok); return; } var p = pend[q.id]; if (p) { delete pend[q.id]; p(q); } };
      wk.onerror = function () { clearTimeout(to); res(false); };
    });
    function here() { return local || (local = SJComposer(decodeHere, D)); }
    function run(ch, vid, m, st, wantBase) {
      return ready.then(function (ok) {
        if (!ok) { var my = lseq[ch] = (lseq[ch] || 0) + 1; return here().compose(vid, m, st, function () { return lseq[ch] === my; }).then(function (r) { return r && { out: r.out, base: wantBase ? new Uint8ClampedArray(r.base) : null }; }); }
        return new Promise(function (res, rej) {
          var id = ++nid; pend[id] = function (q) { if (q.error && !q.out) { rej(new Error(q.error)); return; } res(q.out ? { out: new Uint8ClampedArray(q.out), base: q.base ? new Uint8ClampedArray(q.base) : null } : null); };
          wk.postMessage({ type: "compose", id: id, ch: ch, vid: vid, m: m, state: st, wantBase: !!wantBase });
        });
      });
    }
    function cancel(ch) { ready.then(function (ok) { if (ok) wk.postMessage({ type: "cancel", ch: ch }); else lseq[ch] = (lseq[ch] || 0) + 1; }); }
    function trim(prefix) { ready.then(function (ok) { if (ok) wk.postMessage({ type: "trim", keep: prefix }); else if (local) local.trim(prefix); }); }
    return { run: run, cancel: cancel, trim: trim };
  })();

  /* a new picture comes in over the old one */
  function paint(src) {
    var put = function () { if (src instanceof ImageData) ctx.putImageData(src, 0, 0); else ctx.drawImage(src, 0, 0, cv.width, cv.height); };
    if (REDUCE || !fadeCv) { put(); return; }
    if (fadeCv.width !== cv.width || fadeCv.height !== cv.height) { fadeCv.width = cv.width; fadeCv.height = cv.height; }
    var fx = fadeCv.getContext("2d"); fx.drawImage(cv, 0, 0); fadeCv.style.transition = "none"; fadeCv.style.opacity = "1";
    put();
    requestAnimationFrame(function () { requestAnimationFrame(function () { fadeCv.style.transition = "opacity .3s ease"; fadeCv.style.opacity = "0"; }); });
  }
  async function render() {
    if (!man || manView !== view) return; var my = ++seq, m = man, v = vw(view), vid = view; busy(true);
    try {
      var r = await CLIENT.run("main", vid, m, eff(v && v.scope), baseView !== vid);
      if (r && my === seq) {
        if (r.base) { baseImg = new ImageData(r.base, m.w, m.h); baseView = vid; }
        last = new ImageData(r.out, m.w, m.h); if (!cmpOn) paint(last); if (vid === "hero") topShow(last); roomShow(v, last);
      }
    } catch (e) { console.error(e); }
    if (my === seq) busy(false);
  }
  async function manOf(id) { return mans[id] || (mans[id] = await (await fetch("v/" + id + "/m.json")).json()); }
  /* The picture at the top of the page wears the design too: the street view, drawn in the choices made. It is drawn again when a choice it shows has changed and the picture is on screen
     (the studio's own street view hands its picture over as it is). The dusk picture stays the home as first drawn. */
  var topCv = $("heroCv"), topSeq = 0, topDirty = false, topSeen = true, topT = 0, topKey = "";
  function topKeys() { var v = vw("hero"); return (v && v.keys) || []; }
  function topSig() { return topKeys().map(function (k) { return state[k]; }).join("."); }
  function topShow(im) { topSeq++; topKey = topSig(); topDirty = false; if (!topKeys().some(function (k) { return state[k] !== D[k]; })) { hero.classList.remove("mine"); return; }
    if (topCv.width !== im.width) { topCv.width = im.width; topCv.height = im.height; } topCv.getContext("2d").putImageData(im, 0, 0); hero.classList.add("mine"); }
  function topPaint() {
    if (!vw("hero") || topSig() === topKey) return; topDirty = true; if (!topSeen) return;
    clearTimeout(topT); topT = setTimeout(async function () {
      if (!topKeys().some(function (k) { return state[k] !== D[k]; })) { topSeq++; topKey = topSig(); topDirty = false; hero.classList.remove("mine"); CLIENT.cancel("top"); return; }
      var my = ++topSeq, sig = topSig();
      try { var m = await manOf("hero"), r = await CLIENT.run("top", "hero", m, eff(""), false); if (r && my === topSeq && sig === topSig()) topShow(new ImageData(r.out, m.w, m.h)); } catch (e) { console.error(e); }
    }, 220);
  }
  /* ---------- every room: the pictures at the foot of the page are these same views in the choices made. A view no choice has touched shows its picture as first drawn;
     the others are drawn when they come on screen, one at a time, and again when a choice they show changes. ---------- */
  var ROOM = {}, roomQ = [], roomBusy = false;
  function roomSig(v) { var e = eff(v.scope || ""); return (v.keys || []).map(function (k) { return e[k]; }).join("."); }
  function roomDefault(v) { var e = eff(v.scope || ""); return (v.keys || []).every(function (k) { return e[k] === D[k]; }); }
  async function roomPicture(v, ch) {                       /* a canvas with the view in the choices made */
    var m = await manOf(v.id), r = await CLIENT.run(ch || "room", v.id, m, eff(v.scope || ""), false); if (!r) return null;
    var c = document.createElement("canvas"); c.width = m.w; c.height = m.h; c.getContext("2d").putImageData(new ImageData(r.out, m.w, m.h), 0, 0); return c;
  }
  function roomDraw(t, src) { var x = t.cv.getContext("2d"); x.drawImage(src, 0, 0, t.cv.width, t.cv.height); t.fig.classList.add("mine"); }
  function roomShow(v, im) {                               /* the studio has just drawn this view: its small picture takes it over */
    var t = v && ROOM[v.id]; if (!t) return; t.sig = roomSig(v); t.dirty = false;
    if (roomDefault(v)) { t.fig.classList.remove("mine"); return; }
    var c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").putImageData(im, 0, 0); roomDraw(t, c);
  }
  async function roomNext() {
    if (roomBusy) return; roomBusy = true;
    while (roomQ.length) {
      var t = roomQ.shift(), v = t.v, sig = roomSig(v); t.queued = false;
      if (sig === t.sig && !t.dirty) continue;
      if (roomDefault(v)) { t.fig.classList.remove("mine"); t.sig = sig; t.dirty = false; continue; }
      t.fig.classList.add("work");
      try {
        var c = await roomPicture(v, "room");
        if (c && roomSig(v) === sig) { roomDraw(t, c); t.sig = sig; t.dirty = false; }
        else if (t.seen && !t.queued) { t.dirty = true; t.queued = true; roomQ.push(t); }
      } catch (e) { console.error(e); }
      t.fig.classList.remove("work");
      await new Promise(function (res) { setTimeout(res, 30); });
    }
    roomBusy = false;
  }
  function roomsPaint() { Object.keys(ROOM).forEach(function (id) { var t = ROOM[id]; if (roomSig(t.v) !== t.sig) { t.dirty = true; if (t.seen && !t.queued) { t.queued = true; roomQ.push(t); } } }); roomNext(); }
  var roomIO = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { var t = ROOM[e.target.dataset.v]; if (!t) return; t.seen = e.isIntersecting; if (t.seen && t.dirty && !t.queued) { t.queued = true; roomQ.push(t); } }); roomNext(); }, { rootMargin: "300px 0px" }) : null;
  S.views.forEach(function (v, i) {
    var f = el("figure", "", '<img loading="lazy" decoding="async" alt="' + v.name + '" src="v/' + v.id + '/base-s.jpg"><canvas width="800" height="500"></canvas><figcaption>' + v.name + "</figcaption>"); f.dataset.v = v.id; f.tabIndex = 0; f.setAttribute("role", "button");
    f.onclick = function () { show(i); }; f.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(i); } };
    $("grid").appendChild(f); ROOM[v.id] = { v: v, fig: f, cv: f.querySelector("canvas"), seen: !roomIO, dirty: true, sig: null, queued: false }; if (roomIO) roomIO.observe(f);
  });
  if (window.IntersectionObserver) { topSeen = false; new IntersectionObserver(function (es) { topSeen = es[es.length - 1].isIntersecting; if (topSeen && topDirty) topPaint(); }, { rootMargin: "200px 0px" }).observe(hero); }
  var VSET = false; /* a view has been chosen: the first one is only set by itself if nothing chose one before the studio came on screen */
  async function setView(id) { VSET = true;
    if (id === view && man) return;
    view = id; each($("views").children, function (b) { var on = b.dataset.v === id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); if (on) { var vs = $("views"); vs.scrollTo({ left: Math.max(0, b.offsetLeft - (vs.clientWidth - b.offsetWidth) / 2), behavior: REDUCE ? "auto" : "smooth" }); } }); busy(true);
    var v = vw(id); $("tabs").innerHTML = "<b>" + (v ? v.name : "") + "</b><span>" + (v && v.kind === "ext" ? "Choices in this view" : "Choices in this room") + "</span>";
    var ims = img("v/" + id + "/base-s.jpg").catch(function () { return null; }), mp = manOf(id);
    var im = await ims; if (view !== id) return;
    var mm = await mp; if (view !== id) return; man = mm; manView = id;
    if (cv.width !== man.w || cv.height !== man.h) { cv.width = man.w; cv.height = man.h; }
    if (im) paint(im);
    panel(); render();
  }
  function uses(k) { if (!man) return true; for (var g in man.groups) if (man.groups[g].keys.indexOf(k) >= 0 || (man.groups[g].deps || []).indexOf(k) >= 0) return true; return false; }
  function oname(o, sc) { return sc && BK[o.key] && o.bname ? o.bname : o.name; }
  /* Under the picture: only the choices this room's picture answers to. In a bathroom, a switch says whether a choice goes to every bathroom or to this one alone. */
  function panel() {
    var v = vw(view) || {}, sc = v.scope || "", O = $("opts"), keepTop = O.scrollTop; O.innerHTML = "";
    $("tabs").innerHTML = "<b>" + (v.name || "") + "</b><span>" + (v.kind === "ext" ? "Choices in this view" : "Choices in this room") + "</span>";
    if (sc) {
      var sw = el("div", "opt scope", "<h4>Bathroom choices go to</h4>"), seg = el("div", "seg");
      [[true, "All bathrooms"], [false, "This bathroom only"]].forEach(function (t) { var b = el("button", allBaths === t[0] ? "on" : "", t[1]); b.setAttribute("aria-pressed", allBaths === t[0]); b.onclick = function () { allBaths = t[0]; panel(); }; seg.appendChild(b); });
      sw.appendChild(seg); O.appendChild(sw);
    }
    var e = eff(sc), rank = function (o) { return (sc && BK[o.key] ? 0 : 2) + (o.cat === (v.kind || "int") ? 0 : 1); };
    var shown = S.opts.filter(function (o) { return uses(o.key); }).map(function (o, i) { return [rank(o), i, o]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (t) { return t[2]; });      /* the room's own choices first */
    shown.forEach(function (o) {
      var bath = sc && BK[o.key], cur = o.ch.filter(function (c) { return c.id === e[o.key]; })[0] || o.ch[0], off = o.only && !Object.keys(o.only).every(function (k) { return e[k] === o.only[k]; });
      var box = el("div", "opt" + (off ? " off" : ""), "<h4>" + oname(o, sc) + "<em>" + cur.name + "</em></h4>"), row = el("div", o.ch[0].css ? "sw" : "chips");
      o.ch.forEach(function (c) {
        var b = el("button", c.id === e[o.key] ? "on" : "", c.css ? "" : c.name); b.title = c.name; b.setAttribute("aria-label", oname(o, sc) + ": " + c.name); b.setAttribute("aria-pressed", c.id === e[o.key]); if (c.css) b.style.background = c.css;
        b.onclick = function () {
          if (c.id === eff(sc)[o.key] && !(o.only && !Object.keys(o.only).every(function (k) { return eff(sc)[k] === o.only[k]; }))) return;
          each(row.children, function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); box.querySelector("h4 em").textContent = c.name;      /* (shown at once; the picture follows) */
          if (o.only) Object.keys(o.only).forEach(function (k) { choose(sc, k, o.only[k]); }); choose(sc, o.key, c.id);
          requestAnimationFrame(function () { summary(); panel(); render(); });
        }; row.appendChild(b);      /* (a carpet colour brings the carpet back) */
      });
      box.appendChild(row);
      if (bath && !allBaths) box.appendChild(el("p", "where", "Only in the " + v.name.toLowerCase()));
      else if (sc && !bath) box.appendChild(el("p", "where", "Not a bathroom choice: it applies to the whole home"));
      else if (v.veil && v.veil.keys.indexOf(o.key) >= 0 && Object.keys(v.veil.when).every(function (k) { return e[k] === v.veil.when[k]; })) box.appendChild(el("p", "where", v.veil.note));      /* (a choice hidden behind another one in this picture) */
      else if (o.note) box.appendChild(el("p", "where", o.note));
      O.appendChild(box);
    });
    if (!shown.length) O.appendChild(el("div", "opt", "<h4>Nothing to choose in this view</h4>"));
    var lk = el("div", "opt looks", "<h4>Or start from a whole look</h4>"), lr = el("div", "chips"), cat = v.kind || "int";      /* a whole scheme in one tap; every choice can still be changed afterwards */
    (S.looks || []).filter(function (l) { return l.cat === cat; }).forEach(function (l) {
      var same = S.opts.filter(function (o) { return o.cat === cat; }).every(function (o) { return state[o.key] === (l.set[o.key] || D[o.key]); }), b = el("button", same ? "on" : "", l.name);
      b.onclick = function () { S.opts.forEach(function (o) { if (o.cat === cat) state[o.key] = l.set[o.key] || D[o.key]; }); panel(); summary(); render(); }; lr.appendChild(b);
    });
    lk.appendChild(lr); lk.appendChild(el("p", "where", cat === "ext" ? "Sets every outside choice at once." : "Sets every inside choice at once, except the bathrooms.")); O.appendChild(lk);
    O.scrollTop = keepTop;
  }
  /* every selection as rows of [group, choice, changed?, category, swatch css]: the house, then the bathrooms (one line when all share a choice, a line per bathroom when they differ) */
  function rows() {
    var R = S.opts.filter(function (o) { return !o.bathonly; }).map(function (o) { return [o.name, cname(o.key, state[o.key]), state[o.key] !== D[o.key], o.cat, ccss(o.key, state[o.key])]; });
    S.opts.forEach(function (o) {
      if (!BK[o.key] || !o.bname) return; var vals = BATHS.map(function (b) { return bathVal(b.id, o.key); });
      if (vals.every(function (x) { return x === vals[0]; })) R.push(["Bathrooms: " + o.bname.toLowerCase(), cname(o.key, vals[0]), vals[0] !== D[o.key], "bath", ccss(o.key, vals[0])]);
      else BATHS.forEach(function (b, i) { if (b.keys.indexOf(o.key) >= 0) R.push([b.name + ": " + o.bname.toLowerCase(), cname(o.key, vals[i]), vals[i] !== D[o.key], "bath", ccss(o.key, vals[i])]); });
    });
    return R;
  }
  function hashOf() {
    var h = Object.keys(D).filter(function (k) { return state[k] !== D[k]; }).map(function (k) { return k + "." + state[k]; });
    Object.keys(state).forEach(function (k) { if (k.indexOf(":") > 0) h.push(k + "." + state[k]); }); return h.join(",");
  }
  function summary(from3d) {
    var R = rows(), nc = R.filter(function (r) { return r[2]; }).length;
    $("sum").innerHTML = R.map(function (r) { return "<li" + (r[2] ? ' class="chg"' : "") + "><b>" + r[0] + ":</b> " + r[1] + "</li>"; }).join("");
    $("sumN").textContent = nc ? nc + " changed" : "as first shown";
    $("homeN").textContent = nc ? nc + " changed so far, shown in every picture" : S.opts.length + " choices, shown in every picture"; $("mineN").textContent = nc ? nc + " choice" + (nc > 1 ? "s" : "") + " changed" : "As first shown"; HOME.mark();
    var h = hashOf(); try { history.replaceState(history.state, "", location.pathname + location.search + (h ? "#d=" + h : "")); } catch (e) { }
    try { localStorage.setItem("sj-design", h); } catch (e) { }
    var f3 = $("f3d"); if (f3 && f3.contentWindow && from3d !== true) f3.contentWindow.postMessage({ sj: h }, "*");
    if (view !== "hero") topPaint();
    roomsPaint();
  }
  S.views.forEach(function (v) { var b = el("button", "", '<img loading="lazy" decoding="async" alt="" src="v/' + v.id + '/base-s.jpg"><span>' + v.name + "</span>"); b.dataset.v = v.id; b.onclick = function () { setView(v.id); }; $("views").appendChild(b); });
  /* hold to see the home as the plans draw it, release to come back to your choices */
  var cmpOn = false;
  (function () { var b = $("bCmp"), down = function (e) { e.preventDefault(); if (!baseImg || baseView !== view) return; cmpOn = true; ctx.putImageData(baseImg, 0, 0); b.classList.add("on"); $("cmpTag").classList.add("on"); },
      up = function () { if (!cmpOn) return; cmpOn = false; if (last) ctx.putImageData(last, 0, 0); b.classList.remove("on"); $("cmpTag").classList.remove("on"); };
    b.addEventListener("pointerdown", down); ["pointerup", "pointerleave", "pointercancel"].forEach(function (n) { b.addEventListener(n, up); }); b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    b.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); }); b.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); }); })();

  /* ---------- the drawing viewer: one sheet at a time, pinch, wheel or buttons to zoom, drag to move ---------- */
  var viewer = (function () {
    var pv = $("pv"), stage = $("pvStage"), im = $("pvImg"), list = [], at = 0, s = 1, fitW = 0, ratio = 1.5, tx = 0, ty = 0, k = 1, MAXW = 5600, pts = {}, pinch = null, lastTap = 0, wheelT = 0, opener = null;
    function size() { var r = stage.getBoundingClientRect(); return { w: r.width, h: r.height }; }
    function fit() { var z = size(); fitW = Math.min(z.w - 16, (z.h - 16) * ratio); s = 1; k = 1; var w = fitW, h = w / ratio; tx = (z.w - w) / 2; ty = (z.h - h) / 2; apply(true); }
    function maxS() { return Math.max(1, MAXW / fitW); }
    function clamp() {
      var z = size(), w = fitW * s * k, h = w / ratio, m = 40;
      if (w <= z.w) tx = (z.w - w) / 2; else tx = Math.min(m, Math.max(z.w - w - m, tx));
      if (h <= z.h) ty = (z.h - h) / 2; else ty = Math.min(m, Math.max(z.h - h - m, ty));
    }
    function apply(commit) {
      if (commit) { s = Math.max(1, Math.min(maxS(), s * k)); k = 1; im.style.width = (fitW * s).toFixed(1) + "px"; im.style.height = (fitW * s / ratio).toFixed(1) + "px"; }
      clamp(); im.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + k.toFixed(4) + ")";
      $("pvZoom").textContent = Math.round(s * k * 100) + "%";
    }
    function zoomAt(f, cx, cy, commit) {             /* zoom by f about the stage point cx, cy */
      var cur = s * k, nt = Math.max(1, Math.min(maxS(), cur * f)); f = nt / cur;
      tx = cx - (cx - tx) * f; ty = cy - (cy - ty) * f; k *= f; apply(commit);
    }
    function load(i) {
      at = (i + list.length) % list.length; var it = list[at];
      $("pvNum").textContent = it.num; $("pvTitle").textContent = it.title; $("pvPos").textContent = (at + 1) + " / " + list.length;
      var pdf = $("pvPdf"); if (it.pdf) { pdf.href = it.pdf; pdf.hidden = false; pdf.setAttribute("download", it.num + ".pdf"); } else pdf.hidden = true;
      pv.classList.add("loading"); im.onload = function () { if (!it.ratio && im.naturalWidth) { ratio = im.naturalWidth / im.naturalHeight; fit(); } pv.classList.remove("loading"); };
      ratio = it.ratio || 1.5; im.alt = it.num + " " + it.title; im.src = typeof it.src === "function" ? it.src() : it.src; fit();
      $("pvPrev").disabled = $("pvNext").disabled = list.length < 2;
      if (it.pdf) { var nx = list[(at + 1) % list.length]; if (nx && nx.src && typeof nx.src === "string") { var pre = new Image(); pre.src = nx.src; } }
    }
    function open(items, i) { list = items; opener = document.activeElement; pv.classList.add("on"); document.documentElement.classList.add("lock"); load(i || 0); $("pvX").focus(); }
    function close() { pv.classList.remove("on"); document.documentElement.classList.remove("lock"); im.removeAttribute("src"); if (opener && opener.focus) opener.focus(); }
    $("pvX").onclick = close; $("pvPrev").onclick = function () { load(at - 1); }; $("pvNext").onclick = function () { load(at + 1); };
    $("pvIn").onclick = function () { var z = size(); zoomAt(1.6, z.w / 2, z.h / 2, true); }; $("pvOut").onclick = function () { var z = size(); zoomAt(1 / 1.6, z.w / 2, z.h / 2, true); }; $("pvFit").onclick = fit;
    stage.addEventListener("wheel", function (e) { e.preventDefault(); var r = stage.getBoundingClientRect(), f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)); zoomAt(f, e.clientX - r.left, e.clientY - r.top, false); clearTimeout(wheelT); wheelT = setTimeout(function () { apply(true); }, 160); }, { passive: false });
    stage.addEventListener("pointerdown", function (e) {
      stage.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var ids = Object.keys(pts);
      if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
      if (ids.length === 1) { var now = Date.now(); if (now - lastTap < 300) { var r = stage.getBoundingClientRect(); if (s * k > 1.05) fit(); else zoomAt(2.6, e.clientX - r.left, e.clientY - r.top, true); lastTap = 0; } else lastTap = now; }
    });
    stage.addEventListener("pointermove", function (e) {
      var p = pts[e.pointerId]; if (!p) return; var ids = Object.keys(pts), r = stage.getBoundingClientRect();
      if (ids.length === 1) { tx += e.clientX - p.x; ty += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; apply(false); return; }
      p.x = e.clientX; p.y = e.clientY; var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (pinch && pinch.d > 0) { tx += mx - pinch.mx; ty += my - pinch.my; zoomAt(d / pinch.d, mx - r.left, my - r.top, false); }
      pinch = { d: d, mx: mx, my: my };
    });
    function up(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) pinch = null; if (!Object.keys(pts).length) apply(true); }
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    document.addEventListener("keydown", function (e) {
      if (!pv.classList.contains("on")) return; var z = size();
      if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") load(at - 1); else if (e.key === "ArrowRight") load(at + 1);
      else if (e.key === "+" || e.key === "=") zoomAt(1.6, z.w / 2, z.h / 2, true); else if (e.key === "-") zoomAt(1 / 1.6, z.w / 2, z.h / 2, true); else if (e.key === "0") fit();
    });
    window.addEventListener("resize", function () { if (pv.classList.contains("on")) fit(); });
    return { open: open };
  })();

  /* ---------- the construction drawings: every sheet to look at here, and to download ---------- */
  (function () {
    var Z = window.SJSET, box = $("drawings"); if (!Z || !box) { if (box) box.style.display = "none"; return; }
    if ($("tSheets")) $("tSheets").textContent = "Floor plans and " + Z.sheets.length + " sheets";
    $("dlead").textContent = Z.sheets.length + " sheets, " + Z.size + ": architectural, electrical, plumbing and mechanical. " + Z.status + " (issued " + Z.issued + "). Tap a sheet to look at it closely.";
    var tabs = [["All", ""], ["Architectural", "GA"], ["Electrical", "E"], ["Plumbing", "P"], ["Mechanical", "M"]], cur = "";
    var items = Z.sheets.map(function (sh) { return { num: sh.num, title: sh.title, src: sh.svg, pdf: sh.pdf, ratio: 1.5, disc: sh.num[0] }; });
    function grid() {
      var g = $("dgrid"); g.innerHTML = ""; var shown = items.filter(function (it) { return !cur || cur.indexOf(it.disc) >= 0; });
      shown.forEach(function (it, i) {
        var c = el("figure", "dcard", '<button type="button" aria-label="Look at ' + it.num + " " + it.title + '"><img loading="lazy" decoding="async" alt="" src="set/thumb/' + it.num + '.webp"></button><figcaption><b>' + it.num + "</b><span>" + it.title + '</span><a href="' + it.pdf + '" download="' + it.num + '.pdf" aria-label="Download ' + it.num + ' as a PDF">PDF</a></figcaption>');
        c.querySelector("button").onclick = function () { viewer.open(shown, i); }; g.appendChild(c);
      });
    }
    tabs.forEach(function (t) {
      var n = items.filter(function (it) { return !t[1] || t[1].indexOf(it.disc) >= 0; }).length, b = el("button", t[1] === cur ? "on" : "", t[0] + " <small>" + n + "</small>"); b.setAttribute("aria-pressed", t[1] === cur);
      b.onclick = function () { cur = t[1]; each($("dtabs").children, function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); grid(); }; $("dtabs").appendChild(b);
    });
    grid();
    $("dsets").innerHTML = Z.sets.map(function (st, i) { return '<a class="dl' + (i ? "" : " main") + '" href="' + st.file + '" download><b>' + st.name + "</b><span>" + st.count + " sheet" + (st.count > 1 ? "s" : "") + ", PDF, " + st.mb + " MB</span></a>"; }).join("");
  })();

  /* ---------- my design as a PDF: every view drawn in the choices made, with its choices and swatches, written here in the browser ---------- */
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(src)); }; document.head.appendChild(s); }); }
  var pdfRun = 0;
  function pdfUI(on) { $("pdfdlg").classList.toggle("on", on); document.documentElement.classList.toggle("lock", on); }
  function pdfStep(done, total, label) { $("pdfBar").style.width = Math.round(done / total * 100) + "%"; $("pdfMsg").textContent = label; }
  async function planShot(p) {                              /* a floor plan as a picture for the PDF */
    var url = URL.createObjectURL(new Blob([p.svg], { type: "image/svg+xml" })), im = await img(url), W = 2200, H = Math.round(W * (im.naturalHeight || 2) / (im.naturalWidth || 3));
    var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H); URL.revokeObjectURL(url);
    var b = await new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.9); }); return { name: p.name, note: p.note, w: W, h: H, data: new Uint8Array(await b.arrayBuffer()) };
  }
  function veiled(v, e) { return v.veil && Object.keys(v.veil.when).every(function (k) { return e[k] === v.veil.when[k]; }) ? v.veil.keys : []; }
  function pdfItems(v, st) {                                /* a view's choices for its page: its own first; none that the picture cannot show */
    var hide = veiled(v, st), r = function (o) { return (v.scope && BK[o.key] ? 0 : 2) + (o.cat === v.kind ? 0 : 1); };
    if (v.keys.indexOf("bf") >= 0 && st.bf === "u") hide = v.keys.filter(function (k) { return k !== "bf"; });      /* (an unfinished lower level has no finishes to show) */
    return S.opts.filter(function (o) { return v.keys.indexOf(o.key) >= 0 && hide.indexOf(o.key) < 0; }).map(function (o, i) { return [r(o), i, o]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; })
      .map(function (t) { var o = t[2]; return [oname(o, v.scope), cname(o.key, st[o.key]), st[o.key] !== D[o.key], ccss(o.key, st[o.key])]; });
  }
  function pdfViews() {                                     /* the rooms the book shows: a lower-level room left unfinished is left out (the lower level's own page says so) */
    return S.views.filter(function (v) { var e = eff(v.scope); var h = veiled(v, e); return !(h.length && v.keys.every(function (k) { return h.indexOf(k) >= 0 || v.veil.when[k] != null; })); });
  }
  async function makePDF() {
    if ($("pdfdlg").classList.contains("on")) return; var my = ++pdfRun, oc = document.createElement("canvas"), ox = oc.getContext("2d"), shots = [], views = pdfViews(), n = views.length, total = n + 3;
    $("pdfReady").hidden = true; $("pdfWork").hidden = false; $("pdfTitle").textContent = "Making your PDF"; pdfStep(0, total, "Getting ready"); pdfUI(true);
    try {
      await Promise.all([window.SJDesignPDF ? 0 : loadScript("design-pdf.js"), window.SJPDFFONTS ? 0 : loadScript("fonts/pdf-fonts.js"), window.qrcode ? 0 : loadScript("qrcode.js").catch(function () { })]);
      var FM = window.SJPDFFONTS, fonts = {};
      await Promise.all(Object.keys(FM).map(function (k) { return fetch(FM[k].file).then(function (r) { if (!r.ok) throw new Error(FM[k].file); return r.arrayBuffer(); }).then(function (b) { fonts[k] = { meta: FM[k], data: new Uint8Array(b) }; }); }));
      for (var i = 0; i < n; i++) {
        if (my !== pdfRun) return; var v = views[i]; pdfStep(i, total, "Drawing " + v.name + " (" + (i + 1) + " of " + n + ")");
        var m = await manOf(v.id), st = eff(v.scope), r = await CLIENT.run("pdf", v.id, m, st, false); if (my !== pdfRun) return; if (!r) throw new Error("cancelled");
        oc.width = m.w; oc.height = m.h; ox.putImageData(new ImageData(r.out, m.w, m.h), 0, 0);
        var jb = await new Promise(function (res) { oc.toBlob(res, "image/jpeg", 0.88); });
        var note = "";
        if (v.scope) note = S.opts.some(function (o) { return BK[o.key] && state[v.scope + ":" + o.key] != null; }) ? "This bathroom has choices of its own." : "Bathroom choices here are the ones set for all bathrooms.";
        if (v.keys.indexOf("bf") >= 0 && st.bf === "u") note = "The lower level is left unfinished, as drawn. Finished, it has a rec room with a wet bar, a home gym and a bath, each with its own page in this book.";
        else if (veiled(v, st).length) note = v.veil.note + ".";
        shots.push({ v: v, w: m.w, h: m.h, st: st, items: pdfItems(v, st), note: note, data: new Uint8Array(await jb.arrayBuffer()) });
        if (v.id !== view) CLIENT.trim("v/" + view + "/");      /* (one room's parts in memory at a time) */
      }
      pdfStep(n, total, "Adding the floor plans"); var plans = []; for (var j = 0; j < S.plans.length; j++) plans.push(await planShot(S.plans[j]));
      pdfStep(n + 2, total, "Writing the PDF"); await new Promise(function (res) { setTimeout(res, 30); });
      var R = rows();
      var out = window.SJDesignPDF({
        title: "The St. James", sub: S.sub, stats: S.stats, link: location.href, shots: shots, hero: shots.filter(function (s) { return s.v.id === "hero"; })[0] || shots[0], plans: plans, specs: S.specs, rows: R, fonts: fonts,
        changed: R.filter(function (r) { return r[2]; }).map(function (r) { return [r[0], r[1], r[4]]; }),
        date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
      });
      if (my !== pdfRun) return;
      var blob = out.blob; window.SJPDF = blob; var url = URL.createObjectURL(blob), name = "the-st-james-my-design.pdf";
      pdfStep(total, total, out.pages + " pages, " + (blob.size / 1048576).toFixed(1) + " MB");
      $("pdfTitle").textContent = "Your PDF is ready"; $("pdfWork").hidden = true; $("pdfReady").hidden = false;
      var a = $("pdfSave"); a.href = url; a.download = name; $("pdfOpen").href = url;
      var file = window.File ? new File([blob], name, { type: "application/pdf" }) : null, sh = $("pdfShare");
      sh.hidden = !(file && navigator.canShare && navigator.canShare({ files: [file] }));
      sh.onclick = function () { navigator.share({ files: [file], title: "The St. James: my design" }).catch(function () { }); };
      if (!COARSE) a.click();
    } catch (e) { console.error(e); if (my === pdfRun) { $("pdfTitle").textContent = "The PDF could not be made"; $("pdfMsg").textContent = "Please try again. If it keeps failing, try a computer, where there is more memory."; } }
  }
  $("bPdf").onclick = makePDF;
  $("pdfX").onclick = function () { pdfRun++; CLIENT.cancel("pdf"); pdfUI(false); };
  $("pdfdlg").addEventListener("click", function (e) { if (e.target === $("pdfdlg") && !$("pdfReady").hidden) pdfUI(false); });

  (function () {      /* how many designs there are */
    var n = 1, c = 0; S.opts.forEach(function (o) { n *= o.ch.length; c += o.ch.length; });
    var names = [[1e24, "septillion"], [1e21, "sextillion"], [1e18, "quintillion"], [1e15, "quadrillion"], [1e12, "trillion"], [1e9, "billion"], [1e6, "million"]], t = String(n);
    for (var i = 0; i < names.length; i++) if (n >= names[i][0]) { var q = n / names[i][0]; t = (q >= 100 ? Math.floor(q) : Math.floor(q * 10) / 10) + " " + names[i][1]; break; }
    $("combos").textContent = S.opts.length + " choices to make, " + c + " finishes and shapes to choose from: more than " + t + " combinations before the bathrooms are counted one by one, each shown as a picture built from real renders.";
  })();
  /* ---------- the home screen: whole looks as small pictures of the street view, each drawn here in that look; a tap sets every outside choice ---------- */
  var HOME = (function () {
    var box = $("homeLooks"), cards = []; if (!box) return { mark: function () { } };
    var L = (S.looks || []).filter(function (l) { return l.cat === "ext" && !/yard/i.test(l.name); });
    function stOf(l) { var st = {}; Object.keys(D).forEach(function (k) { st[k] = D[k]; }); Object.keys(l.set).forEach(function (k) { st[k] = l.set[k]; }); return st; }
    function same(l) { return S.opts.filter(function (o) { return o.cat === "ext"; }).every(function (o) { return state[o.key] === (l.set[o.key] || D[o.key]); }); }
    L.forEach(function (l) {
      var b = el("button", "look", '<span class="ph"><img loading="lazy" decoding="async" alt="" src="v/hero/base-s.jpg"><canvas width="480" height="300"></canvas></span><span class="nm">' + l.name.replace(/ \(as drawn\)/, "") + "</span>"); b.type = "button";
      b.onclick = function () { S.opts.forEach(function (o) { if (o.cat === "ext") state[o.key] = l.set[o.key] || D[o.key]; }); panel(); summary(); render(); window.scrollTo({ top: 0, behavior: REDUCE ? "auto" : "smooth" }); };
      box.appendChild(b); cards.push({ l: l, b: b, cv: b.querySelector("canvas"), done: !Object.keys(l.set).length });
    });
    async function draw() {
      if (!vw("hero")) return; var m = await manOf("hero"), tmp = document.createElement("canvas"); tmp.width = m.w; tmp.height = m.h;
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i]; if (c.done) continue;
        try { var r = await CLIENT.run("look", "hero", m, stOf(c.l), false); if (r) { tmp.getContext("2d").putImageData(new ImageData(r.out, m.w, m.h), 0, 0); c.cv.getContext("2d").drawImage(tmp, 0, 0, c.cv.width, c.cv.height); c.b.classList.add("drawn"); c.done = true; } } catch (e) { console.error(e); }
        await new Promise(function (res) { setTimeout(res, 40); });
      }
    }
    if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); draw(); } }, { rootMargin: "300px" }); io.observe(box); } else draw();
    $("lookN").textContent = L.length + " looks";
    return { mark: function () { cards.forEach(function (c) { var on = same(c.l); c.b.classList.toggle("on", on); c.b.setAttribute("aria-pressed", on); }); } };
  })();
  $("bPdf2").onclick = makePDF;
  $("bReset").onclick = function () { Object.keys(state).forEach(function (k) { if (k.indexOf(":") > 0) delete state[k]; else state[k] = D[k]; }); panel(); summary(); render(); };
  $("bSave").onclick = function () { (last ? (function () { var c = document.createElement("canvas"); c.width = last.width; c.height = last.height; c.getContext("2d").putImageData(last, 0, 0); return c; })() : cv).toBlob(function (bl) { var a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = "st-james-" + view + ".jpg"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, "image/jpeg", 0.92); };
  $("bLink").onclick = function () { var t = location.href, b = $("bLink"), lab = b.querySelector("span"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { lab.textContent = "Link copied"; setTimeout(function () { lab.textContent = "Copy link"; }, 2200); }, function () { prompt("Copy this link", t); }); };
  summary();
  (function () { var h = HASH0, t = h && !/^d=/.test(h) && document.getElementById(h), sec = t && t.closest("[data-view]"); if (qv) goView("studio", null, false); else if (sec) { goView(sec.dataset.view, null, false); if (document.querySelector('[data-view="' + sec.dataset.view + '"]') !== t) { var n = 0, tick = function () { window.scrollTo(0, t.getBoundingClientRect().top + window.pageYOffset - (window.innerWidth > 900 ? 70 : 8)); if (++n < 3) setTimeout(tick, 500); }; setTimeout(tick, 120); } } })();
  if (qv) setView(qv); else
  if (S.views.length) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); if (!VSET) setView(S.views[0].id); } }, { rootMargin: "600px" }); io.observe($("studio")); }
  else $("studio").style.display = "none";
})();
