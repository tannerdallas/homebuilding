/* The St. James: the studio's pictures are combined here, off the page's own thread, so the page stays smooth while a picture is being drawn.
   The arithmetic is compose.js, the same file the page falls back to. Each request names a channel (the studio, the street picture, a room, the PDF):
   a newer request on a channel ends the older one, as the page used to. */
importScripts("compose.js");
var composer = null, D = null, latest = {};
function decode(url, w, h) {
  return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.blob(); })
    .then(function (b) { return createImageBitmap(b); })
    .then(function (bm) {
      var c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bm, 0, 0, w, h); bm.close && bm.close();
      return x.getImageData(0, 0, w, h).data;
    });
}
var ok = false;
try { ok = typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined" && !!new OffscreenCanvas(1, 1).getContext("2d"); } catch (e) { ok = false; }
self.postMessage({ type: "ready", ok: ok });
self.onmessage = function (e) {
  var q = e.data;
  if (q.type === "init") { D = q.D; composer = SJComposer(decode, D); return; }
  if (q.type === "cancel") { latest[q.ch] = -1; return; }
  if (q.type === "trim") { if (composer) composer.trim(q.keep || "\u0000"); return; }
  if (q.type !== "compose" || !composer) return;
  latest[q.ch] = q.id;
  var alive = function () { return latest[q.ch] === q.id; };
  composer.compose(q.vid, q.m, q.state, alive).then(function (r) {
    if (!r || !alive()) { self.postMessage({ type: "done", id: q.id, ch: q.ch, out: null }); return; }
    var out = r.out.buffer, base = null, tr = [out];
    if (q.wantBase) { base = new Uint8ClampedArray(r.base).buffer; tr.push(base); }
    self.postMessage({ type: "done", id: q.id, ch: q.ch, out: out, base: base, w: q.m.w, h: q.m.h }, tr);
  }, function (err) { self.postMessage({ type: "done", id: q.id, ch: q.ch, out: null, error: String(err && err.message || err) }); });
};
