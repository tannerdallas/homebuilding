/* The home as a live 3D model. It wears the choices made in the design studio (handed over in the address, then by messages from the page around it),
   and choices changed here are sent back. One binary holds the geometry; colours come from the choices.
   Second version of the look: colours are worked in linear light, the sky lights the model as well as the sun, corners and contacts are shaded
   (ambient occlusion from the depth of the picture), siding, roofing, planks, stone, concrete and lawn get their surface from small patterns
   computed on the graphics card, round things are smooth, and the trees carry leaves. */
(function () {
  "use strict";
  var S = window.SJ || { opts: [], defaults: {} }, D = S.defaults, state = {}, $ = function (id) { return document.getElementById(id); };
  Object.keys(D).forEach(function (k) { state[k] = D[k]; });
  var OPT = {}; S.opts.forEach(function (o) { OPT[o.key] = o; });
  function readHash(h) { (h || "").split(",").forEach(function (kv) { var p = kv.split("."); if (p.length !== 2 || p[0].indexOf(":") >= 0) return; if (D[p[0]] == null || !OPT[p[0]] || !OPT[p[0]].ch.some(function (c) { return c.id === p[1]; })) return; state[p[0]] = p[1]; }); }
  function hashOf() { return Object.keys(D).filter(function (k) { return state[k] !== D[k]; }).map(function (k) { return k + "." + state[k]; }).join(","); }
  readHash((location.hash.match(/d=([^&]+)/) || ["", ""])[1]);
  var Q = {}; location.search.replace(/[?&]([^=&]+)=([^&]*)/g, function (m, k, v) { Q[k] = v; });

  var stage = $("stage"), R;
  try { R = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { $("loading").innerHTML = "<div><b>This device could not start the 3D view</b></div>"; return; }
  var SMALL = Math.min(screen.width || 9999, screen.height || 9999) < 760 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.74;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; stage.appendChild(R.domElement);
  function lin(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
  var SUN = new THREE.Vector3(0.36, 0.60, 0.72).normalize(), ZEN = lin("#3d7ccb"), HOR = lin("#cfe0ee"), GND = lin("#6f7f5c");
  function toScreen(c) {                                       /* what the renderer makes of a linear colour (the fog is mixed in after that step) */
    var k = R.toneMappingExposure / 0.6, r = c.r * k, g = c.g * k, b = c.b * k, f = function (v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); };
    var a1 = f(0.59719 * r + 0.35458 * g + 0.04823 * b), a2 = f(0.07600 * r + 0.90834 * g + 0.01566 * b), a3 = f(0.02840 * r + 0.13383 * g + 0.83777 * b), cl = function (v) { return Math.min(1, Math.max(0, v)); };
    return new THREE.Color(cl(1.60475 * a1 - 0.53108 * a2 - 0.07367 * a3), cl(-0.10208 * a1 + 1.10813 * a2 - 0.00605 * a3), cl(-0.00327 * a1 - 0.07276 * a2 + 1.07602 * a3)).convertLinearToSRGB();
  }
  var scene = new THREE.Scene(); scene.background = toScreen(HOR); scene.fog = new THREE.Fog(0xffffff, 150, 560); scene.fog.color.copy(toScreen(HOR));
  var cam = new THREE.PerspectiveCamera(42, 1, 0.5, 900), ctl = new THREE.OrbitControls(cam, R.domElement);
  ctl.enableDamping = true; ctl.dampingFactor = 0.08; ctl.maxPolarAngle = Math.PI / 2 - 0.035; ctl.minDistance = 4; ctl.maxDistance = 130; ctl.screenSpacePanning = false;
  var sun = new THREE.DirectionalLight(0xfff1dc, 3.1), hemi = new THREE.HemisphereLight(0xfbfcff, 0x9c9884, 0.22), HIGH = new THREE.Vector3(0.20, 0.93, 0.31).normalize(), C0 = new THREE.Vector3();
  sun.castShadow = true; sun.shadow.mapSize.set(SMALL ? 2048 : 4096, SMALL ? 2048 : 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035; scene.add(sun); scene.add(sun.target); scene.add(hemi);
  var LAWN = "#40662c", ENVK = 0.8, ENVIN = 0.28, OUTSIDE = /^(sid|wn|rof|trm|win|gdc|fdc|pst|drv|pt|pcl)$/, OUTNAME = /^(lawn|street|walk|mulch|slab|slabc|plant|dark|dark_cup|gdgap|ironx|bulb|sid_cup|trm_cup|rof_cup|gd|fd|pto|pcl)/, lawnY = 0, FT = 0.3048, M = null, parts = [], roofOn = true, dirty = true, shadowsDirty = true;
  function v3(x, y, z) { return new THREE.Vector3(x * FT, z * FT, -y * FT); }      /* plan feet (x east, y north, z up) -> the scene's metres, y up */

  /* ---- shared shader pieces: small noise ---- */
  var NOISE = "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float vnz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}" +
    "float fbm(vec2 p){return 0.5*vnz(p)+0.25*vnz(p*2.03+7.1)+0.125*vnz(p*4.01+13.7)+0.0625*vnz(p*8.07+3.3);}";

  /* ---- sky: a gradient with a sun and thin cloud, drawn behind everything; a plainer copy lights the model ---- */
  function skyMat(display) {
    return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN }, uZen: { value: ZEN }, uHor: { value: HOR }, uGnd: { value: GND } },
      vertexShader: "varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=" + (display ? "p.xyww" : "p") + ";}",
      fragmentShader: "uniform vec3 uSun,uZen,uHor,uGnd;varying vec3 vD;" + NOISE + "void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.0,1.0);vec3 c=mix(uHor,uZen,pow(h,0.52));float s=max(dot(d,uSun),0.0);" +
        (display ? "c+=vec3(1.0,0.9,0.72)*(pow(s,700.0)*7.0+pow(s,26.0)*0.20+pow(s,4.0)*0.05);vec2 q=d.xz/(d.y+0.2);float cl=fbm(q*1.25+vec2(3.1,1.7));cl=smoothstep(0.50,0.80,cl)*smoothstep(0.03,0.26,d.y);c=mix(c,vec3(1.0,0.99,0.97)*(0.9+0.2*s),cl*0.62);"
                 : "c+=vec3(1.0,0.9,0.72)*(pow(s,10.0)*0.5);c=mix(uGnd,c,smoothstep(-0.06,0.03,d.y));") +
        "gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}" });      /* (the copy that lights the model is written into an encoded target: it needs the last step too) */
  }
  var sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), skyMat(true)); sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);
  if (Q.env !== "0") try {
    var pm = new THREE.PMREMGenerator(R), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), skyMat(false)));
    scene.environment = pm.fromScene(es, 0.02).texture; pm.dispose();
  } catch (e) { hemi.intensity = 0.9; }

  /* ---- surfaces: each kind of finish gets a small computed pattern. [pattern, a, b, c, d], roughness, metalness ---- */
  var PLK = [3, 0.19, 1.9, 0.20, 0.34], CON = [4, 0, 0.12, 0.05, 0], CONJ = [4, 3.05, 0.12, 0.05, 0.22], WOOD = [6, 0.20, 0, 0, 0], LEDGE = [7, 0.085, 0.34, 0.5, 0.5], SUB = [9, 0.15, 0.075, 0.22, 0.5];
  var BY_KEY = {
    sid: function () { return [[1, 0.405, 0.15, 0.95, 0.07], 0.62, 0.0]; },
    wn: function (c) { return c === "ledge" || c === "gray" ? [LEDGE, 0.9, 0] : [[1, 0.229, 0.30, 0.70, 0.05], 0.5, 0.15]; },
    rof: function (c) { return [[1, 0.46, 0.085, 1.25, 0.05], c === "galv" || c === "copper" ? 0.36 : 0.58, c === "galv" || c === "copper" ? 0.7 : 0.04]; },
    trm: function () { return [null, 0.5, 0.1]; }, win: function () { return [null, 0.45, 0.2]; }, gdc: function () { return [null, 0.55, 0.05]; }, fdc: function () { return [null, 0.5, 0]; },
    pst: function (c) { return c === "cedar" || c === "walnut" ? [WOOD, 0.75, 0] : [null, 0.6, 0]; },
    trs: function (c) { return c === "black" ? [null, 0.6, 0] : [WOOD, 0.7, 0]; },
    drv: function (c) { return c === "c" ? [CONJ, 0.85, 0] : c === "a" ? [[8, 260, 0.10, 0, 0], 0.9, 0] : [[8, 90, 0.26, 0, 0], 0.95, 0]; },
    pt: function (c) { return c === "broom" ? [CONJ, 0.85, 0] : c === "stamp" ? [[9, 0.62, 0.42, 0.20, 0.37], 0.8, 0] : c === "paver" ? [[9, 0.21, 0.105, 0.26, 0.5], 0.9, 0] : [[8, 90, 0.26, 0, 0], 0.95, 0]; },
    pcl: function () { return [[3, 0.14, 3.6, 0.12, 0.28], 0.7, 0]; },
    flr: function (c) { return c === "conc" || c === "char" || c === "amber" ? [[4, 0, 0.16, 0.03, 0], 0.30, 0] : [PLK, 0.55, 0]; },
    clg: function (c) { return c === "dw" ? [null, 0.95, 0] : [[3, 0.14, 3.6, 0.12, 0.26], 0.75, 0]; },
    ctr: function (c) { return c === "block" ? [[3, 0.045, 0.9, 0.22, 0.16], 0.5, 0] : c === "marble" ? [[12, 0.9, 0.34, 0, 0], 0.22, 0] : [[8, 500, 0.05, 0, 0], c === "black" ? 0.45 : 0.25, 0]; },
    bsp: function () { return [SUB, 0.25, 0]; }, shw: function (c) { return c === "m" ? [[9, 1.2, 0.6, 0.12, 0.5], 0.2, 0] : [SUB, 0.25, 0]; },
    btl: function () { return [[9, 0.61, 0.305, 0.20, 0.5], 0.35, 0]; },
    fp: function (c) { return c === "ledge" || c === "gray" || c === "wledge" ? [LEDGE, 0.9, 0] : c === "brick" || c === "pbrick" ? [[9, 0.20, 0.068, 0.30, 0.5], 0.9, 0] : c === "tile" ? [[9, 1.2, 0.6, 0.10, 0.5], 0.3, 0] : c === "paint" ? [null, 0.9, 0] : [[3, 0.15, 9.0, 0.03, 0.22], 0.8, 0]; },
    gfl: function (c) { return c === "tile" ? [[9, 0.305, 0.305, 0.30, 0], 0.6, 0] : [[4, 0, 0.10, 0.04, 0], c === "conc" ? 0.6 : 0.3, 0]; },
    gwl: function (c) { return c === "ply" ? [WOOD, 0.7, 0] : [null, 0.95, 0]; },
    wal: function () { return [null, 0.95, 0]; }, cab: function () { return [null, 0.5, 0]; }, isl: function () { return [null, 0.5, 0]; }, idc: function () { return [null, 0.55, 0]; },
    hwc: function (c) { return c && c !== "black" ? [null, 0.3, 0.9] : [null, 0.45, 0.3]; }
  };
  var BY_NAME = {
    lawn: [[5, 0, 0, 0, 0], 1.0, 0], street: [[8, 260, 0.10, 0, 0], 0.9, 0], walk: [CONJ, 0.85, 0], slab: [CON, 0.85, 0], slabc: [CON, 0.85, 0], mulch: [[8, 70, 0.34, 0, 0], 1.0, 0], soil: [[8, 90, 0.3, 0, 0], 1, 0],
    wood_furn: [WOOD, 0.6, 0], wood_dark: [WOOD, 0.6, 0], wood_light: [WOOD, 0.6, 0], rattan: [WOOD, 0.8, 0], plant: [[6, 0.3, 0, 0, 0], 1, 0],
    steel: [null, 0.32, 0.9], chrome: [null, 0.12, 1.0], brass: [null, 0.28, 0.95], ironx: [null, 0.5, 0.6], mirror: [null, 0.04, 1.0], basin: [null, 0.2, 0],
    white_gloss: [null, 0.2, 0], ceramic: [null, 0.3, 0], cer_blush: [null, 0.35, 0], cer_sand: [null, 0.35, 0], cer_black: [null, 0.3, 0], blackgl: [null, 0.1, 0], tv: [null, 0.12, 0],
    leather: [null, 0.5, 0], garw: [null, 0.95, 0], itr: [null, 0.9, 0], clgf: [null, 0.95, 0], garfl: [CON, 0.6, 0], dark: [null, 0.8, 0], gdgap: [null, 0.9, 0]
  };
  function lookOf(b) {
    if (b.k && BY_KEY[b.k]) return BY_KEY[b.k](state[b.k]);
    if (BY_NAME[b.n]) return BY_NAME[b.n];
    if (/^(fab_|gar_|rug|linen|towel|bk_|book|paper)/.test(b.n)) return [null, 0.96, 0];
    return [null, 0.8, 0];
  }
  var PAT_V = "varying vec3 vWP;varying vec3 vWN;", PAT_F = "uniform float uPat;uniform vec4 uPP;varying vec3 vWP;varying vec3 vWN;" + NOISE +
    "float ribP(float t,float w){return smoothstep(0.0,0.04,t)*(1.0-smoothstep(w,w+0.04,t));}";
  /* a, b: metres along the surface (a level, b up the slope or the wall). Every pattern fades out where it would be finer than the screen. */
  var PAT_MAIN = "{vec3 wn=normalize(vWN);if(uPat>0.5){vec3 hd=cross(wn,vec3(0.0,1.0,0.0));float hl=length(hd);hd=hl>0.05?hd/hl:vec3(1.0,0.0,0.0);vec3 sd=normalize(cross(hd,wn));float a=dot(vWP,hd),b=dot(vWP,sd);" +
    "if(uPat<1.5){float u=a/uPP.x;float fade=1.0-smoothstep(0.16,0.45,fwidth(u));float t=fract(u);float sl=ribP(fract(t+0.02),uPP.y)-ribP(fract(t+0.98),uPP.y);" +
    "normal=normalize(normal+(viewMatrix*vec4(hd,0.0)).xyz*(-sl*uPP.z*fade));diffuseColor.rgb*=1.0-uPP.w*fade*(1.0-ribP(t,uPP.y));}" +
    "else if(uPat<3.5){float v=b/uPP.x;float row=floor(v);float fx=a/uPP.y+h21(vec2(row,3.7))*7.0;float id=h21(vec2(row,floor(fx)+0.5));float jv=fract(v),jx=fract(fx);float fw=fwidth(v);float fade=1.0-smoothstep(0.18,0.5,fw);" +
    "float l1=1.0-smoothstep(0.0,0.035+fw,min(jv,1.0-jv));float l2=1.0-smoothstep(0.0,0.004+fwidth(fx),min(jx,1.0-jx));float g=fbm(vec2(a*2.3+row*5.1,b*46.0))-0.47;" +
    "diffuseColor.rgb*=1.0+fade*((id-0.5)*uPP.z+g*0.10-uPP.w*max(l1,l2));}" +
    "else if(uPat<4.5){float m=fbm(vWP.xz*0.85);float sp=(h21(floor(vWP.xz*190.0))-0.5)*(1.0-smoothstep(0.1,0.5,fwidth(vWP.x*190.0)));float j=0.0;" +
    "if(uPP.x>0.01){vec2 q=vWP.xz/uPP.x;vec2 f=min(fract(q),1.0-fract(q));vec2 w=fwidth(q);j=max(1.0-smoothstep(0.0,0.006+w.x,f.x),1.0-smoothstep(0.0,0.006+w.y,f.y))*(1.0-smoothstep(0.15,0.5,max(w.x,w.y)));}" +
    "diffuseColor.rgb*=(1.0-uPP.y*0.5+uPP.y*m+uPP.z*sp)*(1.0-uPP.w*j);}" +
    "else if(uPat<5.5){float n1=fbm(vWP.xz*0.05+3.0),n2=fbm(vWP.xz*0.55+31.0),n3=vnz(vWP.xz*11.0)*(1.0-smoothstep(0.08,0.4,fwidth(vWP.x*11.0)));" +
    "diffuseColor.rgb*=mix(vec3(0.74,0.90,0.58),vec3(1.16,1.08,0.92),n1)*(0.82+0.30*n2)*(0.90+0.20*n3);}" +
    "else if(uPat<6.5){float up=abs(wn.y);vec2 q=up>0.5?vec2(vWP.x*1.6,vWP.z*38.0):vec2(a*38.0,b*1.6);float g=fbm(q)-0.47;float fade=1.0-smoothstep(0.1,0.5,fwidth(q.x)+fwidth(q.y));diffuseColor.rgb*=1.0+uPP.x*2.0*g*fade+uPP.x*0.6*(fbm(vWP.xz*0.7+vWP.y)-0.47);}" +
    "else if(uPat<7.5){float v=b/uPP.x;float row=floor(v);float fx=a/uPP.y+h21(vec2(row,1.3))*5.0;float id=h21(vec2(row,floor(fx)+0.5));float jv=fract(v),jx=fract(fx);float fw=fwidth(v);float fade=1.0-smoothstep(0.2,0.55,fw);" +
    "float mo=max(1.0-smoothstep(0.0,0.10+fw,min(jv,1.0-jv)),1.0-smoothstep(0.0,0.03+fwidth(fx),min(jx,1.0-jx)));" +
    "diffuseColor.rgb*=mix(vec3(1.0),(1.0-uPP.z*0.5+uPP.z*id)*mix(vec3(1.0),vec3(1.07,1.0,0.90),h21(vec2(id,7.0)))*(1.0-uPP.w*mo),fade);roughnessFactor=min(1.0,roughnessFactor+0.1*id);}" +
    "else if(uPat<8.5){vec2 q=vWP.xz*uPP.x;if(abs(wn.y)<0.5)q=vec2(a,b)*uPP.x;float fade=1.0-smoothstep(0.15,0.6,fwidth(q.x)+fwidth(q.y));diffuseColor.rgb*=1.0+uPP.y*((h21(floor(q))-0.5)*fade+0.5*(fbm(q*0.02)-0.47));}" +
    "else if(uPat<9.5){float v=b/uPP.y;float row=floor(v);float fx=a/uPP.x+uPP.w*mod(row,2.0)+step(0.3,abs(uPP.w-0.5))*h21(vec2(row,2.2))*step(0.01,uPP.w);float jv=fract(v),jx=fract(fx);vec2 fw=vec2(fwidth(fx),fwidth(v));float fade=1.0-smoothstep(0.2,0.55,max(fw.x,fw.y));" +
    "float gr=max(1.0-smoothstep(0.0,0.02+fw.y,min(jv,1.0-jv)),1.0-smoothstep(0.0,0.02*uPP.y/uPP.x+fw.x,min(jx,1.0-jx)));float id=h21(vec2(row,floor(fx)+0.5));diffuseColor.rgb*=1.0+fade*((id-0.5)*0.07-uPP.z*gr);}" +
    "else{vec2 q=(abs(wn.y)>0.5?vWP.xz:vec2(a,b))*uPP.x;float w1=fbm(q*1.3+4.0*fbm(q*0.7));float ve=1.0-smoothstep(0.0,0.07,abs(w1-0.5));float v2=1.0-smoothstep(0.0,0.03,abs(fbm(q*3.1+9.0)-0.5));diffuseColor.rgb*=1.0-uPP.y*(0.75*ve+0.35*v2*ve+0.10*(w1-0.5));}" +
    "}}";
  function patterned(mat) {
    mat.userData.uPat = { value: 0 }; mat.userData.uPP = { value: new THREE.Vector4(1, 1, 1, 1) };
    if (Q.pat !== "0") mat.onBeforeCompile = function (sh) {
      sh.uniforms.uPat = mat.userData.uPat; sh.uniforms.uPP = mat.userData.uPP;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + PAT_V).replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=(modelMatrix*vec4(objectNormal,0.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + PAT_F).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + PAT_MAIN);
    };
    return mat;
  }
  function setLook(mat, L) {
    var p = L[0]; mat.userData.uPat.value = p ? p[0] : 0; if (p) mat.userData.uPP.value.set(p[1], p[2], p[3], p[4]);
    mat.roughness = L[1]; mat.metalness = L[2];
  }

  /* ---- geometry: smooth where neighbouring faces nearly agree, crisp at real edges ---- */
  function creased(P, I, cosT) {
    var nt = I.length / 3, nv = P.length / 3, FN = new Float32Array(nt * 3), FW = new Float32Array(nt * 3), f, k, j, a, b, c;
    for (f = 0; f < nt; f++) {
      a = I[3 * f] * 3; b = I[3 * f + 1] * 3; c = I[3 * f + 2] * 3;
      var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1e-20;
      FW[3 * f] = nx; FW[3 * f + 1] = ny; FW[3 * f + 2] = nz; FN[3 * f] = nx / l; FN[3 * f + 1] = ny / l; FN[3 * f + 2] = nz / l;
    }
    var st = new Uint32Array(nv + 1), i; for (i = 0; i < I.length; i++) st[I[i] + 1]++;
    for (i = 0; i < nv; i++) st[i + 1] += st[i];
    var cur = st.slice(0, nv), adj = new Uint32Array(I.length); for (i = 0; i < I.length; i++) adj[cur[I[i]]++] = (i / 3) | 0;
    var OP = new Float32Array(nt * 9), ON = new Float32Array(nt * 9);
    for (f = 0; f < nt; f++) {
      var fx = FN[3 * f], fy = FN[3 * f + 1], fz = FN[3 * f + 2];
      for (k = 0; k < 3; k++) {
        var v = I[3 * f + k], sx = 0, sy = 0, sz = 0;
        for (j = st[v]; j < st[v + 1]; j++) { var g = adj[j] * 3; if (FN[g] * fx + FN[g + 1] * fy + FN[g + 2] * fz >= cosT) { sx += FW[g]; sy += FW[g + 1]; sz += FW[g + 2]; } }
        var sl = Math.sqrt(sx * sx + sy * sy + sz * sz); if (sl < 1e-12) { sx = fx; sy = fy; sz = fz; sl = 1; }
        var o = 9 * f + 3 * k; OP[o] = P[3 * v]; OP[o + 1] = P[3 * v + 1]; OP[o + 2] = P[3 * v + 2]; ON[o] = sx / sl; ON[o + 1] = sy / sl; ON[o + 2] = sz / sl;
      }
    }
    var geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(OP, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(ON, 3)); return geo;
  }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---- leaves: every tree and shrub of the model is a few smooth masses; they are kept (darker, a little smaller) and clothed in many small leafy cards ---- */
  function leafMaps() {
    var c = document.createElement("canvas"), m = document.createElement("canvas"); c.width = c.height = m.width = m.height = 256;
    var g = c.getContext("2d"), a = m.getContext("2d"), r = rng(11), i;
    g.fillStyle = "#b9cf9a"; g.fillRect(0, 0, 256, 256); a.fillStyle = "#000"; a.fillRect(0, 0, 256, 256);
    for (i = 0; i < 64; i++) {
      var an = r() * 6.2832, d = Math.sqrt(r()) * 98, x = 128 + Math.cos(an) * d, y = 128 + Math.sin(an) * d, rot = r() * 6.2832, L = 15 + r() * 13, W = L * (0.36 + r() * 0.16);
      [g, a].forEach(function (q, n) {
        q.save(); q.translate(x, y); q.rotate(rot); q.fillStyle = n ? "#fff" : "hsl(" + (80 + r() * 26) + "," + (28 + r() * 22) + "%," + (58 + r() * 30) + "%)";
        q.beginPath(); q.moveTo(-L, 0); q.quadraticCurveTo(0, -W * 1.6, L, 0); q.quadraticCurveTo(0, W * 1.6, -L, 0); q.fill();
        if (!n) { q.strokeStyle = "rgba(255,255,240,.28)"; q.lineWidth = 1.2; q.beginPath(); q.moveTo(-L * 0.8, 0); q.lineTo(L * 0.8, 0); q.stroke(); }
        q.restore();
      });
    }
    var tc = new THREE.CanvasTexture(c), ta = new THREE.CanvasTexture(m); tc.encoding = THREE.sRGBEncoding; tc.anisotropy = ta.anisotropy = 4; return [tc, ta];
  }
  var canopies = [], leaves = null;
  function clothe() {
    if (!canopies.length) return;
    var areaT = 0, areaS = 0, info = [];
    canopies.forEach(function (cn) {
      var P = cn.P, I = cn.I, i, lo = 1e9, hi = -1e9, cx = 0, cz = 0, n = P.length / 3;
      for (i = 0; i < n; i++) { var y = P[3 * i + 1]; if (y < lo) lo = y; if (y > hi) hi = y; cx += P[3 * i]; cz += P[3 * i + 2]; }
      var tree = hi > 3.2, ar = 0;
      for (i = 0; i < I.length; i += 3) { var A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2]; var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; ar += 0.5 * Math.sqrt(nx * nx + ny * ny + nz * nz); }
      if (tree) areaT += ar; else areaS += ar;
      info.push({ cn: cn, lo: lo, hi: hi, cx: cx / n, cz: cz / n, tree: tree });
    });
    var budget = SMALL ? 26000 : 46000, dT = Math.min(2.4, budget * 0.72 / Math.max(areaT, 1)), dS = Math.min(42, budget * 0.28 / Math.max(areaS, 1));
    var pos = [], nor = [], uv = [], col = [], idx = [], r = rng(5), nq = 0;
    info.forEach(function (o, bi) {
      var P = o.cn.P, I = o.cn.I, base = o.cn.c, dens = o.tree ? dT : dS, s0 = o.tree ? 0.46 : 0.105, cy = (o.lo + o.hi) / 2, hgt = Math.max(0.2, o.hi - o.lo), i;
      var tint = [1 + (r() - 0.5) * 0.22, 1 + (r() - 0.5) * 0.12, 1 + (r() - 0.5) * 0.20];
      for (i = 0; i < I.length; i += 3) {
        var A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-9) continue;
        var cnt = 0.5 * l * dens, k = Math.floor(cnt) + (r() < cnt - Math.floor(cnt) ? 1 : 0); nx /= l; ny /= l; nz /= l;
        while (k-- > 0) {
          var s = r(), t = r(); if (s + t > 1) { s = 1 - s; t = 1 - t; }
          var px = P[A] + ux * s + vx * t, py = P[A + 1] + uy * s + vy * t, pz = P[A + 2] + uz * s + vz * t;
          var ox = px - o.cx, oy = py - cy, oz = pz - o.cz, ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1; if (nx * ox + ny * oy + nz * oz < 0) { nx = -nx; ny = -ny; nz = -nz; }
          var qx = nx + (r() - 0.5) * 1.7, qy = ny + (r() - 0.5) * 1.7, qz = nz + (r() - 0.5) * 1.7, ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1; qx /= ql; qy /= ql; qz /= ql;
          var tx = qy * 0.31 - qz * 0.91, ty = qz * 0.27 - qx * 0.31, tz = qx * 0.91 - qy * 0.27, tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl;
          var bx = qy * tz - qz * ty, by = qz * tx - qx * tz, bz = qx * ty - qy * tx, sz = s0 * (0.72 + r() * 0.62), ins = sz * 0.22;
          px -= nx * ins; py -= ny * ins; pz -= nz * ins;
          var sx = nx * 0.75 + ox / ol * 0.45, sy = ny * 0.75 + oy / ol * 0.45 + 0.38, szz = nz * 0.75 + oz / ol * 0.45, sl = Math.sqrt(sx * sx + sy * sy + szz * szz) || 1;
          var hs = Math.min(1, Math.max(0, (py - o.lo) / hgt)), sh = (0.55 + 0.50 * hs) * (0.86 + 0.28 * r());
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) {
            pos.push(px + (tx * e[0] + bx * e[1]) * sz, py + (ty * e[0] + by * e[1]) * sz, pz + (tz * e[0] + bz * e[1]) * sz); nor.push(sx / sl, sy / sl, szz / sl);
            uv.push(e[0] * 0.5 + 0.5, e[1] * 0.5 + 0.5); col.push(base.r * tint[0] * sh, base.g * tint[1] * sh, base.b * tint[2] * sh);
          });
          idx.push(nq, nq + 1, nq + 2, nq, nq + 2, nq + 3); nq += 4;
        }
      }
    });
    if (!nq) return;
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    var tx2 = leafMaps(), mat = new THREE.MeshStandardMaterial({ map: tx2[0], alphaMap: tx2[1], alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.7 }); mat.color.setRGB(1.45, 1.45, 1.45);
    leaves = new THREE.Mesh(g, mat); leaves.castShadow = true; leaves.receiveShadow = true; leaves.frustumCulled = false;
    leaves.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: tx2[1], alphaTest: 0.42, side: THREE.DoubleSide });
    scene.add(leaves);
  }

  /* ---- ambient occlusion from the depth of the picture, at half size, laid over the finished frame ---- */
  var AO = null;
  function aoInit() {
    if (Q.ao === "0") return;
    if (!(R.capabilities.isWebGL2 || R.extensions.get("WEBGL_depth_texture"))) return;
    var mk = function (depth) { var t = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: !!depth, stencilBuffer: false }); if (depth) { t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; } return t; };
    var VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}";
    var COMMON = "precision highp float;uniform sampler2D tD;uniform mat4 uPI;uniform vec2 uPx;varying vec2 vUv;vec3 vp(vec2 uv){float d=texture2D(tD,uv).x;vec4 v=uPI*vec4(uv*2.0-1.0,d*2.0-1.0,1.0);return v.xyz/v.w;}";
    AO = { d: mk(true), a: mk(false), b: mk(false), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new THREE.Scene(), w: 0, h: 0,
      depthMat: new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }),
      ao: new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD: { value: null }, uPI: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uR: { value: 0.75 }, uFy: { value: 1 } }, vertexShader: VS,
        fragmentShader: COMMON + "uniform float uR,uFy;void main(){float d0=texture2D(tD,vUv).x;if(d0>0.99995){gl_FragColor=vec4(1.0);return;}vec3 p=vp(vUv);" +
          "vec3 pr=vp(vUv+vec2(uPx.x,0.0)),pl=vp(vUv-vec2(uPx.x,0.0)),pu=vp(vUv+vec2(0.0,uPx.y)),pd=vp(vUv-vec2(0.0,uPx.y));" +
          "vec3 dx=abs(pr.z-p.z)<abs(p.z-pl.z)?pr-p:p-pl;vec3 dy=abs(pu.z-p.z)<abs(p.z-pd.z)?pu-p:p-pd;vec3 n=normalize(cross(dx,dy));" +
          "float dist=-p.z;float rr=uR*clamp(dist*0.09,0.35,2.4);float rad=clamp(rr*uFy/dist,3.0*uPx.y,0.09);vec2 fc=floor(gl_FragCoord.xy);float a0=(mod(fc.x,4.0)*4.0+mod(fc.y,4.0))*0.3927;float occ=0.0;" +
          "for(int i=0;i<12;i++){float fi=(float(i)+0.5)/12.0;float a=a0+float(i)*2.39996;vec2 o=vec2(cos(a)*uPx.x/uPx.y,sin(a))*rad*sqrt(fi);vec3 v=vp(vUv+o)-p;float dv=dot(v,v);float l=sqrt(dv)+1e-5;" +
          "occ+=max(dot(v,n)/l-0.08,0.0)*max(1.0-dv/(rr*rr),0.0);}" +
          "float ao=clamp(1.0-occ/12.0*3.1,0.0,1.0);gl_FragColor=vec4(vec3(ao),1.0);}" }),
      blur: new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tA: { value: null }, tD: { value: null }, uPI: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } }, vertexShader: VS,
        fragmentShader: COMMON + "uniform sampler2D tA;void main(){float zc=vp(vUv).z;float s=0.0,w=0.0;for(int j=-2;j<2;j++){for(int i=-2;i<2;i++){vec2 uv=vUv+(vec2(float(i),float(j))+0.5)*uPx;float k=max(0.0,1.0-abs(vp(uv).z-zc)/(0.04*abs(zc)+0.05))+0.001;s+=texture2D(tA,uv).r*k;w+=k;}}gl_FragColor=vec4(vec3(s/w),1.0);}" }),
      lay: new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, uniforms: { tA: { value: null }, uK: { value: 1.0 } }, vertexShader: VS,
        fragmentShader: "precision highp float;uniform sampler2D tA;uniform float uK;varying vec2 vUv;void main(){float a=texture2D(tA,vUv).r;a=mix(1.0,a*a*(3.0-2.0*a)*0.5+a*0.5,uK);gl_FragColor=vec4(a*mix(vec3(0.88,0.94,1.0),vec3(1.0),a),1.0);}" }) };
    AO.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), AO.ao); AO.quad.frustumCulled = false; AO.sc.add(AO.quad);
  }
  function aoSize(w, h) { if (!AO) return; var W = Math.max(8, Math.floor(w / 2)), H = Math.max(8, Math.floor(h / 2)); AO.w = W; AO.h = H; AO.d.setSize(W, H); AO.a.setSize(W, H); AO.b.setSize(W, H); }
  var hideForDepth = [];
  function frame() {
    sky.position.copy(cam.position);
    if (AO && AO.w) {
      try {
        var i, vis = []; for (i = 0; i < hideForDepth.length; i++) { vis.push(hideForDepth[i].visible); hideForDepth[i].visible = false; }
        sky.visible = false; if (leaves) leaves.visible = false;
        var bg = scene.background; scene.background = null; scene.overrideMaterial = AO.depthMat; R.setRenderTarget(AO.d); R.clear(); R.render(scene, cam); scene.overrideMaterial = null; scene.background = bg;
        for (i = 0; i < hideForDepth.length; i++) hideForDepth[i].visible = vis[i];
        sky.visible = true; if (leaves) leaves.visible = true;
        var px = new THREE.Vector2(1 / AO.w, 1 / AO.h);
        AO.quad.material = AO.ao; AO.ao.uniforms.tD.value = AO.d.depthTexture; AO.ao.uniforms.uPI.value.copy(cam.projectionMatrixInverse); AO.ao.uniforms.uPx.value.copy(px); AO.ao.uniforms.uFy.value = cam.projectionMatrix.elements[5] * 0.5;
        R.setRenderTarget(AO.a); R.render(AO.sc, AO.cam);
        AO.quad.material = AO.blur; AO.blur.uniforms.tA.value = AO.a.texture; AO.blur.uniforms.tD.value = AO.d.depthTexture; AO.blur.uniforms.uPI.value.copy(cam.projectionMatrixInverse); AO.blur.uniforms.uPx.value.copy(px);
        R.setRenderTarget(AO.b); R.render(AO.sc, AO.cam);
        R.setRenderTarget(null); if (shadowsDirty) { R.shadowMap.needsUpdate = true; shadowsDirty = false; } R.render(scene, cam);
        AO.quad.material = AO.lay; AO.lay.uniforms.tA.value = AO.b.texture; R.autoClear = false; R.render(AO.sc, AO.cam); R.autoClear = true;
        return;
      } catch (e) { console.error(e); AO = null; scene.overrideMaterial = null; R.setRenderTarget(null); R.autoClear = true; sky.visible = true; if (leaves) leaves.visible = true; }
    }
    if (shadowsDirty) { R.shadowMap.needsUpdate = true; shadowsDirty = false; }
    R.render(scene, cam);
  }
  function size() { var w = stage.clientWidth, h = stage.clientHeight; R.setSize(w, h, false); R.domElement.style.width = w + "px"; R.domElement.style.height = h + "px"; cam.aspect = w / h; cam.fov = w < h ? 55 : 42; cam.updateProjectionMatrix(); var b = R.getDrawingBufferSize(new THREE.Vector2()); aoSize(b.x, b.y); dirty = true; }
  addEventListener("resize", size);

  function colourOf(b) { var t = M.colors[b.k]; return (t && t[state[b.k]]) || "#cccccc"; }
  function apply() {
    parts.forEach(function (p) {
      var b = p.b, on = true;
      if (b.v) { var q = b.v.split("="); on = state[q[0]] === q[1] || (D[q[0]] == null && false); if (D[q[0]] == null) on = b.v === "gs=" + (M.gs0 || "c"); }
      if (b.z === "cup") on = on && roofOn && (state.cup == null || state.cup === "y");
      if (b.z === "roof" || b.z === "porch" || b.n === "canlight") on = on && roofOn;   /* porch roofs lift off with the main roof (and the ceiling lights with the ceilings) */
      p.mesh.visible = on;
      if (b.k) { p.mesh.material.color.set(colourOf(b)).convertSRGBToLinear(); setLook(p.mesh.material, lookOf(b)); }
    });
    mood(); dirty = true; shadowsDirty = true;
  }
  /* with the roof off the model is a plan to read: the sun stands high so that walls shade little, and the sky fills in more */
  function mood() {
    var cut = R.clippingPlanes && R.clippingPlanes.length > 0, open = !roofOn || cut;
    sun.position.copy(C0).addScaledVector(open ? HIGH : SUN, 150); sun.intensity = open ? 2.2 : 3.1; hemi.intensity = open ? 0.80 : 0.22; sun.castShadow = !cut;
  }
  function build(buf) {
    var GLASS_ENV = 1.5, cosT = Math.cos(38 * Math.PI / 180);
    M.batches.forEach(function (b) {
      var P = new Float32Array(buf, b.vo, b.nv * 3), I = new Uint32Array(buf, b.io, b.nt * 3), glass = b.o != null, g, mat, m;
      var canopy = b.n === "plant" && b.c && b.c.toLowerCase() !== "#5b4a3a";
      if (canopy) {                                             /* the leaf mass: kept as a darker core under the leaves */
        g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals();
        var pa = g.attributes.position.array, na = g.attributes.normal.array, hi = -1e9, i; for (i = 1; i < pa.length; i += 3) if (pa[i] > hi) hi = pa[i];
        var sh = hi > 3.2 ? 0.30 : 0.035; for (i = 0; i < pa.length; i++) pa[i] -= na[i] * sh;
        var cc = lin(b.c); canopies.push({ P: P, I: I, c: cc });
        mat = patterned(new THREE.MeshStandardMaterial({ color: cc.clone().multiplyScalar(0.42), roughness: 1, metalness: 0, envMapIntensity: 0.5 })); setLook(mat, [[8, 9, 0.5, 0, 0], 1, 0]);
      } else {
        g = creased(P, I, cosT);
        mat = patterned(new THREE.MeshStandardMaterial({ color: lin(b.n === "lawn" ? LAWN : (b.c || "#cccccc")), roughness: 0.8, metalness: 0, side: THREE.DoubleSide, transparent: glass, opacity: glass ? Math.min(0.9, b.o + 0.12) : 1, depthWrite: !glass })); mat.envMapIntensity = (b.k ? OUTSIDE.test(b.k) : OUTNAME.test(b.n)) ? ENVK : ENVIN;
        if (b.n === "lawn" || b.n === "street" || b.k === "drv") { var yy = 1e9, qi; for (qi = 1; qi < P.length; qi += 3) if (P[qi] < yy) yy = P[qi]; lawnY = Math.min(lawnY, yy); }
        setLook(mat, glass ? [null, 0.06, 0.0] : lookOf(b));
        if (glass) { mat.envMapIntensity = GLASS_ENV; mat.color.multiplyScalar(0.55); }
        if (b.e) { mat.emissive = lin(b.c); mat.emissiveIntensity = b.e * 2.2; }
      }
      m = new THREE.Mesh(g, mat); m.castShadow = !glass && b.n !== "lawn" && b.n !== "street"; m.receiveShadow = !glass; if (glass) { m.renderOrder = 2; hideForDepth.push(m); }
      scene.add(m); parts.push({ b: b, mesh: m });
    });
    clothe();
    /* the lawn runs on to the horizon */
    var far = patterned(new THREE.MeshStandardMaterial({ color: lin(LAWN), roughness: 1, metalness: 0 })); far.envMapIntensity = ENVK; setLook(far, BY_NAME.lawn);
    var disc = new THREE.Mesh(new THREE.CircleGeometry(700, 48), far); disc.rotation.x = -Math.PI / 2; disc.position.set(M.W / 2, lawnY - 0.22, -M.L / 2); far.polygonOffset = true; far.polygonOffsetFactor = 2; far.polygonOffsetUnits = 8; disc.receiveShadow = true; scene.add(disc);
    var c = v3(M.W / FT / 2, M.L / FT / 2, 6), ext = Math.max(M.W, M.L) * 1.0 + 42;
    C0.copy(c); sun.position.copy(c).addScaledVector(SUN, 150); sun.target.position.copy(c);      /* morning sun from the street side, a little to the east */
    var sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 20; sc.far = 320; sc.updateProjectionMatrix();
    window.__m3 = { R: R, sun: sun, scene: scene, parts: parts, cam: cam, ctl: ctl };
    if (M.F1) { var rb = $("roof").children; rb[1].textContent = "Upper level"; rb[2].hidden = false; }
    aoInit(); size();
    apply(); go(Q.view && M.views[Q.view] ? Q.view : "front", true);
    if (Q.cam) { var qc = Q.cam.split(",").map(Number); cam.position.copy(v3(qc[0], qc[1], qc[2])); ctl.target.copy(v3(qc[3], qc[4], qc[5])); ctl.update(); }
    if (Q.roof === "0") { roofOn = false; apply(); }
    $("loading").hidden = true; setTimeout(function () { $("hint").classList.add("off"); }, 5000);
  }
  /* ---- views ---- */
  var VIEWS = [["front", "Front"], ["porch", "Porch side"], ["rear", "Rear"], ["above", "From above"]], anim = null;
  function go(id, now) {
    var p = M.views[id], to = v3(p[0], p[1], p[2]), tg = v3(M.W / FT / 2, M.L / FT / 2, id === "above" ? 0 : 5);
    if (id !== "above") to.sub(tg).multiplyScalar(Math.min(2.2, Math.max(1, 0.80 / cam.aspect))).add(tg);      /* an upright phone stands further back, so the whole home is in the picture */
    Array.prototype.forEach.call($("views").children, function (b) { b.classList.toggle("on", b.dataset.v === id); });
    if (now) { cam.position.copy(to); ctl.target.copy(tg); ctl.update(); dirty = true; return; }
    anim = { t0: performance.now(), p0: cam.position.clone(), p1: to, g0: ctl.target.clone(), g1: tg };
  }
  VIEWS.forEach(function (v) { var b = document.createElement("button"); b.textContent = v[1]; b.dataset.v = v[0]; b.onclick = function () { go(v[0]); }; $("views").appendChild(b); });
  /* a home with an upper level: "Roof off" shows that level from above, "Main level" cuts the model just under the upper floor */
  Array.prototype.forEach.call($("roof").children, function (b) { b.onclick = function () { roofOn = b.dataset.r === "1"; R.clippingPlanes = b.dataset.r === "2" && M.F1 ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), M.F1 - 0.38)] : []; Array.prototype.forEach.call($("roof").children, function (x) { x.classList.toggle("on", x === b); }); apply(); if (!roofOn && cam.position.y < 14) go("above"); }; });
  /* ---- choices ---- */
  function drawer() {
    var C = $("choices"); C.innerHTML = "";
    [["ext", "Outside"], ["int", "Inside"]].forEach(function (g) {
      var os = S.opts.filter(function (o) { return o.cat === g[0] && D[o.key] != null; }); if (!os.length) return;
      var h = document.createElement("h4"); h.textContent = g[1]; C.appendChild(h);
      os.forEach(function (o) {
        var l = document.createElement("label"); l.className = "row"; var sp = document.createElement("span"); sp.textContent = o.name; l.appendChild(sp);
        var s = document.createElement("select"); o.ch.forEach(function (c) { var op = document.createElement("option"); op.value = c.id; op.textContent = c.name; s.appendChild(op); }); s.value = state[o.key];
        s.onchange = function () { state[o.key] = s.value; apply(); tell(); }; l.appendChild(s); C.appendChild(l);
      });
    });
  }
  function tell() { try { if (window.parent && window.parent !== window) window.parent.postMessage({ sj3d: hashOf(), known: Object.keys(D) }, "*"); } catch (e) { } }
  $("bChoices").onclick = function () { drawer(); $("drawer").hidden = false; }; $("bClose").onclick = function () { $("drawer").hidden = true; };
  if (window.parent === window) $("back").hidden = false;
  addEventListener("message", function (e) { if (!e.data || typeof e.data.sj !== "string") return; Object.keys(D).forEach(function (k) { state[k] = D[k]; }); readHash(e.data.sj); if (M) apply(); if (!$("drawer").hidden) drawer(); });
  /* ---- load ---- */
  fetch("model.json").then(function (r) { return r.json(); }).then(function (m) {
    M = m; M.gs0 = D.gs || "c";
    if (M.b64) { var b = atob(M.b64), n = b.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = b.charCodeAt(i); M.b64 = null; $("bar").style.width = "100%"; return u.buffer; }
    return fetch("model.bin").then(function (r) {
      var total = +r.headers.get("Content-Length") || 0; if (!r.body || !total) return r.arrayBuffer();
      var rd = r.body.getReader(), chunks = [], got = 0;
      return (function pump() { return rd.read().then(function (x) { if (x.done) { var out = new Uint8Array(got), o = 0; chunks.forEach(function (c) { out.set(c, o); o += c.length; }); return out.buffer; } chunks.push(x.value); got += x.value.length; $("bar").style.width = Math.min(100, got / total * 100) + "%"; return pump(); }); })();
    });
  }).then(function (buf) { size(); build(buf); }).catch(function (e) { console.error(e); $("loading").innerHTML = "<div><b>The model could not be loaded</b></div>"; });
  ctl.addEventListener("change", function () { dirty = true; });
  /* a device that cannot keep up while the model is being turned gives up the costliest extras one at a time: first the corner shading, then some sharpness, then the leaves' shadows */
  var pc = { n: 0, t: 0, last: 0, level: 0 };
  function pace(drew) {
    if (!drew) { pc.last = 0; pc.n = 0; pc.t = 0; return; }
    var now = performance.now(); if (pc.last && now - pc.last < 400) { pc.t += now - pc.last; pc.n++; } pc.last = now;
    if (pc.n < 24) return;
    var avg = pc.t / pc.n; pc.n = 0; pc.t = 0; if (avg < 50 || pc.level > 2 || Q.pace === "0") return;
    if (pc.level === 0) AO = null; else if (pc.level === 1) { R.setPixelRatio(Math.min(R.getPixelRatio(), 1.25)); size(); } else if (leaves) { leaves.castShadow = false; shadowsDirty = true; }
    pc.level++; dirty = true;
  }
  /* a graphics card that refuses one of the added shaders gets the plain model instead of a blank one */
  var checked = false;
  function check() {
    checked = true;
    try {
      var bad = (R.info.programs || []).some(function (p) { return p.diagnostics && p.diagnostics.runnable === false; }); if (!bad) return;
      AO = null; parts.forEach(function (p) { p.mesh.material.onBeforeCompile = function () { }; p.mesh.material.customProgramCacheKey = function () { return "plain"; }; p.mesh.material.needsUpdate = true; });
      if (!scene.environment) hemi.intensity = 0.9; dirty = true;
    } catch (e) { }
  }
  (function loop() {
    requestAnimationFrame(loop);
    if (anim) { var k = Math.min(1, (performance.now() - anim.t0) / 900), e = k * k * (3 - 2 * k); cam.position.lerpVectors(anim.p0, anim.p1, e); ctl.target.lerpVectors(anim.g0, anim.g1, e); if (k >= 1) anim = null; dirty = true; }
    if (ctl.update() || dirty) { frame(); dirty = false; if (M && parts.length && !checked) check(); pace(true); } else pace(false);
  })();
})();
