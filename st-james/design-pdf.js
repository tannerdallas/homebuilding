/* The St. James: "my design" as a PDF, written here in the browser (no server is asked).
   A landscape book set in Crimson Pro and IBM Plex Sans (embedded, see fonts/OFL.txt): a cover in the chosen finishes, the design at a glance,
   a page per room with its picture, its choices and its palette, every selection, the floor plans, the specifications and a link back to the design.
   Loaded by studio.js when the PDF is asked for. */
(function () {
  "use strict";
  /* WinAnsi codes 0x80-0x9F as Unicode (the rest of 32-255 is Latin-1) */
  var W80 = [0x20AC, 0, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017D, 0,
    0, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0, 0x017E, 0x0178];
  var UNI = {}; W80.forEach(function (u, i) { if (u) UNI[u] = 0x80 + i; });
  function enc(s) {                                         /* text as WinAnsi bytes, one per character */
    var o = ""; s = String(s);
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); o += String.fromCharCode((c >= 32 && c < 127) || (c >= 160 && c < 256) ? c : (UNI[c] || 63)); }
    return o;
  }
  function hexes(css) { return (String(css || "").match(/#[0-9a-f]{6}|#[0-9a-f]{3}\b/gi) || []).map(function (h) { if (h.length === 4) h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }); }
  function rgb(c) { return c.map(function (v) { return v.toFixed(3); }).join(" "); }
  function f2(n) { return (Math.round(n * 100) / 100).toString(); }

  window.SJDesignPDF = function (A) {
    /* A: { title, sub, stats, date, link, hero, shots: [{v, w, h, data, st, items, note}], rows: [[name, value, changed, cat, css]], changed: [[name, value, css]],
            plans: [{name, note, w, h, data}], specs, fonts: {serif, sans, sansM, sansB: {meta, data}} } */
    var PW = 792, PH = 612, M = 44, CW = PW - 2 * M, objs = [null], pages = [];
    var INK = "0.090 0.094 0.102", SOFT = "0.365 0.376 0.400", MUTE = "0.545 0.553 0.576", LINE = "0.886 0.875 0.843", PAPER = "0.969 0.961 0.941", ACC = "0.122 0.227 0.204", WHITE = "1 1 1";
    function add(body, stream) { objs.push({ body: body, stream: stream || null }); return objs.length - 1; }
    /* the fonts, embedded as TrueType with WinAnsi encoding */
    var F = {}, fid = 0;
    Object.keys(A.fonts).forEach(function (k) {
      var f = A.fonts[k], m = f.meta, tag = "SJ" + "ABCD".charAt(fid) + "FNT+";
      var ff = add("<< /Length " + f.data.length + " /Length1 " + f.data.length + " >>", f.data);
      var fd = add("<< /Type /FontDescriptor /FontName /" + tag + m.name + " /Flags " + m.flags + " /FontBBox [" + m.bbox.join(" ") + "] /ItalicAngle 0 /Ascent " + m.asc + " /Descent " + m.desc + " /CapHeight " + m.cap + " /StemV " + m.stemV + " /FontFile2 " + ff + " 0 R >>");
      var id = add("<< /Type /Font /Subtype /TrueType /BaseFont /" + tag + m.name + " /FirstChar 32 /LastChar 255 /Widths [" + m.w.join(" ") + "] /Encoding /WinAnsiEncoding /FontDescriptor " + fd + " 0 R >>");
      F[k] = { id: id, res: "F" + (++fid), w: m.w };
    });
    function tw(s, size, font, tc) { var w = F[font].w, t = 0, e = enc(s); for (var i = 0; i < e.length; i++) { var c = e.charCodeAt(i); t += c >= 32 ? w[c - 32] : 500; } return t * size / 1000 + (tc || 0) * e.length; }
    function wrap(s, size, font, width, tc) { var out = [], line = ""; String(s).split(/\s+/).forEach(function (w) { if (!w) return; var t = line ? line + " " + w : w; if (line && tw(t, size, font, tc) > width) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out; }
    function fit(s, size, font, width) { if (tw(s, size, font) <= width) return s; while (s.length > 1 && tw(s + "\u2026", size, font) > width) s = s.slice(0, -1); return s.replace(/\s+$/, "") + "\u2026"; }
    function page(kind) { var p = { ops: [], im: {}, links: [], kind: kind || "" }; pages.push(p); return p; }
    function T(p, x, y, size, font, s, col, tc) { p.ops.push("BT /" + F[font].res + " " + f2(size) + " Tf " + (tc ? f2(tc) + " Tc " : "") + (col || INK) + " rg " + f2(x) + " " + f2(y) + " Td (" + enc(s).replace(/([\\()])/g, "\\$1") + ") Tj" + (tc ? " 0 Tc" : "") + " ET"); }
    function TR(p, xr, y, size, font, s, col, tc) { T(p, xr - tw(s, size, font, tc), y, size, font, s, col, tc); }
    function TC(p, xc, y, size, font, s, col, tc) { T(p, xc - tw(s, size, font, tc) / 2, y, size, font, s, col, tc); }
    function cap(p, x, y, s, col, size) { T(p, x, y, size || 6.8, "sansB", String(s).toUpperCase(), col || MUTE, 0.7); }          /* a small letterspaced label */
    function rect(p, x, y, w, h, fill) { p.ops.push(fill + " rg " + f2(x) + " " + f2(y) + " " + f2(w) + " " + f2(h) + " re f"); }
    function line(p, x1, y1, x2, y2, col, lw) { p.ops.push((col || LINE) + " RG " + (lw || 0.5) + " w " + f2(x1) + " " + f2(y1) + " m " + f2(x2) + " " + f2(y2) + " l S"); }
    function rrPath(x, y, w, h, r) {                          /* a rounded rectangle, bottom-left at x, y */
      var k = r * 0.5523;
      return f2(x + r) + " " + f2(y) + " m " + f2(x + w - r) + " " + f2(y) + " l " + f2(x + w - r + k) + " " + f2(y) + " " + f2(x + w) + " " + f2(y + r - k) + " " + f2(x + w) + " " + f2(y + r) + " c " +
        f2(x + w) + " " + f2(y + h - r) + " l " + f2(x + w) + " " + f2(y + h - r + k) + " " + f2(x + w - r + k) + " " + f2(y + h) + " " + f2(x + w - r) + " " + f2(y + h) + " c " +
        f2(x + r) + " " + f2(y + h) + " l " + f2(x + r - k) + " " + f2(y + h) + " " + f2(x) + " " + f2(y + h - r + k) + " " + f2(x) + " " + f2(y + h - r) + " c " +
        f2(x) + " " + f2(y + r) + " l " + f2(x) + " " + f2(y + r - k) + " " + f2(x + r - k) + " " + f2(y) + " " + f2(x + r) + " " + f2(y) + " c h";
    }
    function circlePath(cx, cy, r) { return rrPath(cx - r, cy - r, 2 * r, 2 * r, r); }
    function imgObj(sh) { if (sh.id) return sh.id; sh.id = add("<< /Type /XObject /Subtype /Image /Width " + sh.w + " /Height " + sh.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + sh.data.length + " >>", sh.data); return sh.id; }
    function pic(p, sh, x, top, w, h, opt) {              /* the picture in the box (x, top, w x h): fitted, or filling it (crop); r rounds the corners */
      opt = opt || {}; var id = imgObj(sh), nm = "Im" + id, s = opt.crop ? Math.max(w / sh.w, h / sh.h) : Math.min(w / sh.w, h / sh.h), iw = sh.w * s, ih = sh.h * s;
      var ix = x + (w - iw) / 2, iy = top - h + (h - ih) / 2; p.im[nm] = id;
      var clip = opt.crop ? (opt.r ? rrPath(x, top - h, w, h, opt.r) : f2(x) + " " + f2(top - h) + " " + f2(w) + " " + f2(h) + " re") : (opt.r ? rrPath(ix, iy, iw, ih, opt.r) : "");
      p.ops.push("q " + (clip ? clip + " W n " : "") + f2(iw) + " 0 0 " + f2(ih) + " " + f2(ix) + " " + f2(iy) + " cm /" + nm + " Do Q");
      return { x: ix, y: iy, w: iw, h: ih };
    }
    function swatch(p, cx, cy, r, css) {                  /* a finish as a disc: its colours as slices, a hairline round it */
      var cs = hexes(css); if (!cs.length) return false; cs = cs.slice(0, 3);
      p.ops.push("q " + circlePath(cx, cy, r) + " W n");
      var w = 2 * r / cs.length; cs.forEach(function (c, i) { p.ops.push(rgb(c) + " rg " + f2(cx - r + i * w) + " " + f2(cy - r) + " " + f2(w + 0.3) + " " + f2(2 * r) + " re f"); });
      p.ops.push("Q 0.75 0.74 0.71 RG 0.5 w " + circlePath(cx, cy, r) + " S"); return true;
    }
    function tile(p, x, y, w, h, css) {                   /* a finish as a rounded tile */
      var cs = hexes(css); if (!cs.length) return false; cs = cs.slice(0, 3);
      p.ops.push("q " + rrPath(x, y, w, h, 5) + " W n");
      var sw = w / cs.length; cs.forEach(function (c, i) { p.ops.push(rgb(c) + " rg " + f2(x + i * sw) + " " + f2(y) + " " + f2(sw + 0.3) + " " + f2(h) + " re f"); });
      p.ops.push("Q 0.80 0.79 0.76 RG 0.5 w " + rrPath(x, y, w, h, 5) + " S"); return true;
    }
    function dot(p, cx, cy, r, col) { p.ops.push(col + " rg " + circlePath(cx, cy, r) + " f"); }
    function head(p, kicker, title, note) {               /* the top of a page: a small label, the title in the serif */
      cap(p, M, PH - M - 2, kicker, ACC); TR(p, PW - M, PH - M - 2, 7.5, "sans", A.title, MUTE);
      T(p, M, PH - M - 34, 27, "serif", title, INK);
      if (note) T(p, M + tw(title, 27, "serif") + 12, PH - M - 34, 9.5, "sans", note, SOFT);
      return PH - M - 54;
    }
    /* a list of choices: a disc for the finish, a label above the value; returns where it stopped */
    function choices(p, items, x, top, w, minY, o) {
      o = o || {}; var y = top, size = o.size || 9.6, rowH, i;
      for (i = 0; i < items.length; i++) {
        var it = items[i], vls = wrap(it[1], size, it[2] ? "sansM" : "sans", w - 26).slice(0, 2); rowH = 12 + vls.length * (size + 2.6) + 7;
        if (y - rowH < minY) return { y: y, stop: i };
        var hasSw = swatch(p, x + 7, y - 15.5, 7, it[3]);
        if (!hasSw) p.ops.push("0.80 0.79 0.76 RG 0.6 w " + circlePath(x + 7, y - 15.5, 6.5) + " S");
        var lab = fit(String(it[0]).toUpperCase(), 6.4, "sansB", (w - 30) - 0.7 * String(it[0]).length);
        cap(p, x + 22, y - 9, lab, it[2] ? ACC : MUTE, 6.4);
        vls.forEach(function (l, j) { T(p, x + 22, y - 9 - (size + 3) - j * (size + 2.6), size, it[2] ? "sansM" : "sans", l, INK); });
        if (it[2]) dot(p, x + w - 3, y - 7, 2.4, ACC);
        y -= rowH; if (o.rules !== false && i < items.length - 1) line(p, x + 22, y + 4, x + w, y + 4);
      }
      return { y: y, stop: i };
    }
    var date = A.date, changed = A.changed;

    /* ---- cover ---- */
    var p = page("cover"), HH = 332;
    pic(p, A.hero, 0, PH, PW, HH, { crop: true });
    var y = PH - HH - 46;
    cap(p, M, y + 6, "My design  ·  " + date, ACC);
    T(p, M, y - 38, 46, "serif", A.title, INK);
    var sl = wrap(A.sub, 10.5, "sans", 440); sl.forEach(function (l, i) { T(p, M, y - 66 - i * 15, 10.5, "sans", l, SOFT); });
    var sy = y - 66 - sl.length * 15 - 20, colW = 440 / A.stats.length;
    line(p, M, sy + 12, M + 440, sy + 12);
    A.stats.forEach(function (s, i) {
      var cx = M + i * colW; if (i) line(p, cx - 1, sy - 26, cx - 1, sy + 4);
      T(p, cx + (i ? 8 : 0), sy - 10, 17, "serif", s[0], INK);
      wrap(String(s[1]).toUpperCase(), 5.9, "sansB", colW - 12, 0.45).slice(0, 2).forEach(function (l, j) { T(p, cx + (i ? 8 : 0), sy - 21 - j * 7.6, 5.9, "sansB", l, MUTE, 0.45); });
    });
    var qs = 104, qx = PW - M - qs, qy = y + 4;
    var q = null; try { q = window.qrcode && qrcode(0, "M"); if (q) { q.addData(A.link); q.make(); } } catch (e) { q = null; }
    if (q) {
      var n = q.getModuleCount(), m = qs / (n + 2), ops = [];
      for (var r = 0; r < n; r++) { var c0 = -1; for (var c = 0; c <= n; c++) { var dk = c < n && q.isDark(r, c); if (dk && c0 < 0) c0 = c; if (!dk && c0 >= 0) { ops.push(f2(qx + m * (c0 + 1)) + " " + f2(qy - m * (r + 2)) + " " + f2(m * (c - c0)) + " " + f2(m + 0.04) + " re"); c0 = -1; } } }
      p.ops.push(INK + " rg " + ops.join(" ") + " f"); p.links.push([qx, qy - qs, qx + qs, qy, A.link]);
      TC(p, qx + qs / 2, qy - qs - 12, 7.5, "sansB", "Scan to open this design", INK); TC(p, qx + qs / 2, qy - qs - 22, 7.5, "sans", "with every choice in place", MUTE);
    }
    dot(p, M + 3, M + 3, 2.6, ACC);
    T(p, M + 11, M, 8.5, "sansM", changed.length ? changed.length + " choice" + (changed.length > 1 ? "s" : "") + " changed from the home as first shown" : "Every choice is as the home was first shown", INK);

    /* ---- at a glance ---- */
    var pg = page("glance"), yg = head(pg, "Summary", "Your design at a glance") - 8, gx = M, gw = 470;
    cap(pg, gx, yg, changed.length ? "What you changed" : "Nothing changed yet", ACC); line(pg, gx, yg - 6, gx + gw, yg - 6, INK, 0.6); yg -= 20;
    if (!changed.length) wrap("Every page shows the home with the finishes it was first drawn with. Choose finishes in the design studio and they appear here.", 10, "sans", gw).forEach(function (l, i) { T(pg, gx, yg - 10 - i * 14, 10, "sans", l, SOFT); });
    else {
      var cols = 3, cg = 16, cwid = (gw - cg * (cols - 1)) / cols, ch = 76, shown = 0;
      changed.forEach(function (it, i) {
        var col = i % cols, row = Math.floor(i / cols), x = gx + col * (cwid + cg), top = yg - row * (ch + 12);
        if (top - ch < M + 24) return; shown++;
        if (!tile(pg, x, top - 34, cwid, 34, it[2])) { pg.ops.push(PAPER + " rg " + rrPath(x, top - 34, cwid, 34, 5) + " f"); TC(pg, x + cwid / 2, top - 21, 9, "serif", "Aa", MUTE); }
        cap(pg, x, top - 46, fit(String(it[0]).toUpperCase(), 6.2, "sansB", cwid - 0.7 * String(it[0]).length), MUTE, 6.2);
        wrap(it[1], 9.5, "sansM", cwid).slice(0, 2).forEach(function (l, j) { T(pg, x, top - 58 - j * 12, 9.5, "sansM", l, INK); });
      });
      if (shown < changed.length) T(pg, gx, M + 8, 8.5, "sans", "And " + (changed.length - shown) + " more: see All selections.", SOFT);
      yg -= Math.ceil(shown / cols) * (ch + 12) - 12;
    }
    var glanceEnd = changed.length ? yg : yg - 30;

    /* ---- a page per room ---- */
    var firstRoom = pages.length + 1, nViews = A.shots.length;
    (function () {                                       /* on the summary page: every room as a small picture, each a link to its page */
      var per = nViews > 16 ? 10 : 8, rowsN = Math.ceil(nViews / per), w = (CW - (per - 1) * 10) / per, h = w * 10 / 16, rh = h + 26, gy = Math.min(glanceEnd - 22, 318);
      if (gy - 22 - rowsN * rh < M + 18) return;
      cap(pg, M, gy, "Rooms in this book", ACC); line(pg, M, gy - 6, PW - M, gy - 6, INK, 0.6);
      A.shots.forEach(function (sh, i) {
        var x = M + (i % per) * (w + 10), top = gy - 16 - Math.floor(i / per) * rh;
        pic(pg, sh, x, top, w, h, { crop: true, r: 4 });
        var nm = fit(sh.v.name, 7.4, "sans", w - 15); T(pg, x, top - h - 10, 7.4, "sans", nm, INK); TR(pg, x + w, top - h - 10, 7.4, "sansM", String(firstRoom + i), MUTE);
        pg.links.push([x, top - h - 14, x + w, top, null, firstRoom + i - 1]);
      });
    })();
    A.shots.forEach(function (sh, k) {
      var p = page("room"), v = sh.v, items = sh.items, top = head(p, (v.kind === "ext" ? "Outside" : "Inside") + "  ·  " + (k + 1) + " of " + nViews, v.name) - 6;
      var pw = 478, ph = pw * sh.h / sh.w;
      pic(p, sh, M, top, pw, ph, { r: 7 });
      var rx = M + pw + 26, rw = PW - M - rx;
      cap(p, rx, top - 2, items.length ? (v.kind === "ext" ? "In this view" : "In this room") : "Nothing to choose here", ACC); line(p, rx, top - 8, PW - M, top - 8, INK, 0.6);
      var res = choices(p, items, rx, top - 12, rw, M + 26), rest = items.slice(res.stop);
      var by = top - ph - 22;
      if (rest.length) {                                   /* more choices than the column holds: they go on under the picture */
        cap(p, M, by, "More in this " + (v.kind === "ext" ? "view" : "room"), ACC); line(p, M, by - 6, M + pw, by - 6, INK, 0.6);
        var half = Math.ceil(rest.length / 2); choices(p, rest.slice(0, half), M, by - 10, pw / 2 - 12, M + 26); choices(p, rest.slice(half), M + pw / 2 + 12, by - 10, pw / 2 - 12, M + 26);
      } else {
        var seen = [], pal = items.filter(function (it) {      /* (one tile per colour: near-identical finishes, such as three blacks, show once) */
          var cs = hexes(it[3]); if (!cs.length) return false; var a = [0, 1, 2].map(function (j) { return cs.reduce(function (t, c) { return t + c[j]; }, 0) / cs.length; });
          if (seen.some(function (b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.07; })) return false; seen.push(a); return true;
        });
        if (pal.length >= 2) {                             /* the room's palette, under the picture */
          cap(p, M, by, "Palette", ACC); line(p, M, by - 6, M + pw, by - 6, INK, 0.6);
          var nt = Math.min(pal.length, 6), tg = 10, tw2 = (pw - tg * (nt - 1)) / nt;
          pal.slice(0, nt).forEach(function (it, i) {
            var x = M + i * (tw2 + tg), cl = wrap(String(it[0]).toUpperCase(), 5.8, "sansB", tw2 - 2, 0.7).slice(0, 2); tile(p, x, by - 62, tw2, 46, it[3]);
            cl.forEach(function (l, j) { cap(p, x, by - 74 - j * 7.4, l, MUTE, 5.8); });
            wrap(it[1], 8.2, "sans", tw2).slice(0, 2).forEach(function (l, j) { T(p, x, by - 85 - (cl.length - 1) * 7.4 - j * 10, 8.2, "sans", l, INK); });
          });
        }
      }
      if (sh.note) wrap(sh.note, 8.2, "sans", rw).forEach(function (l, i) { T(p, rx, Math.max(M + 14, res.y - 14) - i * 10.5, 8.2, "sans", l, MUTE); });
    });

    /* ---- every selection ---- */
    var firstAll = pages.length + 1, groups = [["Outside", "ext"], ["Inside", "int"], ["Bathrooms", "bath"]], colWA = (CW - 2 * 22) / 3;
    var pa = page("all"), yTop = head(pa, "Every choice", "All selections") - 8, ya = yTop, colA = 0;
    function nextCol() { colA++; ya = yTop; if (colA > 2) { pa = page("all"); yTop = ya = head(pa, "Every choice, continued", "All selections") - 8; colA = 0; } }
    groups.forEach(function (gp) {
      var it = A.rows.filter(function (r) { return r[3] === gp[1]; }).map(function (r) { return [r[0], r[1], r[2], r[4]]; }); if (!it.length) return;
      if (ya - 70 < M + 26) nextCol();
      var xg = M + colA * (colWA + 22);
      T(pa, xg, ya - 14, 15, "serif", gp[0], INK); line(pa, xg, ya - 21, xg + colWA, ya - 21, INK, 0.6); ya -= 24;
      while (it.length) {
        var rr2 = choices(pa, it, M + colA * (colWA + 22), ya, colWA, M + 26, { size: 8.8 }); it = it.slice(rr2.stop); ya = rr2.y - 10;
        if (it.length) nextCol();
      }
      ya -= 8;
    });
    dot(pa, M + 2.5, M + 9.5, 2.4, ACC); T(pa, M + 9, M + 7, 7.8, "sans", "Changed from the home as first shown", MUTE);

    /* ---- floor plans ---- */
    var firstPlan = pages.length + 1;
    A.plans.forEach(function (pl) {
      var p = page("plan"), top = head(p, "Floor plans", pl.name, pl.note) - 10;
      p.ops.push(PAPER + " rg " + rrPath(M, M + 20, CW, top - M - 20, 8) + " f");
      pic(p, pl, M + 16, top - 14, CW - 32, top - M - 20 - 28);
    });

    /* ---- specifications ---- */
    var firstSpec = pages.length + 1, ps = page("spec"), ysTop = head(ps, "From the plan set", "Specifications") - 8, yS = ysTop, colS = 0, csw = (CW - 2 * 22) / 3;
    A.specs.forEach(function (sp) {
      var lines = []; sp.items.forEach(function (it) { wrap(it, 8.4, "sans", csw - 12).forEach(function (l, i) { lines.push([l, i === 0]); }); });
      var need = 30 + lines.length * 11 + 12;
      if (yS - need < M + 26) { colS++; yS = ysTop; if (colS > 2) { ps = page("spec"); ysTop = yS = head(ps, "From the plan set, continued", "Specifications") - 8; colS = 0; } }
      var xs = M + colS * (csw + 22); T(ps, xs, yS - 14, 13.5, "serif", sp.h, INK); line(ps, xs, yS - 20, xs + csw, yS - 20, INK, 0.6); yS -= 32;
      lines.forEach(function (l) { if (l[1]) dot(ps, xs + 2, yS - 5, 1.4, MUTE); T(ps, xs + 10, yS - 8, 8.4, "sans", l[0], l[1] ? INK : INK); yS -= 11; });
      yS -= 14;
    });

    /* ---- about ---- */
    var pn = page("notes"), yn = head(pn, "Notes", "About this document") - 10, nw = 430;
    var notes = ["The pictures are computer renderings made from the plan set, drawn here in your browser in the finishes you chose. Finishes are examples for planning; the plan set and the builder's contract govern.",
      "Where a bathroom has choices of its own, its page shows them. Choices that a picture cannot show (behind a closed wall, or on a lower level left unfinished) are listed in All selections.",
      "The construction drawings (architectural, electrical, plumbing and mechanical: 22 sheets) can be looked at and downloaded on the St. James page."];
    notes.forEach(function (t) { var ls = wrap(t, 10, "sans", nw); ls.forEach(function (l, i) { T(pn, M, yn - 12 - i * 14.5, 10, "sans", l, INK); }); yn -= ls.length * 14.5 + 12; });
    cap(pn, M, yn - 14, "Open this design", ACC); line(pn, M, yn - 20, M + nw, yn - 20, INK, 0.6);
    var lk = wrap(A.link.replace(/([\/#,&])/g, "$1 "), 8.5, "sans", nw).map(function (l) { return l.replace(/ /g, ""); });
    lk.slice(0, 7).forEach(function (l, i) { T(pn, M, yn - 34 - i * 11.5, 8.5, "sans", l, ACC); }); pn.links.push([M, yn - 34 - 11.5 * Math.min(7, lk.length) + 6, M + nw, yn - 22, A.link]);
    if (q) {
      var n2 = q.getModuleCount(), qs2 = 120, m2 = qs2 / (n2 + 2), qx2 = PW - M - qs2, qy2 = PH - M - 70, ops2 = [];
      for (var r2 = 0; r2 < n2; r2++) { var d0 = -1; for (var c2 = 0; c2 <= n2; c2++) { var dk2 = c2 < n2 && q.isDark(r2, c2); if (dk2 && d0 < 0) d0 = c2; if (!dk2 && d0 >= 0) { ops2.push(f2(qx2 + m2 * (d0 + 1)) + " " + f2(qy2 - m2 * (r2 + 2)) + " " + f2(m2 * (c2 - d0)) + " " + f2(m2 + 0.04) + " re"); d0 = -1; } } }
      pn.ops.push(INK + " rg " + ops2.join(" ") + " f"); pn.links.push([qx2, qy2 - qs2, qx2 + qs2, qy2, A.link]);
      TC(pn, qx2 + qs2 / 2, qy2 - qs2 - 12, 7.5, "sansB", "Scan to open this design", INK);
    }

    /* contents, on the summary page */
    var toc = [["Cover", 1], ["Your design at a glance", 2], ["Rooms and views", firstRoom], ["All selections", firstAll], ["Floor plans", firstPlan], ["Specifications", firstSpec], ["About this document", pages.length]];
    var tx = PW - M - 196, ty = PH - M - 62 - 8; cap(pg, tx, ty, "Contents", ACC); line(pg, tx, ty - 6, PW - M, ty - 6, INK, 0.6);
    toc.forEach(function (t, i) { var yy = ty - 24 - i * 21; T(pg, tx, yy, 10, "sans", t[0], INK); TR(pg, PW - M, yy, 10, "serif", String(t[1]), INK); if (i < toc.length - 1) line(pg, tx, yy - 8, PW - M, yy - 8); pg.links.push([tx, yy - 6, PW - M, yy + 12, null, t[1] - 1]); });

    /* ---- write the file ---- */
    var fontRes = Object.keys(F).map(function (k) { return "/" + F[k].res + " " + F[k].id + " 0 R"; }).join(" ");
    var pagesId = add(""), kids = pages.map(function () { return add(""); });
    pages.forEach(function (p, i) {
      if (p.kind !== "cover") {
        line(p, M, M - 12, PW - M, M - 12); T(p, M, M - 24, 7.2, "sans", A.title + "  ·  My design  ·  " + date, MUTE);
        TR(p, PW - M, M - 24, 7.2, "sansM", (i + 1) + " / " + pages.length, MUTE);
      }
      var body = p.ops.join("\n"), cid = add("<< /Length " + body.length + " >>", body), an = p.links.map(function (l) {
        var rc = "<< /Type /Annot /Subtype /Link /Rect [" + l.slice(0, 4).map(function (n) { return n.toFixed(1); }).join(" ") + "] /Border [0 0 0] ";
        return add(rc + (l[4] ? "/A << /S /URI /URI (" + enc(l[4]).replace(/([\\()])/g, "\\$1") + ") >> >>" : "/Dest [" + kids[l[5]] + " 0 R /Fit] >>"));
      });
      var xo = Object.keys(p.im).map(function (k) { return "/" + k + " " + p.im[k] + " 0 R"; }).join(" ");
      objs[kids[i]].body = "<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 " + PW + " " + PH + "] /Contents " + cid + " 0 R /Resources << /Font << " + fontRes + " >> /XObject << " + xo + " >> >>" + (an.length ? " /Annots [" + an.map(function (a) { return a + " 0 R"; }).join(" ") + "]" : "") + " >>";
    });
    objs[pagesId].body = "<< /Type /Pages /Count " + kids.length + " /Kids [" + kids.map(function (k) { return k + " 0 R"; }).join(" ") + "] >>"; var pid = pagesId;
    var cat = add("<< /Type /Catalog /Pages " + pid + " 0 R /PageLayout /SinglePage /ViewerPreferences << /DisplayDocTitle true >> >>"), info = add("<< /Title (" + enc(A.title + ": my design") + ") /Creator (The St. James design studio) >>");
    var chunks = [], off = 0, xref = [];
    function put(x) { var u; if (typeof x === "string") { u = new Uint8Array(x.length); for (var i = 0; i < x.length; i++) u[i] = x.charCodeAt(i) & 255; } else u = x; chunks.push(u); off += u.length; }
    put("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
    for (var i = 1; i < objs.length; i++) { xref[i] = off; put(i + " 0 obj\n" + objs[i].body + "\n"); if (objs[i].stream) { put("stream\n"); put(objs[i].stream); put("\nendstream\n"); } put("endobj\n"); }
    var xo2 = off, xr = "xref\n0 " + objs.length + "\n0000000000 65535 f \n"; for (i = 1; i < objs.length; i++) xr += ("0000000000" + xref[i]).slice(-10) + " 00000 n \n";
    put(xr + "trailer\n<< /Size " + objs.length + " /Root " + cat + " 0 R /Info " + info + " 0 R >>\nstartxref\n" + xo2 + "\n%%EOF\n");
    return { blob: new Blob(chunks, { type: "application/pdf" }), pages: pages.length };
  };
})();
