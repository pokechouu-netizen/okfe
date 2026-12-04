/* =============================================================
   OKFE Millau — interactions
   1. navigation      2. apparitions au scroll
   3. boule disco : pop / depop pilote par le scroll
   4. carrousel plein ecran, bandes qui defilent, compteurs
   4b. fiche detaillee   4c. pop-up reservation
   5. parallaxe legere du collage
   ============================================================= */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- 1. Navigation --------------------------------------- */
  var nav = $(".nav");
  var links = $(".nav__links");
  var burger = $(".nav__burger");

  if (burger) {
    burger.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(open));
    });
    $$("a", links).forEach(function (a) {
      a.addEventListener("click", function () {
        links.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- 2. Apparitions -------------------------------------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });

  $$("[data-rise], [data-pop], [data-in]").forEach(function (el) { io.observe(el); });

  /* ---------- 3. Scroll : nav collante + boule disco -------------- */
  var disco = $(".disco");
  var mono = $("[data-mono]");
  var monoShots = $$(".mono__shot");
  var ticking = false;

  function easeOutBack(x) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  var vh = window.innerHeight;

  function onScroll() {
    ticking = false;
    vh = window.innerHeight;
    /* 1. toutes les lectures de mise en page d'abord... */
    var y = window.scrollY;
    var dr = disco ? disco.getBoundingClientRect() : null;
    var mr = mono ? mono.getBoundingClientRect() : null;
    var prects = reduce ? [] : parallax.map(function (it) { return it.el.getBoundingClientRect(); });

    /* ...2. puis les ecritures : pas d'aller-retour lecture / ecriture */
    if (nav) nav.classList.toggle("is-stuck", y > 40);

    if (dr && dr.bottom > -50 && dr.top < vh + 50) {
      var r = dr;
      var run = r.height - window.innerHeight;
      var p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
      var s, o;
      var MIN = 0.46;                     /* jamais minuscule : elle reste lisible */
      if (p < 0.26) {                     /* elle pop en entrant */
        var q = p / 0.26;
        s = MIN + easeOutBack(q) * (1 - MIN);
        o = Math.min(1, q * 2);
      } else if (p < 0.74) {              /* plateau : pleine taille */
        s = 1; o = 1;
      } else {                            /* elle depop en sortant */
        var q2 = (p - 0.74) / 0.26;
        s = 1 - Math.pow(q2, 1.8) * (1 - MIN);
        o = 1 - Math.pow(q2, 1.4);
      }
      disco.style.setProperty("--disco-s", s.toFixed(3));
      disco.style.setProperty("--disco-p", o.toFixed(3));
    }

    /* section noir & blanc : les projecteurs suivent le defilement */
    if (mr && mr.bottom > -50 && mr.top < vh + 50) {
      var span = mr.height + window.innerHeight;
      var mp = span > 0 ? Math.min(1, Math.max(0, (window.innerHeight - mr.top) / span)) : 0;
      /* intensite : ils s'allument en entrant, plein regime au milieu, s'eteignent en sortant */
      var on;
      if (mp < 0.22) on = mp / 0.22;
      else if (mp < 0.78) on = 1;
      else on = Math.max(0, 1 - (mp - 0.78) / 0.22);
      mono.style.setProperty("--mono-p", mp.toFixed(4));
      mono.style.setProperty("--mono-on", on.toFixed(3));
      /* chaque photo a son propre projecteur, qui va et vient pendant la traversee */
      for (var i = 0; i < monoShots.length; i++) {
        var sweep = Math.sin(mp * Math.PI * 2.4 + i * 1.9);
        monoShots[i].style.setProperty("--bx", (50 + sweep * 62).toFixed(2) + "%");
      }
    }

    /* parallaxe collage */
    if (!reduce) {
      parallax.forEach(function (it, n) {
        var rect = prects[n];
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        var mid = rect.top + rect.height / 2 - vh / 2;
        it.el.style.setProperty("--py", (-mid * it.k).toFixed(1) + "px");
      });
    }
  }

  var parallax = $$("[data-parallax]").map(function (el, i) {
    return { el: el, k: 0.018 + (i % 3) * 0.016 };
  });

  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- 4. Carrousel plein ecran (ce qu'on fait) ------------ */
  /* Une prestation par ecran. Il avance seul, vite ; la souris, le clavier
     ou le doigt le suspendent ; un clic ouvre la fiche detaillee. */
  var slider = $("[data-slider]");
  if (slider) {
    var sTrack = $(".slider__track", slider);
    var slides = $$(".slide", sTrack);
    var sPrev = $("[data-slider-prev]", slider);
    var sNext = $("[data-slider-next]", slider);
    var sDots = $("[data-slider-dots]", slider);
    var sCur = 0, sTimer = 0, sHeld = false;
    var DELAY = 3200;

    slides.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Prestation " + (i + 1));
      b.addEventListener("click", function () { sGo(i); });
      sDots.appendChild(b);
    });
    var sDotBtns = $$("button", sDots);

    function sGo(i) {
      sCur = (i + slides.length) % slides.length;
      sTrack.style.transform = "translateX(" + (-sCur * 100) + "%)";
      slides.forEach(function (s, n) { s.classList.toggle("is-active", n === sCur); });
      sDotBtns.forEach(function (d, n) { d.setAttribute("aria-current", String(n === sCur)); });
    }
    function sPlay() {
      sStop();
      if (reduce || sHeld || document.hidden) return;
      sTimer = setInterval(function () { sGo(sCur + 1); }, DELAY);
    }
    function sStop() { clearInterval(sTimer); sTimer = 0; }

    sPrev.addEventListener("click", function () { sGo(sCur - 1); sPlay(); });
    sNext.addEventListener("click", function () { sGo(sCur + 1); sPlay(); });
    slider.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); sGo(sCur + 1); sPlay(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); sGo(sCur - 1); sPlay(); }
    });

    /* pause : survol, focus clavier, doigt pose */
    function hold() { sHeld = true; sStop(); }
    function release() { sHeld = false; sPlay(); }
    slider.addEventListener("mouseenter", hold);
    slider.addEventListener("mouseleave", release);
    slider.addEventListener("focusin", hold);
    slider.addEventListener("focusout", function (e) { if (!slider.contains(e.relatedTarget)) release(); });

    /* glissement tactile */
    var sx0 = null;
    slider.addEventListener("touchstart", function (e) { sx0 = e.touches[0].clientX; hold(); }, { passive: true });
    slider.addEventListener("touchend", function (e) {
      if (sx0 !== null) {
        var dx = e.changedTouches[0].clientX - sx0;
        if (Math.abs(dx) > 48) sGo(sCur + (dx < 0 ? 1 : -1));
      }
      sx0 = null; release();
    }, { passive: true });

    /* il ne tourne que visible et onglet actif */
    var sVisible = false;
    new IntersectionObserver(function (e) {
      sVisible = e[0].isIntersecting;
      if (sVisible) sPlay(); else sStop();
    }, { threshold: 0.2 }).observe(slider);
    document.addEventListener("visibilitychange", function () { if (sVisible) sPlay(); });

    sGo(0);
  }

  /* ---------- 4a. Bandes qui defilent (affiches, avis) ------------ */
  /* Pilotees en JS : la serie est dupliquee jusqu'a couvrir deux ecrans,
     puis glisse a vitesse constante ; quand la premiere serie est sortie,
     on la remet au debut sans que rien ne bouge a l'ecran. */
  function marquee(root) {
    var track = root.firstElementChild;
    if (!track || !track.children.length) return;
    var speed = parseFloat(root.getAttribute("data-speed")) || 50;   /* px/s */
    var originals = $$(":scope > *", track);

    if (reduce) { root.classList.add("is-static"); return; }

    var setW = 0, x = 0, held = false, visible = false, raf = 0, last = 0;

    function build() {
      /* on repart des originaux */
      $$(":scope > [data-clone]", track).forEach(function (c) { track.removeChild(c); });
      var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
      setW = 0;
      originals.forEach(function (el) { setW += el.getBoundingClientRect().width + gap; });
      if (!setW) return;
      var need = root.clientWidth * 2 + setW;
      var total = setW;
      while (total < need) {
        originals.forEach(function (el) {
          var k = el.cloneNode(true);
          k.setAttribute("data-clone", "");
          k.setAttribute("aria-hidden", "true");
          k.removeAttribute("tabindex");
          track.appendChild(k);
        });
        total += setW;
      }
      x = x % setW;
      track.style.transform = "translate3d(" + (-x) + "px,0,0)";
    }

    function step(now) {
      raf = requestAnimationFrame(step);
      if (!last) { last = now; return; }
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (held) return;
      x += speed * dt;
      if (x >= setW) x -= setW;
      track.style.transform = "translate3d(" + (-x) + "px,0,0)";
    }
    function start() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(step); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    root.addEventListener("mouseenter", function () { held = true; });
    root.addEventListener("mouseleave", function () { held = false; });
    root.addEventListener("focusin", function () { held = true; });
    root.addEventListener("focusout", function (e) { if (!root.contains(e.relatedTarget)) held = false; });
    root.addEventListener("touchstart", function () { held = true; }, { passive: true });
    root.addEventListener("touchend", function () { held = false; }, { passive: true });

    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible) start(); else stop();
    }, { rootMargin: "60px 0px" }).observe(root);
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });

    /* clones dupliques par le sheet : les clics sur un clone ouvrent la fiche aussi */
    track.addEventListener("click", function (e) {
      var c = e.target.closest("[data-clone][data-open-sheet]");
      if (c && !e.target.closest("a")) openSheet(c);
    });

    var pending = false;
    window.addEventListener("resize", function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; build(); });
    });
    /* les images arrivent apres : on remesure quand elles sont la */
    $$("img", track).forEach(function (im) { if (!im.complete) im.addEventListener("load", build, { once: true }); });
    build();
  }
  /* ---------- 4a-1. Le livre des evenements (tourne-pages) --------- */
  var book = $("[data-book]");
  if (book) {
    var spreads = $$(".spread", book);
    var flip = $(".flip", book);
    var flipBack = $(".flip__face--back img", book);
    var bPrev = $("[data-book-prev]");
    var bNext = $("[data-book-next]");
    var bCount = $("[data-book-count]");
    var bDotsWrap = $("[data-book-dots]");
    var bCur = 0, bBusy = false;

    spreads.forEach(function (sp, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Article " + (i + 1));
      b.addEventListener("click", function () { bGo(i); });
      bDotsWrap.appendChild(b);
    });
    var bDots = $$("button", bDotsWrap);

    function bPaint() {
      spreads.forEach(function (sp, i) { sp.classList.toggle("is-active", i === bCur); });
      bDots.forEach(function (d, i) { d.setAttribute("aria-current", String(i === bCur)); });
      if (bCount) bCount.textContent = (bCur + 1) + " / " + spreads.length;
      bPrev.disabled = bCur === 0;
      bNext.disabled = bCur === spreads.length - 1;
    }

    function bGo(i) {
      if (bBusy || i === bCur || i < 0 || i >= spreads.length) return;
      var dir = i > bCur ? 1 : -1;
      bBusy = true;
      if (reduce || !flip) { bCur = i; bPaint(); bBusy = false; return; }
      var img = $(".spread__img img", spreads[i]);
      if (flipBack && img) flipBack.src = img.currentSrc || img.src;
      flip.className = "flip " + (dir > 0 ? "is-turning" : "is-turning-back");
      setTimeout(function () { bCur = i; bPaint(); }, 300);
      setTimeout(function () { flip.className = "flip"; bBusy = false; }, 660);
    }

    bNext.addEventListener("click", function () { bGo(bCur + 1); });
    bPrev.addEventListener("click", function () { bGo(bCur - 1); });
    book.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); bGo(bCur + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); bGo(bCur - 1); }
    });
    var bx0 = null;
    book.addEventListener("touchstart", function (e) { bx0 = e.touches[0].clientX; }, { passive: true });
    book.addEventListener("touchend", function (e) {
      if (bx0 === null) return;
      var dx = e.changedTouches[0].clientX - bx0;
      if (Math.abs(dx) > 48) bGo(bCur + (dx < 0 ? 1 : -1));
      bx0 = null;
    }, { passive: true });
    bPaint();
  }

  /* ---------- 4a-2. Affiches datees + vignette « prochaine date » --- */
  /* Chaque affiche porte data-date (AAAA-MM-JJ). Une affiche passee est
     masquee des le lendemain ; la plus proche alimente la vignette, qui
     n'apparait que pendant que la section evenements est a l'ecran. */
  var affHost = $("[data-affiches]");
  if (affHost) {
    var JOURS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
    var MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    var today = new Date(); today.setHours(0, 0, 0, 0);

    function parseDay(str) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || "");
      return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
    }
    function fmtDay(d) { return JOURS[d.getDay()] + " " + d.getDate() + " " + MOIS[d.getMonth()]; }

    var upcoming = [];
    $$(".affiche", affHost).forEach(function (a) {
      var d = parseDay(a.getAttribute("data-date"));
      if (!d || d < today) { a.hidden = true; a.parentNode.removeChild(a); return; }   /* passee : retiree avant la bande */
      var tag = a.getAttribute("data-tag");
      var chip = $(".affiche__tag", a);
      if (chip && tag) chip.classList.add("affiche__tag--" + tag);
      /* la date precise, ecrite en tete du bandeau et dans la fiche */
      var band = $(".affiche__band", a);
      if (band) {
        var dt = document.createElement("span");
        dt.className = "affiche__date";
        dt.textContent = fmtDay(d);
        band.insertBefore(dt, band.firstChild);
      }
      a.setAttribute("data-when", fmtDay(d) + (a.getAttribute("data-when") ? " · " + a.getAttribute("data-when") : ""));
      upcoming.push({ el: a, date: d });
    });
    upcoming.sort(function (x, y) { return x.date - y.date; });

    var empty = $("[data-affiches-empty]");
    if (!upcoming.length) {
      affHost.hidden = true;
      if (empty) empty.hidden = false;
    }

    /* vignette */
    var nextBtn = $("[data-next]");
    if (nextBtn && upcoming.length) {
      var n = upcoming[0];
      $("[data-next-img]", nextBtn).src = n.el.getAttribute("data-img");
      $("[data-next-title]", nextBtn).textContent = n.el.getAttribute("data-title");
      $("[data-next-date]", nextBtn).textContent = fmtDay(n.date);
      var days = Math.round((n.date - today) / 864e5);
      $("[data-next-j]", nextBtn).textContent = days === 0 ? "ce soir" : days === 1 ? "demain" : "J-" + days;
      nextBtn.addEventListener("click", function () { openSheet(n.el); });

      var section = affHost.closest("section") || affHost;
      new IntersectionObserver(function (e) {
        var on = e[0].isIntersecting;
        if (on) { nextBtn.hidden = false; requestAnimationFrame(function () { nextBtn.classList.add("is-on"); }); }
        else {
          nextBtn.classList.remove("is-on");
          setTimeout(function () { if (!nextBtn.classList.contains("is-on")) nextBtn.hidden = true; }, 500);
        }
      }, { threshold: 0.12 }).observe(section);
    }
  }


  $$("[data-marquee]").forEach(marquee);

  /* ---------- 4a bis. Compteurs facon tableau d'aeroport ----------- */
  /* Chaque chiffre est un volet coupe en deux ; il defile de 0 jusqu'au
     bon nombre quand le bloc entre a l'ecran. */
  var counters = $("[data-counters]");
  if (counters) {
    var flaps = $$(".flap", counters);
    var NBSP = " ";                                  /* espace fine : 60 000 */
    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP); }

    function render(el, n) {
      var str = fmt(n);
      var cells = $$(".flap__cell", el);
      /* on cree les cases une fois, sur la longueur du nombre final */
      if (!cells.length) {
        var final = fmt(+el.getAttribute("data-count"));
        for (var i = 0; i < final.length; i++) {
          var c = document.createElement("span");
          var isSep = final[i] === NBSP;
          c.className = "flap__cell" + (isSep ? " flap__cell--sep" : "");
          c.innerHTML = isSep ? "" : '<span class="flap__half flap__half--top"><b></b></span><span class="flap__half flap__half--bot"><b></b></span>';
          el.appendChild(c);
        }
        cells = $$(".flap__cell", el);
      }
      var pad = str.padStart(cells.length, "0");
      for (var k = 0; k < cells.length; k++) {
        var cell = cells[k];
        if (cell.classList.contains("flap__cell--sep")) continue;
        var ch = pad[k] === NBSP ? "0" : pad[k];
        var bs = $$("b", cell);
        if (bs[0].textContent !== ch) {
          bs[0].textContent = ch; bs[1].textContent = ch;
          cell.classList.remove("is-flip");
          void cell.offsetWidth;
          cell.classList.add("is-flip");
        }
      }
    }

    function run(el) {
      var target = +el.getAttribute("data-count");
      if (reduce) { render(el, target); return; }
      var t0 = performance.now(), dur = 2200 + Math.min(1200, target / 60);
      var lastVal = -1;
      function tick(now) {
        var p = Math.min(1, (now - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);                   /* freine en arrivant */
        var v = Math.round(target * e);
        if (v !== lastVal) { render(el, v); lastVal = v; }
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    flaps.forEach(function (f) { render(f, 0); });
    new IntersectionObserver(function (e, obs) {
      if (!e[0].isIntersecting) return;
      obs.disconnect();
      flaps.forEach(function (f, i) { setTimeout(function () { run(f); }, i * 180); });
    }, { threshold: 0.35 }).observe(counters);
  }

  /* ---------- 4b. Fiche evenement --------------------------------- */
  var sheet = $("[data-sheet]");
  /* accessible depuis les bandes qui defilent (clones), meme si la fiche manque */
  var sheetOpen = null;
  function openSheet(btn) { if (sheetOpen) sheetOpen(btn); }
  if (sheet) {
    var sImg = $("[data-sheet-img]", sheet);
    var sTitle = $("[data-sheet-title]", sheet);
    var sWhen = $("[data-sheet-when]", sheet);
    var sText = $("[data-sheet-text]", sheet);
    var sList = $("[data-sheet-list]", sheet);
    var opener = null;

    sheetOpen = function (btn) {
      var d = btn.dataset;
      sImg.src = d.img;
      sImg.alt = d.alt || "";
      sTitle.textContent = d.title;
      sWhen.textContent = d.when;
      sText.textContent = d.text;
      sList.innerHTML = "";
      (d.meta || "").split("|").forEach(function (pair) {
        if (!pair.trim()) return;
        var p = pair.split("::");
        var li = document.createElement("li");
        li.innerHTML = "<b></b><span></span>";
        li.firstChild.textContent = p[0];
        li.lastChild.textContent = p[1] || "";
        sList.appendChild(li);
      });
      opener = btn;
      sheet.classList.add("is-open");
      document.body.style.overflow = "hidden";
      $(".sheet__close", sheet).focus();
    };

    function closeSheet() {
      sheet.classList.remove("is-open");
      document.body.style.overflow = "";
      if (opener) opener.focus();
    }

    $$("[data-open-sheet]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        if (e.target.closest("a")) return;              /* lien imbrique (Instagram) */
        openSheet(b);
      });
      /* les fiches sont des articles cliquables : Entree / Espace ouvrent aussi */
      if (b.tagName !== "BUTTON") {
        b.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSheet(b); }
        });
      }
    });
    $(".sheet__close", sheet).addEventListener("click", closeSheet);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) closeSheet(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheet.classList.contains("is-open")) closeSheet();
    });
  }

  /* ---------- 4c. Pop-up reservation ------------------------------ */
  var call = $("[data-call-overlay]");
  if (call) {
    var callOpener = null;
    /* rang de chaque chiffre : ils apparaissent un par un a l'ouverture */
    $$(".call__number span", call).forEach(function (sp, i) { sp.style.setProperty("--i", i); });

    function openCall(btn) {
      callOpener = btn || null;
      call.hidden = false;
      /* on force un recalcul de style : la transition demarre meme si les
         animations de l'onglet sont suspendues (onglet en arriere-plan). */
      void call.offsetWidth;
      call.classList.add("is-open");
      document.body.style.overflow = "hidden";
      $(".call__close", call).focus();
    }

    function closeCall() {
      call.classList.remove("is-open");
      document.body.style.overflow = "";
      setTimeout(function () { call.hidden = true; }, 340);
      if (callOpener) callOpener.focus();
    }

    $$("[data-call]").forEach(function (b) {
      b.addEventListener("click", function () { openCall(b); });
    });
    $(".call__close", call).addEventListener("click", closeCall);
    call.addEventListener("click", function (e) { if (e.target === call) closeCall(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !call.hidden) closeCall();
    });
    /* appeler ou ecrire referme la pop-up derriere soi */
    $$("a[href^='tel:'], a[href^='mailto:']", call).forEach(function (a) {
      a.addEventListener("click", function () { setTimeout(closeCall, 400); });
    });
  }

  /* ---------- 5. Annee courante ----------------------------------- */
  var y = $("[data-year]");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- 6. Video du hero : pause hors ecran, anti-gel --------- */
  /* - MP4 (H.264) servi en premier : decode par la carte graphique partout,
       la ou le WebM/VP9 est souvent decode par le processeur et saccade.
     - La lecture automatique peut etre refusee : on force les bons reglages,
       on relance des que la video est prete, puis au premier geste.
     - Garde-fou : si l'image ne bouge plus alors qu'elle devrait, on relance ;
       au 3e blocage on rend l'affiche fixe (le poster) et on arrete la. */
  var hv = $(".hero__bg video");
  if (hv) {
    var heroVisible = true, dead = false;
    hv.muted = true;
    hv.defaultMuted = true;
    hv.setAttribute("muted", "");
    hv.playsInline = true;
    hv.setAttribute("playsinline", "");
    hv.setAttribute("webkit-playsinline", "");

    var shouldPlay = function () { return !dead && heroVisible && !document.hidden; };
    var tryPlay = function () {
      if (!shouldPlay() || !hv.paused) return;
      var pr = hv.play();
      if (pr && pr.catch) pr.catch(function () {});
    };

    /* abandon : on garde l'affiche fixe, plus aucune tentative */
    var giveUp = function () {
      dead = true;
      clearInterval(watch);
      try { hv.pause(); } catch (e) {}
      hv.removeAttribute("autoplay");
      hv.style.display = "none";
      hv.parentNode.style.backgroundImage = "url(" + (hv.getAttribute("poster") || "") + ")";
      hv.parentNode.style.backgroundSize = "cover";
      hv.parentNode.style.backgroundPosition = "center";
    };

    ["loadeddata", "canplay"].forEach(function (ev) { hv.addEventListener(ev, tryPlay); });
    hv.addEventListener("error", giveUp);
    /* la boucle a parfois besoin d'un coup de pouce apres la fin */
    hv.addEventListener("ended", function () { hv.currentTime = 0; tryPlay(); });
    hv.addEventListener("stalled", tryPlay);
    hv.addEventListener("waiting", function () { if (hv.readyState >= 3) tryPlay(); });
    if (hv.readyState < 2) hv.load();
    tryPlay();

    var gesture = function () {
      tryPlay();
      if (!hv.paused || dead) {
        ["touchstart", "pointerdown", "keydown"].forEach(function (ev) { window.removeEventListener(ev, gesture); });
      }
    };
    ["touchstart", "pointerdown", "keydown"].forEach(function (ev) {
      window.addEventListener(ev, gesture, { passive: true });
    });

    /* chien de garde : l'image doit avancer quand elle est censee jouer */
    var lastT = -1, stuck = 0, stalls = 0;
    var watch = setInterval(function () {
      if (!shouldPlay()) { lastT = -1; stuck = 0; return; }
      if (hv.paused) { tryPlay(); return; }
      var t = hv.currentTime;
      if (Math.abs(t - lastT) < 0.05) {
        if (++stuck >= 2) {                       /* ~1,5 s sans bouger */
          stuck = 0; stalls++;
          if (stalls >= 3) { giveUp(); return; }
          /* relance : on saute une image, sinon on recharge la source */
          if (stalls === 1) { try { hv.currentTime = t + 0.1; } catch (e) {} tryPlay(); }
          else { hv.load(); tryPlay(); }
        }
      } else { stuck = 0; }
      lastT = t;
    }, 750);

    document.addEventListener("visibilitychange", tryPlay);
    new IntersectionObserver(function (e) {
      heroVisible = e[0].isIntersecting;
      if (heroVisible) tryPlay(); else hv.pause();
    }, { threshold: 0.05 }).observe(hv);
  }
})();
