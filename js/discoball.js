/* =============================================================
   Boule a facettes 3D — rendu canvas, sans dependance.
   La sphere est pavee de facettes (bandes de latitude), chaque
   facette est projetee puis eclairee : diffus + speculaire + un
   scintillement propre a chaque miroir.

   Garde-fous anti-plantage :
   - seule la boule est redessinee ; les taches de lumiere sont
     peintes UNE fois puis tournent en CSS (GPU) ;
   - qualite adaptative : si l'appareil peine, le maillage s'allege,
     et en dernier recours la boule se fige sur une image fixe ;
   - pause hors ecran / onglet cache, perte de contexte geree,
     toute erreur fige la boule au lieu de casser la page.
   ============================================================= */
(function () {
  "use strict";

  var host = document.querySelector("[data-discoball]");
  if (!host || !window.requestAnimationFrame) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lite = window.matchMedia("(max-width: 900px), (pointer: coarse)").matches ||
             (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
             (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

  var section = host.closest(".disco");
  var spotHost = document.querySelector("[data-discospots]");

  var cv = document.createElement("canvas");
  host.appendChild(cv);
  var ctx = cv.getContext("2d");
  if (!ctx) return;

  var scv = null, sctx = null;
  if (spotHost) {
    scv = document.createElement("canvas");
    spotHost.appendChild(scv);
    sctx = scv.getContext("2d");
  }

  var TINTS = [
    [255, 154, 60],   // orange (logo)
    [255, 77, 157],   // rose
    [53, 224, 232],   // cyan
    [122, 59, 255]    // violet
  ];

  /* niveaux de qualite : on descend d'un cran si l'appareil peine */
  var LEVELS = [[26, 54], [20, 40], [16, 32], [12, 24]];
  var level = lite ? 2 : 0;
  var FRAME_MS = lite ? 1000 / 30 : 1000 / 60;
  var BUDGET = lite ? 14 : 9;        /* ms de dessin tolerees par image */

  /* --- geometrie ------------------------------------------------------ */
  function sph(t, p) {
    var st = Math.sin(t);
    return [st * Math.cos(p), Math.cos(t), st * Math.sin(p)];
  }

  var tiles = [];
  function build() {
    var LAT = LEVELS[level][0], LON = LEVELS[level][1];
    tiles = [];
    for (var i = 1; i < LAT - 1; i++) {
      var t0 = (i / LAT) * Math.PI;
      var t1 = ((i + 1) / LAT) * Math.PI;
      var n = Math.max(6, Math.round(LON * Math.sin((t0 + t1) / 2)));
      var t1b = t1 * 0.995 + t0 * 0.005;
      for (var j = 0; j < n; j++) {
        var p0 = (j / n) * Math.PI * 2;
        var p1 = ((j + 0.92) / n) * Math.PI * 2;
        var a = sph(t0, p0), b = sph(t0, p1), c = sph(t1b, p1), d = sph(t1b, p0);
        tiles.push({
          n: sph((t0 + t1b) / 2, (p0 + p1) / 2),
          k: [a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]],
          seed: Math.random() * Math.PI * 2,
          rate: 0.7 + Math.random() * 2.4,
          tint: Math.random() < 0.17 ? TINTS[(Math.random() * TINTS.length) | 0] : null
        });
      }
    }
  }
  build();

  /* lumiere haut-gauche et vecteur mi-chemin (oeil en +z) */
  var L = [-0.42, 0.66, 0.62];
  var ll = Math.hypot(L[0], L[1], L[2]);
  L = [L[0] / ll, L[1] / ll, L[2] / ll];
  var Hv = [L[0], L[1], L[2] + 1];
  var hl = Math.hypot(Hv[0], Hv[1], Hv[2]);
  Hv = [Hv[0] / hl, Hv[1] / hl, Hv[2] / hl];

  /* --- dimensions ----------------------------------------------------- */
  var W = 0, H = 0, DPR = 1;

  function resize() {
    var w = Math.max(1, host.offsetWidth), h = Math.max(1, host.offsetHeight);
    var dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
    if (w !== W || h !== H || dpr !== DPR) {
      W = w; H = h; DPR = dpr;
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      cv.style.width = W + "px";
      cv.style.height = H + "px";
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    paintSpots();
    safeDraw(performance.now());
  }

  /* --- taches de lumiere : peintes une fois, tournees en CSS ---------- */
  var sprites = null;
  function makeSprites() {
    var S = 64;
    sprites = [[255, 246, 227]].concat(TINTS).map(function (c) {
      var s = document.createElement("canvas");
      s.width = s.height = S;
      var x = s.getContext("2d");
      var g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      g.addColorStop(0, "rgba(" + c + ",1)");
      g.addColorStop(0.28, "rgba(" + c + ",.5)");
      g.addColorStop(1, "rgba(" + c + ",0)");
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
      return s;
    });
  }

  function paintSpots() {
    if (!sctx) return;
    if (!sprites) makeSprites();
    var SW = spotHost.offsetWidth, SH = spotHost.offsetHeight;
    if (!SW || !SH) return;

    /* centre de la boule dans le calque (offset* ignore le scale du scroll) */
    var bx = host.offsetLeft - spotHost.offsetLeft + host.offsetWidth / 2;
    var by = host.offsetTop - spotHost.offsetTop + host.offsetHeight * 0.57;
    /* carre assez grand pour couvrir la section quelle que soit la rotation */
    var side = 2 * Math.hypot(Math.max(bx, SW - bx), Math.max(by, SH - by));
    var RES = lite ? 0.5 : 0.6;       /* taches floues : basse resolution suffit */
    var px = Math.round(side * RES);
    if (scv.width !== px) { scv.width = px; scv.height = px; }
    scv.style.width = side + "px";
    scv.style.height = side + "px";
    scv.style.left = (bx - side / 2) + "px";
    scv.style.top = (by - side / 2) + "px";

    var x = sctx;
    x.setTransform(RES, 0, 0, RES, 0, 0);
    x.clearRect(0, 0, side, side);
    x.globalCompositeOperation = "lighter";
    var reach = Math.max(SW, SH);
    var count = lite ? 60 : 130;
    var rnd = mulberry(7);
    for (var i = 0; i < count; i++) {
      var ang = rnd() * Math.PI * 2;
      var dist = reach * (0.16 + Math.pow(rnd(), 0.8) * 0.7);
      var sz = reach * (0.03 + rnd() * 0.05);
      x.globalAlpha = 0.25 + rnd() * 0.6;
      var spr = sprites[rnd() < 0.45 ? 0 : 1 + ((rnd() * 4) | 0)];
      x.drawImage(spr, side / 2 + Math.cos(ang) * dist - sz / 2, side / 2 + Math.sin(ang) * dist - sz / 2, sz, sz);
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = "source-over";
  }

  /* pseudo-aleatoire stable : le motif ne change pas a chaque redimensionnement */
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* --- la boule ------------------------------------------------------- */
  var t0 = performance.now();

  function draw(now) {
    var time = (now - t0) / 1000;
    var a = reduce || frozen ? 0.6 : time * 0.42;
    var still = reduce || frozen;
    ctx.clearRect(0, 0, W, H);

    var R = Math.min(W, H / 1.26) * 0.49;
    var cx = W / 2;
    var cy = H * 0.57;

    /* suspension : tige + anneau */
    ctx.strokeStyle = "rgba(255,246,227,.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, cy - R - 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - R - 8, 9, 0, Math.PI * 2);
    ctx.stroke();

    /* corps sombre de la sphere, pour boucher les interstices */
    ctx.fillStyle = "#14122B";
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.995, 0, Math.PI * 2);
    ctx.fill();

    var ca = Math.cos(a), sa = Math.sin(a);

    for (var q = 0; q < tiles.length; q++) {
      var tl = tiles[q];
      var nn = tl.n;
      var nz = -nn[0] * sa + nn[2] * ca;
      if (nz <= 0.02) continue;                   /* face cachee */
      var nx = nn[0] * ca + nn[2] * sa;
      var ny = nn[1];

      var diff = nx * L[0] + ny * L[1] + nz * L[2];
      if (diff < 0) diff = 0;
      var spec = nx * Hv[0] + ny * Hv[1] + nz * Hv[2];
      spec = spec > 0 ? Math.pow(spec, 22) : 0;
      var tw = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * tl.rate + tl.seed);
      var edge = Math.pow(nz, 0.55);

      var base = 28 + diff * 104 * edge;
      var flash = (spec * 255 + tw * tw * 128 * diff) * edge;
      var r, g, b;
      if (tl.tint) {
        r = base * 0.55 + flash * (tl.tint[0] / 255);
        g = base * 0.55 + flash * (tl.tint[1] / 255);
        b = base * 0.55 + flash * (tl.tint[2] / 255);
      } else {
        r = base + flash * 0.98;
        g = base + flash;
        b = base * 1.12 + flash;
      }
      ctx.fillStyle = "rgb(" + Math.min(255, r | 0) + "," + Math.min(255, g | 0) + "," + Math.min(255, b | 0) + ")";

      var k = tl.k;
      ctx.beginPath();
      ctx.moveTo(cx + (k[0] * ca + k[2] * sa) * R, cy - k[1] * R);
      ctx.lineTo(cx + (k[3] * ca + k[5] * sa) * R, cy - k[4] * R);
      ctx.lineTo(cx + (k[6] * ca + k[8] * sa) * R, cy - k[7] * R);
      ctx.lineTo(cx + (k[9] * ca + k[11] * sa) * R, cy - k[10] * R);
      ctx.closePath();
      ctx.fill();
    }

    /* eclat central */
    var gx = cx - R * 0.34, gy = cy - R * 0.36;
    var sh = ctx.createRadialGradient(gx, gy, 0, gx, gy, R * 0.85);
    sh.addColorStop(0, "rgba(255,255,255,.42)");
    sh.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  var broken = false, frozen = false;
  function safeDraw(now) {
    if (broken || !W) return;
    try { draw(now); }
    catch (err) { broken = true; stop(); }
  }

  /* --- boucle + qualite adaptative ------------------------------------ */
  var visible = false, running = false, raf = 0, last = 0;
  var slow = 0, samples = 0;

  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (now - last < FRAME_MS - 2) return;
    last = now;
    var s = performance.now();
    safeDraw(now);
    var cost = performance.now() - s;

    /* on ignore les premieres images (compilation, chargement) */
    if (++samples > 20) {
      slow = cost > BUDGET ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 12) {
        slow = 0; samples = 0;
        if (level < LEVELS.length - 1) { level++; build(); }
        else { frozen = true; stop(); safeDraw(now); }   /* image fixe */
      }
    }
  }
  function start() {
    if (running || frozen || broken || reduce) return;
    running = true; last = 0; samples = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }
  function sync() {
    if (visible && !document.hidden) start(); else stop();
  }

  /* redimensionnement groupe sur une image, jamais pendant le dessin */
  var pending = false;
  function queueResize() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; resize(); });
  }
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(queueResize);
    ro.observe(host);
    if (spotHost) ro.observe(spotHost);
  } else {
    window.addEventListener("resize", queueResize);
  }

  /* canvas perdu (memoire graphique saturee) : on repart proprement */
  cv.addEventListener("contextlost", function (e) { e.preventDefault(); stop(); });
  cv.addEventListener("contextrestored", function () { W = 0; resize(); sync(); });

  if (window.IntersectionObserver) {
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      sync();
    }, { rootMargin: "80px 0px" }).observe(section || host);
  } else {
    visible = true;
  }
  document.addEventListener("visibilitychange", sync);

  resize();
  sync();
})();
