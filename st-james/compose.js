/* The St. James compositor: one view in one set of choices, combined pixel by pixel from the view's layers (see studio.js).
   Shared by the page and its worker so both draw the very same pixels. decode(url, w, h) gives a picture's RGBA bytes at w x h. */
(function (G) {
  "use strict";
  G.SJComposer = function (decode, D) {
  var cache = {}, lru = [];
  function keep(k) { var i = lru.indexOf(k); if (i >= 0) lru.splice(i, 1); lru.push(k); while (lru.length > 40) delete cache[lru.shift()]; }
  function pix(url, w, h) {                                 /* decoded RGBA of a picture at w x h (the last 40 are kept) */
    keep(url); if (cache[url]) return cache[url];
    return cache[url] = decode(url, w, h).catch(function (e) { delete cache[url]; throw e; });
  }
  function chans(url, w, h) {                               /* a mask picture as three one-byte planes */
    var k = "m:" + url; keep(k); if (cache[k]) return cache[k];
    return cache[k] = decode(url, w, h).then(function (d) {
      var n = w * h, P = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)];
      for (var i = 0, j = 0; i < n; i++, j += 4) { P[0][i] = d[j]; P[1][i] = d[j + 1]; P[2][i] = d[j + 2]; }
      return P;
    }).catch(function (e) { delete cache[k]; throw e; });
  }
  function key(ks, st) { return ks.map(function (k) { return st[k]; }).join("-"); }
  /* One view in one set of choices. Returns { out, base } (RGBA bytes), or null when `alive` says the answer is no longer wanted. */
  async function compose(vid, m, state, alive) {
    var W = m.w, H = m.h, G = m.groups, vurl = function (f) { return "v/" + vid + "/" + f; };
    var REG = m.regs || ["sc", "pst", "dr", "fp", "sr"].filter(function (k) { return G[k]; }), REGKEYS = {}; REG.forEach(function (k) { G[k].keys.forEach(function (q) { REGKEYS[q] = 1; }); });
    var base = await pix(vurl(m.base), W, H); if (!alive()) return null;
    var out = new Uint8ClampedArray(base), patches = [], g, d, i, x, y;
    /* 1. choices that change shapes: the picture inside their rectangle, feathered into the base */
    for (var r = 0; r < REG.length; r++) {
      g = REG[r]; d = G[g]; if (!d || d.kind !== "region") continue;
      var ck = key(d.keys, state); if (ck === key(d.keys, D)) continue;
      var L = d.layers[ck + (d.deps.length ? "@" + key(d.deps, state) : "")]; if (!L) continue;
      var b = d.box, bw = b[2] - b[0], bh = b[3] - b[1], p = await pix(vurl(L.img), bw, bh); if (!alive()) return null;
      var F = 10, al = null;
      if (L.chg) for (var pk = 0; pk < patches.length; pk++) {      /* its rectangle runs into one already laid down: deep inside that one, only what this picture really changes goes over it (the bookcase beside the stair stays) */
        if (G[patches[pk].g].keys.every(function (k) { return d.deps.indexOf(k) >= 0; })) continue;      /* (this picture was made for that choice too: it simply goes over it) */
        var pb = patches[pk].box, ix0 = Math.max(b[0], pb[0]), iy0 = Math.max(b[1], pb[1]), ix1 = Math.min(b[2], pb[2]), iy1 = Math.min(b[3], pb[3]); if (ix1 <= ix0 || iy1 <= iy0) continue;
        if (!al) { al = new Uint8Array(bw * bh).fill(255); var CH = (await chans(vurl(L.chg), bw, bh))[0]; if (!alive()) return null; }
        for (y = iy0; y < iy1; y++) for (x = ix0; x < ix1; x++) {
          var dp = Math.min(pb[0] > 0 ? x - pb[0] : 1e9, pb[2] < W ? pb[2] - 1 - x : 1e9, pb[1] > 0 ? y - pb[1] : 1e9, pb[3] < H ? pb[3] - 1 - y : 1e9), e1 = dp >= 40 ? 0 : 255 * (1 - dp / 40), qi = (y - b[1]) * bw + x - b[0];
          al[qi] = Math.min(al[qi], Math.max(CH[qi], e1));
        }
      }
      for (y = 0; y < bh; y++) {
        var fy = Math.min(b[1] > 0 ? (y + 1) / F : 1, b[3] < H ? (bh - y) / F : 1, 1);
        for (x = 0; x < bw; x++) {
          var f = Math.min(fy, b[0] > 0 ? (x + 1) / F : 1, b[2] < W ? (bw - x) / F : 1), o = ((y + b[1]) * W + x + b[0]) * 4, q = (y * bw + x) * 4;
          if (al) f *= al[y * bw + x] / 255;
          if (f >= 1) { out[o] = p[q]; out[o + 1] = p[q + 1]; out[o + 2] = p[q + 2]; } else { out[o] += (p[q] - out[o]) * f; out[o + 1] += (p[q + 1] - out[o + 1]) * f; out[o + 2] += (p[q + 2] - out[o + 2]) * f; }
        }
      }
      patches.push({ box: b, masks: L.masks, al: al, g: g });
    }
    var PM = null; if (patches.length) { PM = new Uint8Array(W * H); patches.forEach(function (pt) { var bq = pt.box; for (var yq = bq[1]; yq < bq[3]; yq++) PM.fill(1, yq * W + bq[0], yq * W + bq[2]); }); }
    /* 2. the mask of a group for the shapes now chosen */
    var mc = {};
    var mask = async function (gg) {
      if (mc[gg] !== undefined) return mc[gg]; var e = m.masks[gg]; if (!e) return (mc[gg] = null);
      var a = (await chans(vurl(e[0]), W, H))[e[1]], cp = false;
      for (var k = 0; k < patches.length; k++) {
        var pm = patches[k].masks[gg]; if (!pm) continue; var bb = patches[k].box, w2 = bb[2] - bb[0], h2 = bb[3] - bb[1], c = (await chans(vurl(pm[0]), w2, h2))[pm[1]];
        if (!cp) { a = a.slice(); cp = true; }
        var pa = patches[k].al;
        for (var yy = 0; yy < h2; yy++) {
          if (!pa) { a.set(c.subarray(yy * w2, yy * w2 + w2), (yy + bb[1]) * W + bb[0]); continue; }
          for (var xx = 0; xx < w2; xx++) { var ai = pa[yy * w2 + xx], gi = (yy + bb[1]) * W + bb[0] + xx; a[gi] = ai === 255 ? c[yy * w2 + xx] : (c[yy * w2 + xx] * ai + a[gi] * (255 - ai)) / 255; }
        }
      }
      return (mc[gg] = a);
    };
    /* 3. parts in another finish: add (new - as first shown) wherever the part shows. Where the layers hold nothing for a pixel the part now covers
          (another arrangement of the house shows more of it), a transfer learned from the layers recolours what is there. */
    var cval = function (C, r8, g8, b8, res) {              /* the transfer's value for one colour */
      var NB = C.length, R = r8 / 255, Gc = g8 / 255, Bc = b8 / 255, tt = (0.3 * R + 0.59 * Gc + 0.11 * Bc) * NB - 0.5, i0 = Math.max(0, Math.min(NB - 1, Math.floor(tt))), i1 = Math.min(NB - 1, i0 + 1), ff = Math.max(0, Math.min(1, tt - i0)), a0 = C[i0], a1 = C[i1];
      for (var c2 = 0; c2 < 3; c2++) { var k0 = c2 * 4; res[c2] = ((a0[k0] * R + a0[k0 + 1] * Gc + a0[k0 + 2] * Bc + a0[k0 + 3]) * (1 - ff) + (a1[k0] * R + a1[k0 + 1] * Gc + a1[k0 + 2] * Bc + a1[k0 + 3]) * ff) * 255; }
    };
    var curve = function (C, o3, tm) {
      var NB = C.length, R = out[o3] / 255, Gc = out[o3 + 1] / 255, Bc = out[o3 + 2] / 255, tt = (0.3 * R + 0.59 * Gc + 0.11 * Bc) * NB - 0.5, i0 = Math.max(0, Math.min(NB - 1, Math.floor(tt))), i1 = Math.min(NB - 1, i0 + 1), ff = Math.max(0, Math.min(1, tt - i0)), a0 = C[i0], a1 = C[i1];
      for (var c2 = 0; c2 < 3; c2++) { var k0 = c2 * 4, v = (a0[k0] * R + a0[k0 + 1] * Gc + a0[k0 + 2] * Bc + a0[k0 + 3]) * (1 - ff) + (a1[k0] * R + a1[k0 + 1] * Gc + a1[k0 + 2] * Bc + a1[k0 + 3]) * ff; out[o3 + c2] += (v * 255 - out[o3 + c2]) * tm; }
    };
    for (g in G) {
      d = G[g]; if (d.kind !== "replace") continue;
      var rs = {}; Object.keys(D).forEach(function (k) { rs[k] = D[k]; }); d.deps.forEach(function (k) { if (REGKEYS[k]) rs[k] = state[k]; });
      var ref = key(d.keys, D) + (d.deps.length ? "@" + key(d.deps, rs) : ""), tgt = key(d.keys, state) + (d.deps.length ? "@" + key(d.deps, state) : "");
      if (key(d.keys, state) === key(d.keys, D) && ref === tgt) continue;
      var M = await mask(g); if (!alive()) return null; if (!M) continue;
      var Cv = d.curves && d.curves[key(d.keys, state)], done = Cv ? new Uint8Array(W * H) : null, pre = Cv && ref !== tgt ? out.slice() : null;
      if (ref !== tgt && d.layers[ref] && d.layers[tgt]) {
        var bx = d.box, w3 = bx[2] - bx[0], h3 = bx[3] - bx[1], A = await pix(vurl(d.layers[ref]), w3, h3), T = await pix(vurl(d.layers[tgt]), w3, h3);
        var vf = d.valid && d.valid[ref.indexOf("@") >= 0 ? ref.split("@")[1] : ""], V = vf ? (await chans(vurl(vf), w3, h3))[0] : null; if (!alive()) return null;
        for (y = 0; y < h3; y++) for (x = 0; x < w3; x++) {
          var pi = (y + bx[1]) * W + x + bx[0], mi = M[pi]; if (!mi) continue; var o2 = pi * 4, q2 = (y * w3 + x) * 4;
          if (V && V[y * w3 + x] < 128) continue;        /* the layers hold nothing here */
          if (done) done[pi] = 1;
          var dr = T[q2] - A[q2], dg = T[q2 + 1] - A[q2 + 1], db = T[q2 + 2] - A[q2 + 2];
          if (mi > 249) {                                /* fully this part: where the finish really differs, the new layer itself; where it does not (glass in a window whose frame changed), the picture stays as it is */
            var dm = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db)), w = dm <= 4 ? 0 : dm >= 14 ? 1 : (dm - 4) / 10, kk = 1; w = w * w * (3 - 2 * w);
            if (PM && PM[pi] && ref.indexOf("@") < 0) {     /* inside a changed shape's rectangle the light itself may have changed (a wall gone): the new layer takes the light of the picture as it now is */
              kk = (0.3 * out[o2] + 0.59 * out[o2 + 1] + 0.11 * out[o2 + 2] + 6) / (0.3 * A[q2] + 0.59 * A[q2 + 1] + 0.11 * A[q2 + 2] + 6); kk = Math.max(0.6, Math.min(1.6, kk));
              var ka = Math.abs(kk - 1), ks = ka <= 0.025 ? 0 : ka >= 0.07 ? 1 : (ka - 0.025) / 0.045; kk = 1 + (kk - 1) * ks;
            }
            out[o2] += dr + (T[q2] * kk - out[o2] - dr) * w; out[o2 + 1] += dg + (T[q2 + 1] * kk - out[o2 + 1] - dg) * w; out[o2 + 2] += db + (T[q2 + 2] * kk - out[o2 + 2] - db) * w;
          } else { var t = mi / 255; out[o2] += dr * t; out[o2 + 1] += dg * t; out[o2 + 2] += db * t; }
        }
      }
      if (Cv) {                                          /* (the transfer is learned over the whole picture: around each place it fills, it is first matched to what the layers gave there, so the two meet without a step) */
        var CE = 8, gw = Math.ceil(W / CE), gh = Math.ceil(H / CE), S4 = [new Float32Array(gw * gh), new Float32Array(gw * gh), new Float32Array(gw * gh), new Float32Array(gw * gh)], any = false, cv3 = [0, 0, 0];
        for (i = 0; i < W * H; i++) if (M[i] && !done[i]) { any = true; break; }
        if (any && pre) {
          for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
            i = y * W + x; if (!done[i] || M[i] < 250) continue; var o4 = i * 4, ci = (y / CE | 0) * gw + (x / CE | 0);
            cval(Cv, pre[o4], pre[o4 + 1], pre[o4 + 2], cv3); S4[0][ci] += out[o4] - cv3[0]; S4[1][ci] += out[o4 + 1] - cv3[1]; S4[2][ci] += out[o4 + 2] - cv3[2]; S4[3][ci] += 1;
          }
          var tmpB = new Float32Array(gw * gh), RB = 3;
          S4.forEach(function (a4) {                       /* (a wide, soft average: three passes each way) */
            for (var ps = 0; ps < 3; ps++) {
              var X, Y, k4, acc;
              for (Y = 0; Y < gh; Y++) for (X = 0; X < gw; X++) { acc = 0; for (k4 = Math.max(0, X - RB); k4 <= Math.min(gw - 1, X + RB); k4++) acc += a4[Y * gw + k4]; tmpB[Y * gw + X] = acc; }
              for (Y = 0; Y < gh; Y++) for (X = 0; X < gw; X++) { acc = 0; for (k4 = Math.max(0, Y - RB); k4 <= Math.min(gh - 1, Y + RB); k4++) acc += tmpB[k4 * gw + X]; a4[Y * gw + X] = acc; }
            }
          });
        }
        if (any) for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          i = y * W + x; if (!M[i] || done[i]) continue; var o5 = i * 4, t5 = M[i] / 255, c5 = (y / CE | 0) * gw + (x / CE | 0), n5 = S4[3][c5];
          cval(Cv, out[o5], out[o5 + 1], out[o5 + 2], cv3);
          if (n5 > 1e-3) { cv3[0] += Math.max(-40, Math.min(40, S4[0][c5] / n5)); cv3[1] += Math.max(-40, Math.min(40, S4[1][c5] / n5)); cv3[2] += Math.max(-40, Math.min(40, S4[2][c5] / n5)); }
          out[o5] += (cv3[0] - out[o5]) * t5; out[o5 + 1] += (cv3[1] - out[o5 + 1]) * t5; out[o5 + 2] += (cv3[2] - out[o5 + 2]) * t5;
        }
      }
    }
    /* 4. paint colours: the transfer learned from real renders of that colour, band by band of brightness */
    for (g in G) {
      d = G[g]; if (d.kind !== "paint") continue; if (d.only && !Object.keys(d.only).every(function (k) { return state[k] === d.only[k]; })) continue;
      var C = d.curves[key(d.keys, state)]; if (!C) continue; var Mp = await mask(g); if (!alive()) return null; if (!Mp) continue;
      for (i = 0; i < W * H; i++) { if (Mp[i]) curve(C, i * 4, Mp[i] / 255); }
    }
    /* 5. parts the home as first shown does not have (shutters): their picture goes over whatever is there, by how much of each pixel they cover */
    for (g in G) {
      d = G[g]; if (d.kind !== "addon") continue; var La = d.layers[key(d.keys, state) + (d.deps && d.deps.length ? "@" + key(d.deps, state) : "")]; if (!La) continue;
      var ba = d.box, wa = ba[2] - ba[0], ha = ba[3] - ba[1], Ta = await pix(vurl(La.img), wa, ha), Ma = (await chans(vurl(La.mask), wa, ha))[0]; if (!alive()) return null;
      for (y = 0; y < ha; y++) for (x = 0; x < wa; x++) {
        var ma = Ma[y * wa + x]; if (!ma) continue; var oa = ((y + ba[1]) * W + x + ba[0]) * 4, qa = (y * wa + x) * 4, ta = ma / 255;
        out[oa] += (Ta[qa] - out[oa]) * ta; out[oa + 1] += (Ta[qa + 1] - out[oa + 1]) * ta; out[oa + 2] += (Ta[qa + 2] - out[oa + 2]) * ta;
      }
    }
    return alive() ? { out: out, base: base } : null;
  }
  function trim(prefix) { Object.keys(cache).forEach(function (k) { if ((k.indexOf("m:") === 0 ? k.slice(2) : k).indexOf(prefix) !== 0) delete cache[k]; }); lru = lru.filter(function (k) { return cache[k]; }); }
  return { compose: compose, trim: trim, clear: function () { cache = {}; lru = []; } };
  };
})(typeof self !== "undefined" ? self : window);
