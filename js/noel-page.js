/* HOHOHO OKFE — page des fêtes */
(function () {
  "use strict";

  var IMG = "assets/img/noel/";
  var TEL = "tel:+33565423624";

  /* ---------- programme (repris de l'affiche) ---------- */
  var DAYS = [
    { d: 11, c: "red",   s: 2, m: 1, t: "It's tiiiiimeeeee", x: "Le Père Noël débarque, le village de Noël ouvre et Tintin nous ambiance !", deco: "tuiles/t12" },
    { d: 12, c: "rose",  s: 2, m: 1, t: "Final de la grande parade", x: "Avec DJ 2G" },
    { d: 13, c: "red",   s: 2, m: 1, t: "2nd round", x: "du final de la parade" },
    { d: 15, c: "pink",  s: 2, m: 1, t: "Show de magie", x: "Bonus : concert de Nat au coin du feu", deco: "tuiles/t01" },
    { d: 16, c: "brown", s: 4, m: 2, t: "Comedy Club", x: "Une bande d'humoristes prend ses quartiers à l'OKFE.<small>Places limitées : réservations obligatoires</small>", deco: "tuiles/t19", cta: "Réserver ma place" },
    { d: 17, c: "pink",  s: 3, m: 1, t: "Illuminations du Beffroi", x: "Mapping tous les jours à 18h — et bringue avec Chop &lt;3" },
    { d: 18, c: "blue",  s: 3, m: 1, t: "Soirée Folie Douce", x: "", deco: "tuiles/t08" },
    { d: 19, c: "red",   s: 4, m: 2, t: "Saturday Night Fever", x: "Course des Pères Noël · Apéro avec les Aquatrucs · DJ Amaze DJ, Pierre Hoffmann, Deejay Tintin", deco: "tuiles/t32" },
    { d: 20, c: "pink",  s: 2, m: 2, t: "La compagnie déjantée", x: "sur scène" },
    { d: 21, c: "blue",  s: 4, m: 2, t: "Élection du pull moche", x: "Un défilé, une scène, un jury et un champion.<small>Sculpture sur glace à 16h</small>", deco: "tuiles/t31" },
    { d: 22, c: "rose",  s: 2, m: 1, t: "Concert de Tristan", x: "" },
    { d: 23, c: "red",   s: 3, m: 1, t: "Soirée Brésil", x: "Concert de Leslie — voilà de quoi te réchauffer" },
    { d: 24, c: "brown", s: 3, m: 1, t: "L'after officiel", x: "La bringue de Noël", deco: "pere-noel-disco" },
    { d: 26, c: "pink",  s: 2, m: 1, t: "Saturday Night", x: "DJ Pierre Hoffmann" },
    { d: 31, c: "brown", s: 4, m: 1, t: "Bisous 2026 !", x: "Huîtres, foie gras, apéro, champagne… bref on fait la fête ensemble jusqu'au bout de la nuit !", deco: "etincelles", cta: "Réserver le 31" }
  ];
  var DOW = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

  /* date du jour a Paris (ou ?date=2026-12-16 pour tester) */
  function today() {
    var q = /[?&]date=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
    if (q) return { y: +q[1], m: +q[2], d: +q[3] };
    var p = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
    return { y: +o.year, m: +o.month, d: +o.day };
  }
  var now = today();
  var inDec = now.y === 2026 && now.m === 12;
  var before = now.y < 2026 || (now.y === 2026 && now.m < 12);

  /* ---------- grille ---------- */
  var grid = document.querySelector("[data-grid]");
  DAYS.forEach(function (o) {
    var el = document.createElement("article");
    el.className = "day day--" + o.c + (o.deco ? " has-deco" : "");
    el.id = "j" + o.d;
    el.style.setProperty("--span", o.s);
    el.style.setProperty("--span-m", o.m);
    var dow = DOW[new Date(2026, 11, o.d).getDay()];
    el.innerHTML =
      '<div class="day__dow">' + dow + " " + o.d + " déc.</div>" +
      '<div class="day__num">' + o.d + "</div>" +
      '<h3 class="day__title">' + o.t + "</h3>" +
      (o.x ? '<p class="day__txt">' + o.x + "</p>" : "") +
      (o.cta ? '<a class="pill pill--cream day__cta" href="' + TEL + '">' + o.cta + "</a>" : "") +
      (o.deco ? '<img class="day__deco' + (o.deco.indexOf('tuiles') === 0 ? ' day__deco--tile' : '') + '" src="' + IMG + o.deco + '.webp" alt="" loading="lazy">' : "");
    if (inDec && o.d === now.d) el.classList.add("is-today");
    if (inDec && o.d < now.d) el.classList.add("is-past");
    grid.appendChild(el);
  });

  /* ---------- bandeau « ce soir » ---------- */
  var bar = document.querySelector("[data-tonight]");
  var next = null, tag = "Ce soir à l'OKFE";
  if (before) { next = DAYS[0]; tag = "Ça commence le"; }
  else if (inDec) {
    for (var i = 0; i < DAYS.length; i++) if (DAYS[i].d >= now.d) { next = DAYS[i]; break; }
    if (next && next.d !== now.d) tag = "Prochain rendez-vous";
  }
  if (next) {
    var dw = DOW[new Date(2026, 11, next.d).getDay()];
    document.querySelector("[data-tonight-tag]").textContent = tag;
    document.querySelector("[data-tonight-what]").innerHTML =
      (next.d === now.d && inDec ? "" : dw + " " + next.d + " déc. · ") + next.t;
    document.querySelector("[data-tonight-link]").href = "#j" + next.d;
    bar.hidden = false;
  }

  /* ---------- mosaiques d'icones ---------- */
  /* tuiles decoupees telles quelles dans l'affiche (fond + motif) */
  var NT = 70, seed = 7;
  function rnd(n) { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * n); }
  document.querySelectorAll("[data-mosaic]").forEach(function (m) {
    var rows = m.classList.contains("mosaic--band") ? 1 : 2;
    var n = (+m.getAttribute("data-mosaic")) * rows;
    var last = -1;
    for (var k = 0; k < n; k++) {
      var c; do { c = rnd(NT); } while (c === last);
      last = c;
      var t = document.createElement("span");
      t.className = "tile";
      t.innerHTML = '<img src="' + IMG + "tuiles/t" + (c < 10 ? "0" : "") + c + '.webp" alt="" loading="lazy">';
      m.appendChild(t);
    }
  });
})();
