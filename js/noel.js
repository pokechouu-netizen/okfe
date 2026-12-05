/* ==========================================================================
   OKFE — habillage de Noël sur le site principal.
   S'active tout seul jusqu'au 31 décembre 2026 inclus, puis disparaît.
   ========================================================================== */
(function () {
  "use strict";
  var END = new Date("2027-01-01T00:00:00+01:00");
  if (new Date() >= END && !/[?&]noel\b/.test(location.search)) return;

  var IMG = "assets/img/noel/";
  var root = document.documentElement;
  root.classList.add("is-noel");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s, c) { return (c || document).querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  /* ---------- bonnet ---------- */
  var HAT =
    '<svg class="noel-hat" viewBox="0 0 120 100" aria-hidden="true">' +
    '<path d="M18 78 C28 40 52 14 86 12 C98 12 108 22 104 34 C96 30 88 32 84 40 C76 54 74 66 74 78 Z" fill="#E60000" stroke="#12102A" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M86 12 C78 30 76 50 74 78" fill="none" stroke="#B30000" stroke-width="5" opacity=".6"/>' +
    '<rect x="8" y="70" width="80" height="22" rx="11" fill="#FFF6E3" stroke="#12102A" stroke-width="4"/>' +
    '<circle cx="106" cy="36" r="11" fill="#FFF6E3" stroke="#12102A" stroke-width="4"/></svg>';
  /* le bonnet se pose sur le « o » : on l'accroche a l'image du logo elle-meme */
  [".nav__logo img", ".hero__logo img"].forEach(function (s) {
    var img = $(s); if (!img) return;
    var wrap = el("span", "noel-logo");
    img.parentNode.insertBefore(wrap, img);
    wrap.appendChild(img);
    wrap.insertAdjacentHTML("beforeend", HAT);
  });

  var SANTA =
    '<svg class="noel-santa" viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M14 30 C16 14 30 6 44 8 C52 9 56 16 54 22 C49 19 44 20 42 25 L46 30 Z" fill="#E60000" stroke="#12102A" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="55" cy="23" r="5" fill="#FFF6E3" stroke="#12102A" stroke-width="3"/>' +
    '<circle cx="32" cy="36" r="13" fill="#F6C9A8" stroke="#12102A" stroke-width="3"/>' +
    '<path d="M16 38 C14 50 22 60 32 60 C42 60 50 50 48 38 C44 44 40 45 36 43 C34 46 30 46 28 43 C24 45 20 44 16 38 Z" fill="#FFF6E3" stroke="#12102A" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M27 41 C29 39 31 39 32 41 C33 39 35 39 37 41" fill="none" stroke="#12102A" stroke-width="2.5" stroke-linecap="round"/>' +
    '<circle cx="27" cy="33" r="2" fill="#12102A"/><circle cx="37" cy="33" r="2" fill="#12102A"/>' +
    '<circle cx="32" cy="38" r="3" fill="#F042A6"/>' +
    '<rect x="12" y="25" width="40" height="9" rx="4.5" fill="#FFF6E3" stroke="#12102A" stroke-width="3"/></svg>';

  /* ---------- guirlande ---------- */
  var nav = $(".nav");
  if (nav) {
    var cols = ["#E60000", "#FF66C4", "#3A5AF0", "#FFC72C", "#F042A6"];
    var w = 1200, n = 26, svg = '<svg viewBox="0 0 ' + w + ' 34" preserveAspectRatio="none" aria-hidden="true">';
    var d = "M0 4";
    for (var i = 0; i < n; i++) { var x0 = i * w / n, x1 = (i + 1) * w / n; d += " Q" + (x0 + x1) / 2 + " 20 " + x1 + " 4"; }
    svg += '<path d="' + d + '" fill="none" stroke="#1E3F2A" stroke-width="2.5"/>';
    for (var j = 0; j < n; j++) {
      var cx = (j + .5) * w / n;
      svg += '<g class="bulb" style="--dl:' + (j % 3) * .5 + 's"><rect x="' + (cx - 3) + '" y="9" width="6" height="5" fill="#2b2b2b"/>' +
             '<ellipse cx="' + cx + '" cy="21" rx="6" ry="9" fill="' + cols[j % cols.length] + '"/></g>';
    }
    svg += "</svg>";
    nav.appendChild(el("div", "noel-garland", svg));
  }

  /* ---------- lien Noel dans le menu ---------- */
  var links = $("#menu");
  if (links) {
    var a = el("a", "nav__noel", SANTA + "<span>Noël</span>");
    a.href = "noel.html";
    links.insertBefore(a, links.firstChild);
  }

  /* ---------- bandeau defilant ---------- */
  var tk = $(".ticker");
  if (tk) {
    tk.classList.add("noel-ticker");
    var items = ["HOHOHO OKFE", "Les fêtes du 11 au 31 décembre", "Village de Noël", "Comedy Club le 16",
                 "Élection du pull moche le 21", "L'after officiel le 24", "Bisous 2026 le 31"];
    var html = items.map(function (t) { return "<span>" + t + "</span>"; }).join("");
    $(".ticker__row", tk).innerHTML = html + html;
  }

  /* ---------- stickers ---------- */
  var STK = [
    [".team",   "houx",        "top:1.2rem;right:4%",   "-10deg"],
    [".bras",   "sucre-orge",  "top:1.5rem;left:2%",    "12deg"],
    [".bras",   "cadeau",      "bottom:1.5rem;right:3%", "-8deg", 1],
    [".disco",  "etoile",      "top:1.5rem;right:4%",   "10deg"],
    [".cab",    "chaussettes", "top:1.2rem;left:3%",    "-12deg"],
    [".cab",    "sucette",     "bottom:1.5rem;right:2%", "8deg", 1],
    [".band",   "sapin-deco",  "top:1rem;right:3%",     "6deg"],
    [".avis",   "bonbon",      "top:1.5rem;left:4%",    "-14deg"],
    [".avis",   "houx",        "bottom:1rem;right:4%",  "10deg", 1],
    [".infos",  "cadeau-rose", "top:1.5rem;right:4%",   "8deg"],
    [".infos",  "hohoho",      "bottom:1.5rem;left:3%", "-6deg", 1]
  ];
  STK.forEach(function (s, k) {
    var host = $(s[0]); if (!host) return;
    host.classList.add("noel-host");
    var im = el("img", "noel-stk" + (s[4] ? " noel-stk--hide-m" : ""));
    im.src = IMG + s[1] + ".webp"; im.alt = ""; im.loading = "lazy"; im.setAttribute("aria-hidden", "true");
    im.style.cssText = s[2] + ";--r:" + s[3] + ";--dl:" + (k * .4) + "s";
    host.appendChild(im);
  });

  /* ---------- bulle « programme des fetes » ---------- */
  var fab = el("a", "noel-fab",
    '<img src="' + IMG + 'pere-noel-disco.webp" alt=""><span>HOHOHO OKFE<small>Le programme des fêtes</small></span>');
  fab.href = "noel.html";
  document.body.appendChild(fab);
  /* on la cache quand elle gênerait les flèches du carrousel */
  var pr = $(".presta");
  if (pr && "IntersectionObserver" in window) new IntersectionObserver(function (e) {
    fab.classList.toggle("is-off", e[0].isIntersecting);
  }, { threshold: 0.35 }).observe(pr);

  /* ---------- neige ---------- */
  var hero = $(".hero");
  if (hero && !reduce) {
    var cv = el("canvas", "noel-snow"); cv.setAttribute("aria-hidden", "true");
    cv.style.zIndex = "-1";
    var bg = $(".hero__bg", hero); if (bg) bg.insertAdjacentElement("afterend", cv); else hero.prepend(cv);
    var ctx = cv.getContext("2d"), flakes = [], W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() { W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener("resize", size);
    var N = W < 700 ? 70 : 140;
    for (var f = 0; f < N; f++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.6 + .8, s: Math.random() * .7 + .35, o: Math.random() * 6.28 });
    var visible = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);
    (function tick() {
      if (visible) {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "rgba(255,255,255,.85)";
        for (var i = 0; i < flakes.length; i++) {
          var p = flakes[i];
          p.y += p.s; p.o += .012; p.x += Math.sin(p.o) * .4;
          if (p.y > H + 5) { p.y = -5; p.x = Math.random() * W; }
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    })();
  }
})();
