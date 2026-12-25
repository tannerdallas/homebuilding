/* The St. James: what comes standard with the home, as a walk from the street to behind the walls, and what each part saves the buyer from doing.
   Every stop is drawn on this house: its own pictures, the floor plans (taken from site.js, so they stay the plans the page shows) and the lot.
   Nothing here asks a server for anything but the page's own pictures; the drawings are SVG and canvas, built when the page loads and animated only while they are on screen.
   The list itself (window.SJ.included) is also read by the design studio's summary, the PDF and the specifications. */
(function () {
  "use strict";
  var S = window.SJ, root = document.getElementById("included"); if (!S || !root) return;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function each(list, f) { Array.prototype.forEach.call(list, f); }
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); }, REDUCE = mq("(prefers-reduced-motion: reduce)");
  var FONT = '"DM Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';

  /* ---------- the stops: where you are standing, what it does for you, the job it takes off your list, and the equipment that is installed ----------
     stop: its name in the row at the top; h, lead, facts: what the buyer gets out of it; off: the job nobody has to do; why: a figure and whose it is; kit: the equipment. */
  var STOPS = [
    { k: "street", stop: "Lights", at: "From the street", h: "Holiday lights, and nobody on a ladder",
      lead: "They sit under the roofline, out of sight by day. At night, pick a color or a scene from your phone.",
      facts: [["All year", "nothing to hang, nothing to store"], ["75 scenes", "for holidays and game days"], ["By itself", "on and off at the times you set"]],
      off: "Hang the holiday lights, then take them down",
      why: ["During the holidays, decorating sends about 160 people a day to the emergency room.", "U.S. Consumer Product Safety Commission, 2024"],
      kit: ["Govee Permanent Outdoor Lights Pro, 100 ft: 60 lights at 50 lumens each, rated IP67 for weather", "Color, warm white and cool white from every light", "Scenes and timers in the app; works with Alexa, Google Assistant and Matter", "A switched outlet in the soffit, so no cord runs down the wall"],
      name: "Roofline lighting", line: "Permanent color lights across the front, set from your phone" },
    { k: "door", stop: "Doors", at: "At the front door", h: "See who is there, and let the right people in",
      lead: "The doorbell puts the porch on your phone. The front door and the garage entry open with a code, your phone or a key.",
      facts: [["Answer", "the door from anywhere"], ["Share", "a code with a sitter, guest or contractor"], ["Check", "that both doors are locked, from bed"]],
      off: "Change the locks and cut spare keys",
      why: ["Three in ten American adults have had a package stolen.", "Security.org package theft report, 2026"],
      kit: ["Ring Wired Doorbell 4K Pro, hardwired", "Two Schlage Encode Plus deadbolts with built-in Wi-Fi, on the front door and the door from the garage: keypad, phone, Apple home key or key", "ANSI Grade 1, the highest residential security rating", "Lock, unlock and check either door from anywhere"],
      name: "Video doorbell and keypad locks", line: "4K doorbell, and keypad deadbolts on the front door and the door from the garage" },
    { k: "yard", stop: "Cameras", at: "Around the house", h: "The house keeps watch for you",
      lead: "Cameras and floodlights wake when something moves outside. An alarm sounds if a door opens when it should not, and your phone tells you.",
      facts: [["Every side", "front, back and both side yards"], ["Every door", "a sensor on all four outside doors"], ["One app", "for doorbell, cameras and alarm"]],
      off: "Buy cameras, climb up and mount them",
      why: ["76% of home buyers want security cameras, 36 points more than ten years ago.", "National Association of Home Builders, 2024"],
      kit: ["Ring Floodlight Cam 4K Pro, hardwired, over the driveway and at the back of the house", "Two Ring Outdoor Cam Plus (2K), one on each side of the house", "Ring Alarm 8-piece kit: base station with siren and backup battery, keypad, four door sensors, motion detector, range extender", "Doorbell, cameras and alarm in one app; recording and professional monitoring need a plan from the maker"],
      name: "Cameras and alarm", line: "Five outdoor cameras and an alarm on the four outside doors" },
    { k: "wifi", stop: "Wi-Fi", at: "In every room", h: "Strong Wi-Fi on all three floors",
      lead: "Each level has its own access point in the ceiling, wired back to the router. Work in the office, stream in the basement, call from the far bedroom.",
      facts: [["3 levels", "covered, basement included"], ["No boxes", "or extenders in the hallway outlets"], ["500 Mbps", "what every room is laid out for"]],
      off: "Chase Wi-Fi dead spots with extenders",
      why: ["The average home with internet now has about 18 connected devices.", "Parks Associates, 2026"],
      kit: ["UniFi Cloud Gateway Fiber router", "Three UniFi U7 Lite ceiling access points (Wi-Fi 7), powered through their network cable", "UniFi Lite 8 PoE switch", "Cat6 cable to every access point, camera location and TV wall", "Internet service is yours to choose, and speed depends on it"],
      name: "Whole-home Wi-Fi 7", line: "A wired ceiling access point on each of the three levels" },
    { k: "audio", stop: "Music", at: "In the great room and kitchen", h: "Music in the ceiling, nothing on the shelf",
      lead: "Speakers sit flush in the great room and kitchen ceilings. Play either room, or both, from the music app already on your phone.",
      facts: [["No wires", "to hide or trip over"], ["Two rooms", "together, or each its own"], ["Any phone", "plays to them over Wi-Fi"]],
      off: "Find room for speakers and hide the wires",
      kit: ["Two WiiM Amp streaming amplifiers, one for each room, 60 W a channel", "Two pairs of in-ceiling speakers", "AirPlay 2, Google Cast and Spotify Connect", "Speaker wire run inside the walls"],
      name: "Ceiling speakers", line: "Great room and kitchen, played together or apart" },
    { k: "air", stop: "Comfort", at: "On each floor", h: "Comfortable on every floor, in any weather",
      lead: "A heat pump cools in summer and warms the mild days. A high-efficiency gas furnace takes over when it is truly cold. The house switches; you just pick a temperature.",
      facts: [["Two zones", "cool bedrooms, warm kitchen"], ["Quiet", "the furnace runs low most of the time"], ["Less gas", "for the same heat as an older furnace"]],
      off: "Replace a tired furnace or air conditioner",
      why: ["This furnace turns 96% of its gas into heat. Older systems manage 56% to 70%.", "Range for older systems: U.S. Department of Energy"],
      kit: ["High-efficiency gas furnace: 96% AFUE, two-stage, with a variable-speed blower", "Heat pump, 15.2 SEER2 or better, for cooling and for heat on milder days", "Two zones, each with its own damper: upstairs, and the main and lower levels", "Two ecobee Smart Thermostat Premium, in the foyer and the upper hall, each with a sensor for a second room", "Siri or Alexa built in; works with Apple Home, Alexa and SmartThings", "Sized for this house by a room-by-room load calculation"],
      name: "Two-zone heating and cooling", line: "Heat pump, 96% gas furnace and a smart thermostat for each zone" },
    { k: "fresh", stop: "Fresh air", at: "While you sleep", h: "Fresh, clean air with the windows shut",
      lead: "Stale air goes out and fresh air comes in, day and night, with most of the heat kept. A filter and a humidifier do the rest.",
      facts: [["Always on", "nothing to open, fill or empty"], ["Filtered", "dust, pollen, smoke and pet dander"], ["Not so dry", "kinder to winter skin and wood floors"]],
      off: "Fill a humidifier in every bedroom",
      why: ["Americans spend about 90% of their time indoors, where some pollutants are often two to five times higher than outside.", "U.S. Environmental Protection Agency"],
      kit: ["Energy recovery ventilator: fresh air around the clock, sized for the whole house", "MERV 13 filter for the whole house, the grade the EPA recommends for a better filter; the thermostat says when to change it", "Whole-house humidifier on the furnace, run from the thermostat", "Fans in both baths and the powder room, and a range hood ducted outside"],
      name: "Fresh air, filter and humidifier", line: "Whole-house ventilator, MERV 13 filter and humidifier" },
    { k: "water", stop: "Hot water", at: "In the shower", h: "Hot water that does not run out",
      lead: "A tankless heater warms water as you use it, so the last shower is as hot as the first. A pump keeps hot water close to the primary bath.",
      facts: [["Back to back", "showers stay hot"], ["No waiting", "at the primary bath"], ["No tank", "to run dry, or leak in the basement"]],
      off: "Shop for a bigger water heater",
      why: ["Tankless water heaters last about 20 years. Tank heaters last 10 to 15.", "U.S. Department of Energy"],
      kit: ["Condensing tankless gas water heater, 199,000 Btu/h", "Recirculation pump, with a return line from the primary bath", "A shut-off for every fixture, together on one manifold", "How many taps can run hot at once depends on their flow and on how cold the incoming water is"],
      name: "Tankless hot water", line: "Heats as you use it, with a pump that keeps the primary bath hot" },
    { k: "power", stop: "Backup power", at: "When the power goes out", h: "The street goes dark. Your house comes back on.",
      lead: "A standby generator on the natural gas line starts by itself and brings back the heat, the refrigerator, the lights and the Wi-Fi.",
      facts: [["Automatic", "even when nobody is home"], ["No gas cans", "it runs on the home's gas line"], ["16 circuits", "for what matters most"]],
      off: "Buy a generator and store the gas for it",
      why: ["The average U.S. electricity customer lost power for about 11 hours in 2024, nearly twice the yearly average of the decade before.", "U.S. Energy Information Administration, 2025"],
      kit: ["Generac Guardian 10 kW air-cooled standby generator (9 kW on natural gas)", "16-circuit automatic transfer switch: the circuits are chosen at the electrical walk-through, and it is not the whole house", "Status and maintenance alerts on your phone", "Pad and gas connection beside the house", "5-year limited warranty from the maker"],
      name: "Standby generator", line: "Automatic backup power on natural gas for 16 circuits" },
    { k: "garage", stop: "Garage", at: "In the garage", h: "Never drive back to check the garage door",
      lead: "Both doors run from your phone, tell you when one is left open, and can close on a schedule. A fast charger is on the wall for an electric car, now or later.",
      facts: [["Closed", "and your phone says so"], ["Charged", "a full car by morning"], ["Finished", "drywall, and a pressure-washer hookup"]],
      off: "Book an electrician for a car charger",
      why: ["Owners of electric cars do 86% of their charging at home.", "J.D. Power home charging study, 2026"],
      kit: ["Chamberlain or LiftMaster belt-drive openers with built-in Wi-Fi (myQ app) on both doors: open, close and check them from anywhere, an alert when a door is left open, a set time to close", "Emporia Classic Level 2 charger, hardwired at 48 A on its own 60 A circuit, with a 25 ft cable", "J1772 or NACS (Tesla) plug, chosen before the home is finished", "Schlage Encode Plus keypad deadbolt on the door into the house", "Drywalled walls and ceiling: 860 sq ft, three bays", "Pressure-washer hookup"],
      name: "Wi-Fi garage and car charger", line: "Doors you run from your phone, a 48 A charger, a keypad lock, drywall and a pressure-washer hookup" },
    { k: "walls", stop: "Wiring", at: "Behind the walls", h: "The part that is hard to add later",
      lead: "All of this runs on cable and heavy circuits pulled while the walls are open. In a finished house, that means cutting drywall, patching and painting.",
      facts: [["No holes", "to cut, patch and repaint"], ["Ready", "200 A service, and cable at every TV wall"], ["One shelf", "where all of it meets, by the panel"]],
      off: "Cut into finished walls to run cable",
      why: ["Home listings that mention hardwired Ethernet or Cat6 rose 66% from 2024 to 2025.", "Realtor.com Home Trends Report, 2025"],
      kit: ["Cat6 home runs to each access point, camera location and TV wall", "Speaker wire to each ceiling speaker", "Doorbell transformer and wiring at the front door", "Switched soffit outlet for the roofline lights", "60 A circuit to the charger; transfer switch and gas connection for the generator", "A shelf and outlet for the network equipment"],
      name: "Pre-wiring", line: "Cat6, speaker wire and heavy circuits already in the walls" }
  ];
  var ALSO = { k: "also", off: "Shop for appliances and wait for delivery", name: "Smart appliances", line: "Kitchen and laundry appliances from one maker, on one app" };
  S.included = { stops: STOPS, also: ALSO, list: STOPS.concat([ALSO]).map(function (s) { return { k: s.k, off: s.off, name: s.name, line: s.line }; }) };
  function lc(t) { return /^(Cat6|Wi-Fi|[A-Z0-9][A-Z0-9])/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }   /* for the middle of a sentence */
  if (S.specs) S.specs.splice(1, 0, { h: "Standard technology, comfort and power", items: S.included.list.map(function (x) { return x.name + ": " + lc(x.line); }) });
  if (S.foot) S.foot.push("The technology, comfort and power equipment on the Included page is standard with the home. The plan set and the basement picture were drawn before it was settled: they still show an air conditioner, a 50-gallon water heater and the car-charger circuit as an option, and are to be updated to match.");

  /* ---------- the page ---------- */
  var ART = {}, STAGES = [];
  function chips(ctl, items, pick, at) {                    /* a row of choices in a stage's control bar; returns a function that sets the one shown as chosen */
    var bs = items.map(function (it, i) { var b = el("button", i === (at || 0) ? "on" : "", it[1]); b.type = "button"; b.setAttribute("aria-pressed", i === (at || 0)); b.onclick = function () { set(i); pick(it[0], i); }; ctl.appendChild(b); return b; });
    function set(i) { bs.forEach(function (b, j) { b.classList.toggle("on", j === i); b.setAttribute("aria-pressed", j === i); }); }
    return set;
  }
  var TICK = '<i class="inc-tick" aria-hidden="true"></i>', COUNT = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen"];
  function build() {
    var top = el("div", "wrap inc-top", '<h2>It all comes with the house. Just move in.</h2><p class="lead">Cameras, Wi-Fi, backup power, endless hot water: bought, installed and working before you get the keys. None of it is an upgrade, and none of it is your job.</p><a class="inc-skip" href="#inc-done" data-k="done">See the whole list</a>');
    var rail = el("div", "inc-rail", '<div class="wrap"><div class="inc-stops" id="incStops" role="navigation" aria-label="What is included, from the street to behind the walls"></div></div>'), stops = rail.querySelector(".inc-stops");
    var body = el("div", "wrap"), list = S.included.list;
    root.appendChild(top); root.appendChild(rail); root.appendChild(body);
    STOPS.forEach(function (s, i) {
      var a = el("a", i ? "" : "on", s.stop); a.href = "#inc-" + s.k; a.dataset.k = s.k; stops.appendChild(a);
      var f = el("article", "inc-f"); f.id = "inc-" + s.k; f.dataset.k = s.k;
      var stage = el("div", "inc-stage inc-" + s.k), art = el("div", "inc-art"), ctl = el("div", "inc-ctl");
      stage.appendChild(art); stage.appendChild(ctl); f.appendChild(stage);
      var b = el("div", "inc-body", '<p class="inc-at">' + s.at + "</p><h3>" + s.h + '</h3><p class="inc-lead">' + s.lead + "</p>" +
        '<dl class="inc-facts">' + s.facts.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>"; }).join("") + "</dl>" +
        '<p class="inc-off">' + TICK + "<span><small>Off your list</small><s>" + s.off + "</s></span></p>" +
        (s.why ? '<p class="inc-why">' + s.why[0] + "<cite>" + s.why[1] + "</cite></p>" : "") +
        '<details class="inc-kit"><summary>Exactly what you get<i aria-hidden="true"></i></summary><ul>' + s.kit.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></details>");
      f.appendChild(b); body.appendChild(f);
      var api = null; try { api = ART[s.k] ? ART[s.k](art, ctl, stage) : null; } catch (e) { if (window.console) console.error(e); }
      if (!ctl.children.length) ctl.hidden = true;
      STAGES.push({ k: s.k, f: f, stage: stage, api: api || {}, seen: false });
    });
    var end = el("div", "inc-end", '<div class="inc-done"><h2><span>Your move-in list,</span> <span>already done</span></h2><p class="inc-lead">' + COUNT[list.length] + " jobs that usually start the week you move in. In a St. James, somebody has already done them.</p>" +
      '<ul class="inc-all">' + list.map(function (x) { var t = x.k === "also" ? "span" : "a"; return "<li><" + t + (x.k === "also" ? "" : ' href="#inc-' + x.k + '" data-k="' + x.k + '"') + ' class="r">' + TICK + "<span><s>" + x.off + "</s><b>" + x.name + "</b><em>" + x.line + "</em></span></" + t + "></li>"; }).join("") + "</ul></div>" +
      '<div class="inc-left"><h3>All that is left for you</h3><ul><li><b>Choose your finishes</b>Siding, cabinets, floors and fixtures. The pictures change as you choose.</li><li><b>Pick an internet provider</b>The equipment is in place for whichever one you like.</li><li><b>Bring your phone to the final walk-through</b>The apps go on it there, and you leave with everything working.</li></ul></div>' +
      '<div class="inc-next"><div><b>Now make it yours</b><span>The house is settled, and the finishes are still open. Choose yours and see them in every room.</span></div><div class="row"><button class="pill" type="button" data-go="studio">Choose your finishes</button><button class="pill line" type="button" id="incShare">Share this home</button><button class="pill line" type="button" id="incPdf">Download PDF</button></div></div>' +
      '<div class="inc-fine"><p>Equipment is named as specified in December 2026. If a model is no longer made when the home is built, one of equal or better performance takes its place. Product names belong to their owners and only identify the equipment. A figure credited to someone else is theirs, from the year shown.</p>' +
      "<p>Internet service, camera recording and professional alarm monitoring are not included. The generator backs up 16 chosen circuits, not the whole house. Charging time depends on the car. The drawings and the effects over the pictures show what the equipment does, not measurements; final locations are set on site.</p></div>");
    end.querySelector(".inc-done").id = "inc-done"; body.appendChild(end);
    /* a link to a stop, or to the list, scrolls to it under the row of stops */
    root.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[data-k]"); if (!a) return; e.preventDefault(); e.stopPropagation(); go(a.dataset.k); });
  }
  function offset() { return window.innerWidth > 900 ? 122 : 56; }
  function go(k, instant) {
    var t = document.getElementById("inc-" + k); if (!t) return;
    window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - offset(), behavior: instant || REDUCE ? "auto" : "smooth" });
  }
  function mark(k) {
    each(document.querySelectorAll("#incStops a"), function (a) { var on = a.dataset.k === k; if (on === a.classList.contains("on")) return; a.classList.toggle("on", on);
      if (on) { var box = a.parentNode; box.scrollTo({ left: Math.max(0, a.offsetLeft - (box.clientWidth - a.offsetWidth) / 2), behavior: REDUCE ? "auto" : "smooth" }); } });
  }
  function watch() {
    if (!window.IntersectionObserver) { STAGES.forEach(function (t) { t.stage.classList.add("live"); if (t.api.enter) t.api.enter(); if (t.api.show) t.api.show(); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var t = STAGES.filter(function (x) { return x.stage === e.target; })[0]; if (!t) return;
        t.stage.classList.toggle("live", e.isIntersecting);
        if (e.isIntersecting) { if (!t.seen && e.intersectionRatio > 0.35) { t.seen = true; if (t.api.enter) t.api.enter(); } if (t.api.show) t.api.show(); } else if (t.api.hide) t.api.hide(); });
    }, { threshold: [0, 0.35, 0.6] });
    STAGES.forEach(function (t) { io.observe(t.stage); });
    var tick = 0;                                           /* the row of stops follows the page */
    window.addEventListener("scroll", function () {
      if (tick || !root.classList.contains("on")) return; tick = requestAnimationFrame(function () {
        tick = 0; var y = offset() + 40, cur = STAGES[0].k; STAGES.forEach(function (t) { if (t.f.getBoundingClientRect().top <= y) cur = t.k; }); mark(cur);
      });
    }, { passive: true });
  }

  /* ---------- the street: the dusk picture, with the lights along the front roofline drawn over it ----------
     The runs follow the fascia in the picture (picture coordinates, 2000 x 1250): the stone gable, the gable behind it, the main eave, the low eave to its right,
     the porch and the garage's front gable. Sixty lights, as in a 100 ft set. */
  ART.street = function (art, ctl, stage) {
    var W = 2000, H = 1250;
    var RUNS = [[[219, 331], [428, 194], [611, 391], 12], [[503, 229], [678, 420], 6], [[686, 426], [913, 457], 10], [[890, 501], [1095, 528], 6], [[580, 621], [947, 650], 10], [[1090, 627], [1298, 511], [1466, 657], 16]];
    var SCENES = [["Warm white", ["#ffd9a6"]], ["Bright white", ["#f1f5ff"]], ["Holiday", ["#ff3b30", "#35d063"]], ["Fourth of July", ["#ff3b30", "#f4f6ff", "#3b7bff"]], ["Halloween", ["#ff8a1f", "#a259ff"]], ["Game day", ["#2f6dff", "#ffc62e"]], ["Off", []]];
    var L = [];
    RUNS.forEach(function (run) {
      var n = run[run.length - 1], pts = run.slice(0, -1), seg = [], total = 0;
      for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
      for (var j = 0; j < n; j++) {
        var at = (j + 0.5) / n * total, s = 0; while (s < seg.length - 1 && at > seg[s]) { at -= seg[s]; s++; }
        var q = at / seg[s]; L.push({ x: pts[s][0] + (pts[s + 1][0] - pts[s][0]) * q, y: pts[s][1] + (pts[s + 1][1] - pts[s][1]) * q, c: [255, 217, 166], a: 0, f: null, t: null, i: L.length });
      }
    });
    var order = L.slice().sort(function (a, b) { return a.x - b.x; }); order.forEach(function (l, i) { l.o = i; });
    function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
    var scene = el("div", "scene"), img = el("img"), cv = el("canvas"), ctx = cv.getContext("2d");
    img.alt = "The St. James from the street at dusk, with lights along the front roofline"; img.decoding = "async"; img.src = S.hero.night;
    scene.appendChild(img); scene.appendChild(cv); art.appendChild(scene);
    var k = 1, dpr = 1, raf = 0, cur = -1, lit = false;
    function size() { var r = scene.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, window.devicePixelRatio || 1); var w = Math.round(r.width * dpr), h = Math.round(w * H / W); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } k = w / W; draw(); }
    function draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = "lighter";
      var rw = Math.max(60 * k, 16 * dpr), rh = Math.max(10.5 * k, 3 * dpr), rc = Math.max(2.9 * k, 0.9 * dpr), drop = Math.max(30 * k, 8 * dpr);
      for (var i = 0; i < L.length; i++) {
        var l = L[i]; if (l.a < 0.01) continue; var x = l.x * k, y = l.y * k, c = l.c, col = Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]);
        var g = ctx.createRadialGradient(x, y + drop, 0, x, y + drop, rw); g.addColorStop(0, "rgba(" + col + "," + (0.3 * l.a).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + col + ",0)");   /* the wash on the wall below */
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + drop, rw, 0, 6.2832); ctx.fill();
        g = ctx.createRadialGradient(x, y, 0, x, y, rh); g.addColorStop(0, "rgba(" + col + "," + (0.9 * l.a).toFixed(3) + ")"); g.addColorStop(0.45, "rgba(" + col + "," + (0.32 * l.a).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + col + ",0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rh, 0, 6.2832); ctx.fill();
        ctx.fillStyle = "rgba(" + Math.round(c[0] * 0.4 + 153) + "," + Math.round(c[1] * 0.4 + 153) + "," + Math.round(c[2] * 0.4 + 153) + "," + l.a.toFixed(3) + ")"; ctx.beginPath(); ctx.arc(x, y, rc, 0, 6.2832); ctx.fill();
      }
    }
    function step(now) {
      raf = 0; var busy = false;
      L.forEach(function (l) {
        if (!l.t) return; var p = (now - l.t0) / 460; if (p < 0) { busy = true; return; }
        if (p >= 1) { l.c = l.t.c; l.a = l.t.a; l.t = null; return; } busy = true; var e = p * p * (3 - 2 * p);
        l.c = [l.f.c[0] + (l.t.c[0] - l.f.c[0]) * e, l.f.c[1] + (l.t.c[1] - l.f.c[1]) * e, l.f.c[2] + (l.t.c[2] - l.f.c[2]) * e]; l.a = l.f.a + (l.t.a - l.f.a) * e;
      });
      draw(); if (busy) raf = requestAnimationFrame(step);
    }
    function setScene(i) {
      cur = i; var cols = SCENES[i][1].map(rgb), now = performance.now();
      L.forEach(function (l) {
        var to = cols.length ? { c: cols[l.i % cols.length], a: 1 } : { c: l.c, a: 0 };
        if (REDUCE) { l.c = to.c; l.a = to.a; l.t = null; return; }
        l.f = { c: l.a < 0.02 ? to.c : l.c, a: l.a }; l.t = to; l.t0 = now + l.o * 9;
      });
      name.textContent = SCENES[i][0]; bs.forEach(function (b, j) { b.classList.toggle("on", j === i); b.setAttribute("aria-pressed", j === i); });
      if (REDUCE) draw(); else if (!raf) raf = requestAnimationFrame(step);
    }
    var sw = el("div", "inc-sw"), name = el("p", "inc-tag"), bs = []; name.setAttribute("aria-live", "polite"); art.appendChild(name);
    SCENES.forEach(function (sc, i) {
      var b = el("button", sc[1].length ? "" : "off"); b.type = "button"; b.title = sc[0]; b.setAttribute("aria-label", "Roofline lights: " + sc[0]); b.setAttribute("aria-pressed", "false");
      if (sc[1].length === 1) b.style.background = sc[1][0];
      else if (sc[1].length) b.style.background = "conic-gradient(" + sc[1].map(function (c, j) { return c + " " + (j * 360 / sc[1].length) + "deg " + ((j + 1) * 360 / sc[1].length) + "deg"; }).join(",") + ")";
      b.onclick = function () { setScene(i); }; sw.appendChild(b); bs.push(b);
    });
    ctl.appendChild(sw); name.textContent = "Off";
    window.addEventListener("resize", size); img.addEventListener("load", size);
    return { enter: function () { size(); if (!lit) { lit = true; setScene(0); } }, show: size };
  };

  /* ---------- shared by the drawn stops ----------
     Drawings are 800 x 500 and fill their stage; a narrow phone stage crops the sides, so everything that matters sits between x 70 and x 730.
     Three of them are drawn in feet on the floor plans' own grid (rear wall at y 0, front at the bottom, garage on the right). */
  var NS = "http://www.w3.org/2000/svg";
  function pic(art, inner, label, vb, fit) { var s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", vb || "0 0 800 500"); s.setAttribute("preserveAspectRatio", fit || "xMidYMid slice"); s.setAttribute("role", "img"); s.setAttribute("aria-label", label); s.innerHTML = inner; art.appendChild(s); return s; }
  function sayer(art, first) { var p = el("p", "inc-say", first || ""); p.setAttribute("aria-live", "polite"); art.appendChild(p); return function (h) { p.innerHTML = h; }; }
  function clock() { var ids = []; return { at: function (ms, f) { ids.push(setTimeout(f, REDUCE ? 0 : ms)); }, stop: function () { ids.forEach(clearTimeout); ids = []; } }; }
  function btn(ctl, text, cls, f) { var b = el("button", cls || "", text); b.type = "button"; b.onclick = function () { f(b); }; ctl.appendChild(b); return b; }
  function plan(i) {                                        /* a floor plan from site.js, reduced to its floors, walls and door openings */
    var d = document.createElement("div"), out = ""; d.innerHTML = S.plans[i].svg;
    each(d.querySelectorAll("rect,polygon"), function (n) {
      var c = n.getAttribute("class");
      if (c === "fl" || c === "w" || c === "dk") out += n.outerHTML;
      else if (!c && n.getAttribute("fill") === "#fff" && +n.getAttribute("width") < 40) { n.removeAttribute("fill"); n.setAttribute("class", "gp"); out += n.outerHTML; }
    });
    return out;
  }
  function line(pts) { return "M" + pts.map(function (p) { return p[0] + " " + p[1]; }).join("L"); }
  var HOUSE = "M0 0H48V22.83H61V48H48V50H28V33H11.83V37.33H0Z";

  /* ---------- the front door: the doorbell, the keypad deadbolt, and the phone they both report to ---------- */
  ART.door = function (art, ctl) {
    var t = clock(), state = "idle", h = '<defs><radialGradient id="incLamp"><stop offset="0" stop-color="#ffcf8f" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf8f" stop-opacity="0"/></radialGradient></defs>';
    for (var y = 60; y < 440; y += 38) h += '<path class="sid" d="M0 ' + y + 'H800"/>';
    h += '<circle fill="url(#incLamp)" cx="492" cy="150" r="118"/><path class="i-ln i-dim" d="M0 442H800"/>' +
      '<rect class="i-ln" x="246" y="88" width="168" height="354"/><rect class="slab" x="258" y="100" width="144" height="342"/>' +
      [0, 1, 2].map(function (i) { return '<rect class="lite" x="' + (272 + i * 33) + '" y="116" width="27" height="72" rx="2"/>'; }).join("") +
      '<rect class="i-ln i-dim" x="272" y="206" width="93" height="92"/><rect class="i-ln i-dim" x="272" y="314" width="93" height="108"/>' +
      '<rect class="i-ln" x="482" y="126" width="20" height="46" rx="6"/><circle class="lamp" cx="492" cy="150" r="6.5"/>' +
      /* the deadbolt: keypad, light and bolt */
      '<rect class="bolt" x="398" y="246" width="18" height="8" rx="2"/><rect class="kp" x="370" y="212" width="30" height="76" rx="7"/><circle class="led" cx="385" cy="223" r="3"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<circle class="kd k' + i + '" cx="' + (377 + (i % 3) * 8) + '" cy="' + (238 + Math.floor(i / 3) * 12) + '" r="2.5"/>'; }).join("") +
      '<circle class="i-ln" cx="385" cy="318" r="7"/><path class="i-ln" d="M385 318H362"/>' +
      /* the doorbell */
      '<circle class="i-ring r1" cx="448" cy="292" r="52"/><circle class="i-ring r2" cx="448" cy="292" r="52"/>' +
      '<rect class="bell" x="437" y="246" width="22" height="62" rx="9"/><circle class="lens" cx="448" cy="262" r="5"/><circle class="push" cx="448" cy="292" r="6.5"/>' +
      /* the phone */
      '<rect class="ph" x="560" y="64" width="168" height="372" rx="27"/><rect class="scr" x="568" y="72" width="152" height="356" rx="20"/>' +
      '<g class="p p-idle"><rect class="i-ln" x="628" y="196" width="32" height="26" rx="5"/><path class="i-ln" d="M635 196v-9a9 9 0 0 1 18 0v9"/><text class="i-lab" x="644" y="262" text-anchor="middle">Front door</text><text class="i-sm" x="644" y="288" text-anchor="middle">Locked</text></g>' +
      '<g class="p p-ring"><text class="i-lab" x="582" y="112">Front door</text><text class="i-sm" x="582" y="136">A visitor</text>' +
      '<clipPath id="incLive"><rect x="582" y="154" width="124" height="158" rx="13"/></clipPath><g clip-path="url(#incLive)"><rect class="live" x="582" y="154" width="124" height="158"/><circle class="who" cx="644" cy="216" r="21"/><path class="who" d="M600 316q0-62 44-62t44 62z"/></g>' +
      '<circle class="rec" cx="597" cy="169" r="4.5"/><text class="i-sm" x="607" y="175">Live</text><rect class="talk" x="582" y="328" width="124" height="38" rx="19"/><text class="tk" x="644" y="353" text-anchor="middle">Talk</text></g>' +
      '<g class="p p-open"><rect class="i-ln g" x="628" y="196" width="32" height="26" rx="5"/><path class="i-ln g" d="M635 196v-9a9 9 0 0 1 18 0"/><text class="i-lab" x="644" y="262" text-anchor="middle">Unlocked</text><text class="i-sm" x="644" y="288" text-anchor="middle">Guest code</text></g>';
    var sv = pic(art, h, "The front door with its video doorbell and keypad deadbolt, and a phone showing what they report");
    function set(s) { state = s; sv.setAttribute("class", "is-" + s); lock.textContent = s === "open" ? "Lock the door" : "Unlock with a code"; }
    btn(ctl, "Ring the doorbell", "go", function () { if (state === "open") return; t.stop(); set("ring"); t.at(7000, function () { if (state === "ring") set("idle"); }); });
    var lock = btn(ctl, "Unlock with a code", "", function () {
      t.stop(); if (state === "open") return set("idle");
      sv.classList.add("is-code"); t.at(1150, function () { set("open"); });
    });
    set("idle");
  };

  /* ---------- around the house: the lot from above, five cameras and the alarm's door sensors ---------- */
  ART.yard = function (art, ctl) {
    var CAM = [["door", 14.3, 33.4, 90, 66, 27], ["drive", 40, 50.4, 90, 46, 33], ["back", 38, -0.4, -90, 56, 33], ["side", -0.4, 31, -105, 30, 40], ["side2", 61.4, 45, -72, 30, 40]], RAD = Math.PI / 180;
    function cone(c) { var a0 = (c[3] - c[4]) * RAD, a1 = (c[3] + c[4]) * RAD, r = c[5]; return "M" + c[1] + " " + c[2] + "L" + (c[1] + r * Math.cos(a0)).toFixed(1) + " " + (c[2] + r * Math.sin(a0)).toFixed(1) + "A" + r + " " + r + " 0 0 1 " + (c[1] + r * Math.cos(a1)).toFixed(1) + " " + (c[2] + r * Math.sin(a1)).toFixed(1) + "Z"; }
    function sees(c, p) { var dx = p[0] - c[1], dy = p[1] - c[2], d = Math.hypot(dx, dy); if (d > c[5]) return false; var a = Math.atan2(dy, dx) / RAD - c[3]; a = ((a + 540) % 360) - 180; return Math.abs(a) <= c[4]; }
    var SEN = [[14.3, 33], [38.75, 22.83], [27.7, 0], [31.6, 0]], WAY = [[44, 92], [44, 60], [31, 47.5], [24, 43.6], [20, 40.6], [15.6, 35.6]];
    var h = '<g transform="translate(275 129) scale(4.1)"><rect class="road" x="-90" y="83" width="240" height="30"/><path class="drive" d="M29.5 50H48V48H59.5V83H29.5Z"/><path class="walk" d="M29.5 45.5C25 45.5 22 44.5 20.6 40.3"/>' +
      CAM.map(function (c) { return '<path class="cone c-' + c[0] + '" d="' + cone(c) + '"/>'; }).join("") +
      '<rect class="deck" x="23.67" y="-12" width="12" height="12"/><path class="hs" d="' + HOUSE + '"/><path class="in" d="M28 22.83V33M28 22.83H48"/><rect class="porch" x="11.83" y="33" width="16.17" height="7"/>' +
      '<circle class="i-ring al" cx="14.3" cy="27.5" r="9"/><circle class="i-ring al a2" cx="14.3" cy="27.5" r="9"/><circle class="base" cx="14.3" cy="27.5" r="1.3"/>' +
      SEN.map(function (s, i) { return '<rect class="sen s' + i + '" x="' + (s[0] - 1) + '" y="' + (s[1] - 1) + '" width="2" height="2" rx=".4"/>'; }).join("") +
      CAM.map(function (c) { return '<circle class="cam c-' + c[0] + '" cx="' + c[1] + '" cy="' + c[2] + '" r="1.5"/>'; }).join("") +
      '<text class="ft" x="38" y="-20">Back yard</text><text class="ft" x="-25" y="9">Side yard</text><text class="ft" x="86" y="9">Side yard</text><text class="ft" x="44.5" y="63">Driveway</text><text class="ft" x="-1" y="55">Front door</text>' +
      '<circle class="vis" cx="44" cy="92" r="1.9"/></g>' +
      '<circle class="cam" cx="88" cy="36" r="6.5"/><text class="i-sm" x="102" y="42">Camera</text><rect class="sen" x="82" y="56" width="12" height="12" rx="2.5"/><text class="i-sm" x="102" y="68">Door sensor</text>';
    var sv = pic(art, h, "The house and lot from above: cameras at the front door, the driveway, the back yard and both side yards, and sensors on the four outside doors");
    var say = sayer(art), vis = sv.querySelector(".vis"), t = clock(), raf = 0, IDLE = "Five cameras outside, a sensor on each outside door.";
    function hot(k, on) { each(sv.querySelectorAll(".c-" + k), function (n) { n.classList.toggle("hot", on); }); }
    function reset() { t.stop(); cancelAnimationFrame(raf); raf = 0; sv.removeAttribute("class"); CAM.forEach(function (c) { hot(c[0], false); }); say(IDLE); }
    var seg = [], total = 0; for (var i = 1; i < WAY.length; i++) { var d = Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]); seg.push(d); total += d; }
    function place(q) {
      var at = q * total, s = 0; while (s < seg.length - 1 && at > seg[s]) { at -= seg[s]; s++; }
      var f = Math.min(1, at / seg[s]), p = [WAY[s][0] + (WAY[s + 1][0] - WAY[s][0]) * f, WAY[s][1] + (WAY[s + 1][1] - WAY[s][1]) * f];
      vis.setAttribute("cx", p[0].toFixed(2)); vis.setAttribute("cy", p[1].toFixed(2));
      var dr = sees(CAM[1], p), fd = sees(CAM[0], p); hot("drive", dr); hot("door", fd);
      if (fd) say("<b>Doorbell.</b> Someone is at the front door, and your phone shows who."); else if (dr) say("<b>Driveway camera.</b> Someone is coming up the drive. The floodlight comes on.");
    }
    btn(ctl, "Walk up the drive", "go", function () {
      reset(); sv.setAttribute("class", "is-walk"); if (REDUCE) { place(1); hot("drive", true); return; }
      var t0 = performance.now(); (function step(now) { var q = Math.min(1, (now - t0) / 6200); place(q); if (q < 1) raf = requestAnimationFrame(step); else t.at(2600, reset); })(t0);
    });
    btn(ctl, "Open a door at night", "", function () { reset(); sv.setAttribute("class", "is-alarm"); say("<b>Back door opened.</b> The siren sounds inside and the alert reaches your phone."); t.at(6500, reset); });
    say(IDLE);
    return { hide: function () { if (raf) reset(); } };
  };

  /* ---------- every room: the three floor plans stacked, an access point on each ceiling and the cable that joins them ---------- */
  ART.wifi = function (art, ctl) {
    var K = 4.3, C = 0.866 * K, Sn = 0.5 * K, OX = 372, OY = 238, GAP = 104, HUB = [46.5, 14];
    var LV = [["Lower level", 2, [24, 12], "An access point on the lower-level ceiling, so a finished basement is covered from day one."], ["Main level", 0, [27, 12], "One access point in the middle of the main level reaches the great room, kitchen, office and garage."], ["Upper level", 1, [21, 17.5], "One access point on the hall ceiling reaches all four bedrooms."]];
    function P(x, y, z) { return [(OX + (x - y) * C).toFixed(1), (OY + (x + y) * Sn - z * GAP).toFixed(1)]; }
    var h = "", wire = "M" + P(HUB[0], HUB[1], 0).join(" ") + "L" + P(HUB[0], HUB[1], 2).join(" ");
    LV.forEach(function (L, i) {
      var a = L[2], m = "matrix(" + [C, Sn, -C, Sn, OX, OY - i * GAP].map(function (v) { return v.toFixed(3); }).join(" ") + ")";
      h += '<g class="lv l' + i + '"><g transform="translate(0 9)"><path class="edge" transform="' + m + '" d="' + (L[1] === 0 ? HOUSE : "M0 0H48V23H28.33V33H11.83V37.33H0Z") + '"/></g><g class="ip" transform="' + m + '">' + plan(L[1]) +
        [0, 1, 2].map(function (j) { return '<circle class="i-ring" style="animation-delay:' + (-j * 0.9 - i * 0.35) + 's" cx="' + a[0] + '" cy="' + a[1] + '" r="27"/>'; }).join("") + "</g>" +
        '<text class="i-lab" x="222" y="' + (322 - i * GAP) + '" text-anchor="end">' + L[0] + "</text></g>";
      wire += "M" + P(HUB[0], HUB[1], i).join(" ") + "L" + P(a[0], a[1], i).join(" ");
    });
    h += '<path class="wire i-flow" d="' + wire + '"/>' + LV.map(function (L, i) { var p = P(L[2][0], L[2][1], i); return '<circle class="ap" cx="' + p[0] + '" cy="' + p[1] + '" r="6"/>'; }).join("");
    var r = P(HUB[0], HUB[1], 0); h += '<rect class="rt" x="' + (r[0] - 6) + '" y="' + (r[1] - 6) + '" width="12" height="12" rx="3"/><text class="i-sm" x="' + (+r[0] + 13) + '" y="' + (+r[1] + 6) + '">Router</text>';
    var sv = pic(art, h, "The three levels of the home stacked, with a Wi-Fi access point on each ceiling wired back to the router");
    var say = sayer(art), ALL = "Three access points, each wired back to the router.";
    chips(ctl, [[-1, "All levels"], [2, "Upper"], [1, "Main"], [0, "Lower"]], function (v) { sv.setAttribute("class", v < 0 ? "" : "pick p" + v); say(v < 0 ? ALL : LV[v][3]); });
    say(ALL);
  };

  /* ---------- the great room and kitchen: their own pictures, with the speakers in the ceiling ---------- */
  ART.audio = function (art, ctl) {
    var R = [["great", "Great room", [[455, 84, 33, 13], [1145, 164, 26, 10]]], ["kitchen", "Kitchen", [[455, 62, 33, 13], [1145, 150, 25, 10]]]], box = el("div", "i-rooms"), loaded = false; art.appendChild(box);
    var rooms = R.map(function (r) {
      var d = el("div", "i-room"), h = '<image data-src="v/' + r[0] + '/base.jpg" width="1600" height="1000"/><rect class="night" width="1600" height="1000"/>';
      r[2].forEach(function (p, j) {
        for (var q = 0; q < 3; q++) h += '<ellipse class="wave" style="animation-delay:' + (-q * 0.8 - j * 0.4) + 's" cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] * 5.5 + '" ry="' + p[3] * 5.5 + '"/>';
        h += '<ellipse class="spk" cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + p[3] + '"/><ellipse class="cone" cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] * 0.62 + '" ry="' + p[3] * 0.62 + '"/>';
      });
      pic(d, h, r[1] + ", with two speakers set in the ceiling", "0 0 1600 1000", "xMidYMin slice"); d.appendChild(el("span", "i-rm", "<i></i><i></i><i></i>" + r[1])); box.appendChild(d); return d;
    });
    chips(ctl, [[3, "Both rooms"], [1, "Great room"], [2, "Kitchen"], [0, "Off"]], function (v) { rooms.forEach(function (d, i) { d.classList.toggle("on", !!(v & (1 << i))); }); });
    rooms.forEach(function (d) { d.classList.add("on"); });
    return { show: function () { if (loaded) return; loaded = true; each(box.querySelectorAll("image"), function (im) { im.setAttribute("href", im.getAttribute("data-src")); }); } };
  };

  /* ---------- each floor: the house in section, its two zones, and which machine is working for them ---------- */
  ART.air = function (art, ctl) {
    function zone(n, y, name, note) {
      return '<rect class="z ' + n + '" x="232" y="' + y + '" width="404" height="96"/><circle class="dial" cx="292" cy="' + (y + 48) + '" r="20"/><circle class="dot" cx="292" cy="' + (y + 48) + '" r="4.5"/>' +
        '<text class="deg t-' + n + '" x="324" y="' + (y + 66) + '">70°</text><text class="i-lab" x="430" y="' + (y + 45) + '">' + name + '</text><text class="i-sm" x="430" y="' + (y + 70) + '">' + note + "</text>" +
        [0, 1, 2].map(function (i) { var x = 578 + i * 20; return '<path class="wv" style="animation-delay:' + (-i * 0.4) + 's" d="M' + x + " " + (y + 84) + "c-9 -12 9 -22 0 -34s9 -22 0 -34" + '"/>'; }).join("");
    }
    var h = '<g transform="translate(0 -30)"><path class="i-ln" d="M206 152L434 52L662 152"/>' + zone("z2", 152, "Upstairs", "Bedrooms") + zone("z1", 248, "Main level", "and lower level") +
      '<path class="i-ln" d="M232 152V446H636V152"/><path class="i-ln i-dim" d="M232 248H636M232 344H636M74 446H716"/>' +
      '<path class="duct" d="M336 372V358H250V174"/>' +
      '<g class="mc fur"><circle class="i-ring" cx="336" cy="409" r="58"/><rect class="bx" x="308" y="372" width="56" height="74" rx="6"/><path class="fl" d="M336 434c-11 0 -16 -8 -14 -16c2 -8 10 -11 11 -24c9 6 17 15 17 26c0 8 -5 14 -14 14z"/></g>' +
      '<text class="i-lab" x="382" y="402">Gas furnace</text><text class="i-sm s-fur" x="382" y="427">Resting</text>' +
      '<path class="ls" d="M164 424H308"/><g class="mc hp"><circle class="i-ring" cx="128" cy="416" r="54"/><rect class="bx" x="92" y="386" width="72" height="60" rx="7"/><circle class="fan" cx="128" cy="416" r="20"/><path class="blade" d="M128 416c-3 -8 1 -15 6 -17c3 7 0 13 -6 17c8 1 13 7 12 12c-7 0 -12 -5 -12 -12c-7 4 -15 2 -17 -3c6 -4 13 -2 17 3z"/></g>' +
      '<text class="i-lab" x="92" y="344">Heat pump</text><text class="i-sm s-hp" x="92" y="369">Resting</text>' +
      '<text class="deg out" x="90" y="206">12°</text><text class="i-sm" x="92" y="234">outside</text></g>';
    var sv = pic(art, h, "The house in section: upstairs is one heating and cooling zone, the main and lower levels are the other, with a gas furnace in the basement and a heat pump beside the house"), say = sayer(art);
    var SC = [["January", 12, 70, 68, "gas", "<b>January.</b> The gas furnace takes over by itself."], ["July", 94, 74, 73, "cool", "<b>July.</b> The heat pump cools both floors."],
      ["October", 46, 70, 68, "warm", "<b>October.</b> The heat pump warms the house without burning any gas."], ["Bedtime", 30, 70, 65, "gas", "<b>Bedtime.</b> The bedrooms cool down for sleeping. Downstairs stays at 70°."]];
    function q(c) { return sv.querySelector(c); }
    function set(i) {
      var c = SC[i], m = c[4]; sv.setAttribute("class", "m-" + m + (c[2] - c[3] > 3 ? " split" : ""));
      q(".out").textContent = c[1] + "°"; q(".t-z1").textContent = c[2] + "°"; q(".t-z2").textContent = c[3] + "°";
      q(".s-fur").textContent = m === "gas" ? "Heating" : "Fan only"; q(".s-hp").textContent = m === "cool" ? "Cooling" : m === "warm" ? "Heating" : "Resting"; say(c[5]);
    }
    chips(ctl, SC.map(function (c, i) { return [i, c[0]]; }), set); set(0);
  };

  /* ---------- a picture of this home with something moving over it: the picture, a tint, and a canvas drawn in the picture's own coordinates (1600 x 1000).
     ax is the edge the picture keeps when a stage crops it: 0 left, 0.5 the middle, 1 right. The canvas runs only while the stage is on screen. ---------- */
  function photo(art, src, label, ax, draw) {
    var img = el("img", "i-ph"), tint = el("div", "i-tint"), cv = el("canvas"), c = cv.getContext("2d"), p = { c: c, tint: tint }, on = false, raf = 0, last = 0;
    img.alt = label; img.decoding = "async"; img.style.objectPosition = ax * 100 + "% 50%"; art.appendChild(img); art.appendChild(tint); art.appendChild(cv);
    function size() { var r = art.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } p.s = Math.max(w / 1600, h / 1000); p.ox = (w - 1600 * p.s) * ax; p.oy = (h - 1000 * p.s) / 2; }
    function frame(dt, t) { if (!p.s) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(p.s, 0, 0, p.s, p.ox, p.oy); c.globalAlpha = 1; draw(p, dt, t); }
    function loop(now) { raf = 0; if (!on) return; var dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt, now / 1000); raf = requestAnimationFrame(loop); }
    window.addEventListener("resize", function () { if (on) size(); });
    p.still = function () { size(); frame(0, 0); };
    p.show = function () { if (!img.src) img.src = src; size(); if (REDUCE) return p.still(); if (on) return; on = true; last = performance.now(); raf = requestAnimationFrame(loop); };
    p.hide = function () { on = false; cancelAnimationFrame(raf); raf = 0; };
    return p;
  }
  function glow(rgb, hard) {                                 /* a soft round spot, drawn once and stamped many times */
    var n = 64, v = document.createElement("canvas"), x = v.getContext("2d"), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); v.width = v.height = n;
    g.addColorStop(0, "rgba(" + rgb + ",1)"); g.addColorStop(hard || 0.25, "rgba(" + rgb + ",.55)"); g.addColorStop(1, "rgba(" + rgb + ",0)"); x.fillStyle = g; x.fillRect(0, 0, n, n); return v;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function bez(a, b, c, d, t) { var u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; }

  /* ---------- fresh air: the primary bedroom, and what the ventilator, the filter and the humidifier do in it.
     Air rises from the floor registers under the two windows, crosses the room and leaves over the door on the left, as on the mechanical plan. ---------- */
  ART.fresh = function (art, ctl) {
    var mode = 0, T = 0, motes = [], ribs = [], drops = [], hum = 18, SRC = [[1440, 800, 1], [772, 612, 0.7]];
    var DUST = glow("255,226,150"), STALE = glow("236,190,150"), DROP = glow("170,205,255", 0.4);
    function rib(age) { var r = SRC[Math.random() < 0.62 ? 0 : 1], big = r[2]; return { x0: r[0] + rnd(-70, 70) * big, y0: r[1], x1: r[0] - rnd(-60, 60), y1: rnd(120, 420), x2: rnd(420, 760), y2: rnd(90, 420), x3: rnd(60, 130), y3: rnd(270, 420), t: age || 0, v: rnd(0.13, 0.2), w: rnd(4, 11) }; }
    function start(m) {
      mode = m; T = 0; hum = 18; motes = []; drops = [];
      var n = m === 2 ? 26 : m === 1 ? 54 : 120;
      for (var i = 0; i < n; i++) { var x = m === 0 ? 1560 - Math.pow(Math.random(), 1.25) * 1420 : rnd(180, 1500), y = rnd(m === 1 ? 260 : 110, 900); motes.push({ x: x, y: y, x0: x, y0: y, r: m === 1 ? rnd(46, 120) : rnd(5, 15), a: m === 1 ? rnd(0.08, 0.2) : rnd(0.45, 1), ph: rnd(0, 6.3), go: (m === 0 ? 1.7 : 1.1) + (x - 150) / 1400 * 2.1 + rnd(0, 0.7), d: 0.9 + (x - 100) / 900, t: 0 }); }
      if (m === 2) for (i = 0; i < 90; i++) { var q = SRC[i % 3 ? 0 : 1]; drops.push({ x0: q[0] + rnd(-60, 60), y0: q[1], x: rnd(200, 1520), y: rnd(130, 820), t: -rnd(0, 3.4), v: rnd(0.22, 0.4), r: rnd(6, 13), ph: rnd(0, 6.3) }); }
      if (!ribs.length) for (i = 0; i < 26; i++) ribs.push(rib(Math.random()));
      p.tint.style.opacity = [0.28, 0.64, 0.38][m]; hud.hidden = m !== 2; if (REDUCE) { T = 9; hum = 35; motes = []; hud.firstChild.textContent = "35%"; p.still(); }
    }
    function draw(p, dt) {
      var c = p.c; T += dt; c.lineCap = "butt";
      var show = Math.min(1, Math.max(0, (T - (mode === 1 ? 0.2 : 1)) / 1.2)), many = mode === 1 ? 26 : 13;
      ribs.forEach(function (b, i) {                          /* the air itself */
        if (i >= many) return; b.t += b.v * dt; if (b.t > 1.3) { ribs[i] = b = rib(0); } var al = Math.min(1, b.t * 5) * show * (mode === 1 ? 0.46 : 0.3), n = 20, L = 0.3;
        for (var j = 0; j < n; j++) { var t0 = b.t - L * (j + 1) / n, t1 = b.t - L * j / n; if (t0 < 0) break; if (t1 > 1) continue; var en = Math.sin(Math.PI * (j + 0.5) / n); c.strokeStyle = "rgba(200,222,255," + (al * en * en).toFixed(3) + ")"; c.lineWidth = b.w * (0.35 + 0.65 * en); c.beginPath(); c.moveTo(bez(b.x0, b.x1, b.x2, b.x3, t0), bez(b.y0, b.y1, b.y2, b.y3, t0)); c.lineTo(bez(b.x0, b.x1, b.x2, b.x3, t1), bez(b.y0, b.y1, b.y2, b.y3, t1)); c.stroke(); }
      });
      var sp = mode === 1 ? STALE : DUST;
      motes = motes.filter(function (m) {                     /* dust and pollen, or the stale air of a closed room, on the way to the filter */
        var al = m.a * Math.min(1, T / 0.7), r = m.r;
        if (T > m.go) { m.t += dt / m.d; if (m.t >= 1) return false; var e = m.t * m.t * (1.6 - 0.6 * m.t); m.x = bez(m.x0, m.x0 - 160, 420, 80, e); m.y = bez(m.y0, m.y0 - 120, 250, 330, e); al *= Math.min(1, (1 - m.t) * 3); r *= 1 - 0.35 * m.t; }
        else { m.x0 = m.x = m.x + Math.sin(T * 0.9 + m.ph) * 9 * dt; m.y0 = m.y = m.y + Math.cos(T * 0.7 + m.ph) * 8 * dt; }
        c.globalAlpha = al; c.drawImage(sp, m.x - r, m.y - r, r * 2, r * 2); return true;
      });
      if (mode === 0 && T > 6 && motes.length < 7 && Math.random() < dt * 1.6) { var x = rnd(1380, 1500), y = rnd(330, 640); motes.push({ x: x, y: y, x0: x, y0: y, r: rnd(5, 12), a: 0.8, ph: 0, go: T, d: rnd(2.6, 3.6), t: 0 }); }
      drops.forEach(function (d) { d.t += dt * d.v; if (d.t < 0) return; var t = Math.min(1, d.t), e = 1 - Math.pow(1 - t, 2.4), x = d.x0 + (d.x - d.x0) * e + Math.sin(T * 0.8 + d.ph) * 8, y = d.y0 + (d.y - d.y0) * e + Math.cos(T * 0.6 + d.ph) * 7; c.globalAlpha = Math.min(1, t * 5) * 0.72; c.drawImage(DROP, x - d.r, y - d.r, d.r * 2, d.r * 2); });
      if (mode === 2 && hum < 35) { hum = Math.min(35, 18 + Math.max(0, T - 0.8) * 3.6); hud.firstChild.textContent = Math.round(hum) + "%"; }
      c.globalAlpha = 1;
    }
    var p = photo(art, "v/primary/base.jpg", "The primary bedroom, with fresh air crossing it from the windows to the door", 0.5, draw), hud = el("p", "inc-hud", "<b>18%</b>humidity"); art.appendChild(hud);
    var say = sayer(art), TX = ["<b>Pollen season.</b> Dust, pollen and dander leave with the air and stop at the filter.", "<b>Overnight.</b> Stale air goes out and fresh air comes in, with the windows shut.", "<b>Dry January.</b> The humidifier puts back the moisture winter takes out."];
    chips(ctl, [[0, "Pollen season"], [1, "Overnight"], [2, "Dry January"]], function (v) { start(v); say(TX[v]); }); say(TX[0]); hud.hidden = true;
    return { enter: function () { start(0); }, show: p.show, hide: p.hide };
  };

  /* ---------- hot water: the primary bath with the shower running behind its glass, and the hall bath beside it when two run at once ---------- */
  ART.water = function (art, ctl) {
    var mode = -1, T = 0, fog = 0, rain = [], mist = [], STEAM = glow("255,255,255", 0.3), hall = new Image(), IN = [690, 200, 480, 360];   /* the part of the hall bath's picture that is shown, x y w h */
    function drop(first) { var x = rnd(-1, 1); return { u: x, t: first ? Math.random() : 0, v: rnd(1.4, 2), l: rnd(0.06, 0.12), a: rnd(0.3, 0.72), w: rnd(1.8, 3.6) }; }
    for (var i = 0; i < 130; i++) rain.push(drop(true));
    for (i = 0; i < 16; i++) mist.push({ x: rnd(20, 420), y: rnd(0, 900), r: rnd(110, 230), v: rnd(36, 80), ph: rnd(0, 6.3) });
    function fall(c, cx, y0, y1, w0, w1, k, on) {             /* water from y0 to y1, w0 wide at the head and w1 at the floor; k thins the strokes for the small picture */
      rain.forEach(function (d, i) {
        if (k < 1 && i % 3) return; var t0 = Math.max(0, d.t - d.l), f = function (t) { return t * (0.55 + 0.45 * t); }, y = f(d.t), yb = f(t0);
        c.strokeStyle = "rgba(226,238,255," + (d.a * on).toFixed(3) + ")"; c.lineWidth = d.w * k; c.beginPath(); c.moveTo(cx + d.u * (w0 + (w1 - w0) * yb), y0 + (y1 - y0) * yb); c.lineTo(cx + d.u * (w0 + (w1 - w0) * y), y0 + (y1 - y0) * y); c.stroke();
      });
    }
    function draw(p, dt) {
      var c = p.c, on = Math.min(1, T / 0.5); T += dt; if (mode < 0) return; fog = Math.min(1, fog + dt / 5.5);
      rain.forEach(function (d, i) { d.t += d.v * dt; if (d.t > 1) rain[i] = drop(false); });
      c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(418, 0); c.lineTo(500, 950); c.lineTo(180, 1000); c.lineTo(0, 1000); c.closePath(); c.clip(); c.lineCap = "round"; c.fillStyle = "rgba(11,23,49,.26)"; c.fillRect(0, 0, 520, 1000);
      fall(c, 236, -30, 965, 70, 150, 1, on);
      mist.forEach(function (m) { m.y -= m.v * dt; if (m.y < -200) { m.y = 1040; m.x = rnd(20, 420); } var x = m.x + Math.sin(T * 0.5 + m.ph) * 26; c.globalAlpha = (0.05 + 0.13 * fog) * Math.min(1, (1100 - m.y) / 300); c.drawImage(STEAM, x - m.r, m.y - m.r, m.r * 2, m.r * 2); });
      c.globalAlpha = 1; var g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, "rgba(236,242,250," + (0.1 + 0.26 * fog).toFixed(3) + ")"); g.addColorStop(1, "rgba(236,242,250," + (0.03 + 0.1 * fog).toFixed(3) + ")"); c.fillStyle = g; c.fillRect(0, 0, 520, 1000); c.restore();
      if (mode === 1 && hall.complete && hall.naturalWidth) {  /* the second shower, in a picture of its own */
        var s = p.s, W = c.canvas.width / s, H = c.canvas.height / s, w = Math.min(500, W * 0.38), h = w * IN[3] / IN[2], x = W - p.ox / s - w - 46, y = H - p.oy / s - h - 168, k = w / IN[2], a = Math.min(1, T / 0.4);
        c.save(); c.globalAlpha = a; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 22); else c.rect(x, y, w, h); c.clip(); c.drawImage(hall, IN[0], IN[1], IN[2], IN[3], x, y, w, h); c.fillStyle = "rgba(11,23,49,.3)"; c.fillRect(x, y, w, h);
        fall(c, x + (912 - IN[0]) * k, y + (268 - IN[1]) * k, y + h, 14 * k, 60 * k, 0.6, a);
        g = c.createLinearGradient(0, y + h * 0.55, 0, y + h); g.addColorStop(0, "rgba(9,18,40,0)"); g.addColorStop(1, "rgba(9,18,40,.8)"); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = "#f3f1ec"; c.font = "600 " + Math.round(12.5 * (window.devicePixelRatio > 1 ? 2 : 1) / s) + "px " + FONT; c.fillText("Hall bath", x + 22, y + h - 20); c.restore();
        c.globalAlpha = a; c.strokeStyle = "rgba(243,241,236,.85)"; c.lineWidth = 3; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 22); else c.rect(x, y, w, h); c.stroke(); c.globalAlpha = 1;
      }
      if (mode === 0) { var q = Math.min(1, T / 6.5), v = Math.max(1, Math.round(45 * q * (2 - q))); if (v !== min) { min = v; hud.firstChild.textContent = v + " min"; } }
    }
    var min = 0, p = photo(art, "v/bath/base.jpg", "The primary bath with the shower running", 0, draw), hud = el("p", "inc-hud", "<b>1 min</b>still hot"); art.appendChild(hud);
    var say = sayer(art), TX = [["1 min", "still hot", "<b>Take your time.</b> It heats the water as you use it, so there is no tank to empty."], ["2 showers", "both hot", "<b>Two at once.</b> The heater turns itself up to keep them both hot."], ["6:30 am", "hot water is waiting", "<b>No standing around.</b> The pump has already brought hot water to the primary bath."]];
    function start(m) { mode = m; T = 0; min = 0; if (m !== 0) fog = Math.min(fog, 0.4); if (m === 1 && !hall.src) { hall.onload = function () { if (REDUCE) p.still(); }; hall.src = "v/hallbath/base.jpg"; } hud.innerHTML = "<b>" + TX[m][0] + "</b>" + TX[m][1]; say(TX[m][2]); if (REDUCE) { T = 9; fog = 1; p.still(); } }
    chips(ctl, [[0, "Long shower"], [1, "Two at once"], [2, "6:30 am"]], start); say(TX[0][2]);
    return { enter: function () { start(0); }, show: p.show, hide: p.hide };
  };

  /* ---------- an outage: the utility line drops, the generator starts, and the chosen circuits come back ---------- */
  ART.power = function (art, ctl) {
    var T = ["Lights", "Fridge", "Heat", "Wi-Fi", "Garage", "Hot water", "Oven", "Dryer", "Charger"], t = clock(), out = false;
    var h = '<g transform="translate(0 -30)"><path class="i-ln i-dim" d="M112 96V432M92 114H132M60 432H740"/><path class="ut i-flow" d="M112 114Q176 176 226 196"/><path class="cut" d="M160 146l18 18M178 146l-18 18"/><circle class="i-ln" cx="226" cy="198" r="7"/>' +
      '<path class="i-ln" d="M204 206L408 84L612 206"/><path class="i-ln" d="M226 206V432M590 206V432"/>' +
      T.map(function (n, i) { var x = 238 + (i % 3) * 116, y = 222 + Math.floor(i / 3) * 68; return '<g class="ti' + (i > 5 ? " big" : "") + '"><rect x="' + x + '" y="' + y + '" width="108" height="58" rx="11"/><text x="' + (x + 54) + '" y="' + (y + 36) + '" text-anchor="middle">' + n + "</text></g>"; }).join("") +
      '<path class="gw i-flow" d="M634 402H612"/><rect class="sw" x="590" y="386" width="22" height="30" rx="5"/>' +
      '<circle class="i-ring gr" cx="676" cy="402" r="74"/><rect class="gen" x="634" y="372" width="84" height="60" rx="7"/><path class="gl" d="M648 390h56M648 402h56M648 414h56"/><text class="i-sm" x="676" y="358" text-anchor="middle">Generator</text></g>';
    var sv = pic(art, h, "The house, the utility line and the standby generator, with nine circuits shown as tiles"), say = sayer(art);
    var b = btn(ctl, "Cut the power", "go", function () {
      t.stop(); out = !out; b.textContent = out ? "Bring the power back" : "Cut the power"; b.classList.toggle("on", out);
      if (!out) { sv.setAttribute("class", ""); return say(ON); }
      sv.setAttribute("class", "is-out"); say("<b>Power is out.</b> The house goes dark.");
      t.at(1700, function () { sv.setAttribute("class", "is-out is-gen"); say("<b>Back on, by itself.</b> Only the largest appliances wait for the utility."); });
    }), ON = "Utility power is on. The generator stands by.";
    say(ON);
  };

  /* ---------- the garage from above: three bays, the charger in the single bay, both Wi-Fi doors, and the keypad lock on the door into the house ---------- */
  ART.garage = function (art, ctl) {
    function car(x, y, c) { return '<rect class="' + c + '" x="' + x + '" y="' + y + '" width="6.2" height="15.4" rx="1.5"/><rect class="' + c + ' top" x="' + (x + 0.75) + '" y="' + (y + 4.2) + '" width="4.7" height="7.4" rx="1"/>'; }
    function wifi(cx, cy) { return '<g class="wf"><circle cx="' + cx + '" cy="' + (cy + 13) + '" r="2.8"/><path d="M' + (cx - 7) + " " + (cy + 7) + "a10 10 0 0 1 14 0M" + (cx - 13.5) + " " + (cy + 1) + 'a19 19 0 0 1 27 0"/></g>'; }
    var h = '<g transform="translate(0 8)"><g transform="translate(-45 -160) scale(10)"><rect class="apron" x="29.5" y="48" width="30" height="16"/><path class="fl" d="M28 22.83H61V48H48V50H28Z"/>' +
      '<path class="wl" d="M30 50H28V22.83H37.25M40.25 22.83H61V48H59M50 48H48V50H46"/><path class="gd" d="M30 50H46M50 48H59"/>' +
      car(31.2, 29, "car") + car(38.8, 29, "car") + car(51.4, 28.6, "ev") + '<rect class="bat" x="52.6" y="43.4" width="3.8" height="0" rx=".5"/>' +
      '<path class="cab" pathLength="1" d="M60.2 29.6C59.6 33.4 58.6 33.6 57.6 31.6"/><rect class="chg" x="60.15" y="28.2" width=".75" height="2.6" rx=".2"/><circle class="tap" cx="61.9" cy="49.3" r=".6"/></g>' +
      /* the lock, drawn above the opening it is on */
      '<path class="i-ln i-dim" d="M343 56V64"/><rect class="kp" x="331" y="9" width="24" height="47" rx="6"/><circle class="led" cx="343" cy="17" r="2.6"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return '<circle class="kd k' + i + '" cx="' + (337 + (i % 3) * 6) + '" cy="' + (28 + Math.floor(i / 3) * 8) + '" r="1.9"/>'; }).join("") +
      '<text class="i-lab lk1" x="368" y="29">Keypad lock</text><text class="i-sm lk2" x="368" y="52">on the door into the house</text>' +
      wifi(335, 350) + wifi(500, 330) + '<text class="i-lab" x="335" y="398" text-anchor="middle">Wi-Fi doors</text><text class="i-sm ds" x="335" y="421" text-anchor="middle">Both closed</text>' +
      '<text class="pc" x="84" y="178">22%</text><text class="i-sm st" x="84" y="208">Not plugged in</text>' +
      '<text class="i-lab" x="578" y="134">48 A charger</text><text class="i-sm" x="578" y="158">60 A circuit</text>' +
      '<path class="i-ln i-dim" d="M574 340V386"/><text class="i-sm" x="530" y="406" text-anchor="middle">Pressure-washer hookup</text></g>';
    var sv = pic(art, h, "The three-bay garage from above: an electric car on the charger in the single bay, Wi-Fi openers on both doors, and a keypad lock on the door into the house");
    var pc = sv.querySelector(".pc"), st = sv.querySelector(".st"), bat = sv.querySelector(".bat"), ds = sv.querySelector(".ds"), lk1 = sv.querySelector(".lk1"), lk2 = sv.querySelector(".lk2"), t = clock(), raf = 0, on = false, unlocked = false;
    function level(v) { pc.textContent = Math.round(v) + "%"; var hh = 12 * v / 100; bat.setAttribute("height", hh.toFixed(2)); bat.setAttribute("y", (43.4 - hh).toFixed(2)); }
    var plug = btn(ctl, "Plug in the car", "go", function () {
      cancelAnimationFrame(raf); on = !on; plug.textContent = on ? "Unplug" : "Plug in the car"; plug.classList.toggle("on", on); sv.classList.toggle("is-on", on);
      if (!on) { level(22); st.textContent = "Not plugged in"; return; }
      st.textContent = "Since 9:00 pm"; if (REDUCE) { level(100); st.textContent = "Full by morning"; return; }
      var t0 = performance.now(); (function step(now) { var q = Math.min(1, (now - t0) / 4600); level(22 + 78 * q); if (q < 1) raf = requestAnimationFrame(step); else st.textContent = "Full by morning"; })(t0);
    });
    btn(ctl, "Open doors", "", function (b) { var o = sv.classList.toggle("is-open"); b.classList.toggle("on", o); b.textContent = o ? "Close doors" : "Open doors"; ds.textContent = o ? "Both open" : "Both closed"; });
    var code = btn(ctl, "Door code", "", function () {
      t.stop(); sv.classList.remove("is-code");
      if (unlocked) { unlocked = false; sv.classList.remove("is-unl"); code.textContent = "Door code"; code.classList.remove("on"); lk1.textContent = "Keypad lock"; lk2.textContent = "on the door into the house"; return; }
      sv.classList.add("is-code");
      t.at(1150, function () { unlocked = true; sv.classList.remove("is-code"); sv.classList.add("is-unl"); code.textContent = "Lock door"; code.classList.add("on"); lk1.textContent = "Unlocked"; lk2.textContent = "with your own code"; });
    });
    level(22);
  };

  /* ---------- behind the walls: the main level, and where the cable goes before the drywall ---------- */
  ART.walls = function (art, ctl) {
    var H = [47, 16], RUN = [
      ["net", [H, [47, 13], [27, 13], [27, 12]]], ["net", [H, [47, 13], [2, 13], [2, 7.85], [0.6, 7.85]]], ["net", [H, [47, 21.5], [15, 21.5], [15, 32.8]]], ["net", [H, [47, 24.5], [40, 24.5], [40, 49.6]]], ["net", [H, [47, 2], [38, 2], [38, 0.4]]], ["net", [H, [47, 21.5], [2, 21.5], [2, 31], [0.4, 31]]], ["net", [H, [47, 26], [58.6, 26], [58.6, 45], [60.6, 45]]],
      ["spk", [[1.2, 9.2], [6, 9.2], [6, 3.8], [11.35, 3.8]]], ["spk", [[1.2, 9.2], [6, 9.2], [6, 11.9], [11.35, 11.9]]], ["spk", [[46.6, 9], [44, 9], [44, 4], [41.05, 4]]], ["spk", [[46.6, 9], [44, 9], [44, 11.7], [41.05, 11.7]]],
      ["pwr", [H, [47, 24.5], [60.4, 24.5], [60.4, 29.4]]], ["pwr", [H, [53.5, 16], [53.5, 12.4]]], ["pwr", [H, [47, 21.5], [20, 21.5], [20, 39.6]]]];
    var h = '<g transform="translate(198.7 92) scale(6.6)"><g class="ip">' + plan(0) + '</g><rect class="pad" x="51.4" y="9" width="4.2" height="3.4" rx=".4"/>' +
      RUN.map(function (r) { return '<path class="run ' + r[0] + '" d="' + line(r[1]) + '"/>'; }).join("") +
      RUN.map(function (r) { var e = r[1][r[1].length - 1]; return '<circle class="end ' + r[0] + '" cx="' + e[0] + '" cy="' + e[1] + '" r=".95"/>'; }).join("") +
      '<rect class="hub" x="45.9" y="14.9" width="2.2" height="2.2" rx=".4"/></g>';
    var sv = pic(art, h, "The main level from above with the cable runs drawn in: network, speaker wire and heavy circuits"), say = sayer(art);
    var L = [["", "Everything", "Main level. Every run starts at the panel, one level down."], ["net", "Network", "<b>Cat6</b> to the access point, the five cameras and the TV wall."], ["spk", "Speakers", "<b>Speaker wire</b> from each amplifier to its pair in the ceiling."], ["pwr", "Power", "<b>Power</b> for the charger, the generator and the roofline lights."]];
    chips(ctl, L.map(function (l, i) { return [i, l[1]]; }), function (i) { sv.setAttribute("class", L[i][0] ? "only o-" + L[i][0] : ""); say(L[i][2]); });
    say(L[0][2]);
  };

  /* a job is crossed off when it comes into view */
  function strike() {
    var rows = root.querySelectorAll(".inc-off,.inc-all li"); if (!window.IntersectionObserver || REDUCE) { each(rows, function (r) { r.classList.add("done"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("done"); } }); }, { threshold: 0.7, rootMargin: "0px 0px -9% 0px" });
    each(rows, function (r) { io.observe(r); });
  }

  build(); watch(); strike();
  S.included.go = function (k) { go(k, true); };
  /* the same PDF as the design studio's, and the short list the studio shows under the selections */
  var pdf = document.getElementById("incPdf"); if (pdf) pdf.onclick = function () { var b = document.getElementById("bPdf2") || document.getElementById("bPdf"); if (b) b.click(); };
  var sh = document.getElementById("incShare"), url = location.origin + location.pathname + "#included";
  if (sh) sh.onclick = function () {
    if (navigator.share) { navigator.share({ title: "The St. James", text: "It all comes with the house. We just move in.", url: url }).catch(function () { }); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { sh.textContent = "Link copied"; setTimeout(function () { sh.textContent = "Share this home"; }, 2200); }, function () { prompt("Copy this link", url); });
  };
  var note = document.getElementById("incList"); if (note) note.textContent = S.included.list.map(function (x, i) { return i ? lc(x.name) : x.name; }).join(", ") + ".";
})();
