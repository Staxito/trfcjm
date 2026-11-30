/* trfcjm — plan glissant, dérive des tuiles, ouverture en modale.

   Trois morceaux indépendants :
     1. la dérive        — valeurs aléatoires passées au CSS, qui anime
     2. le glissement    — pointeur unifié souris/tactile, avec inertie
     3. la modale        — expansion de la tuile vers le panneau (FLIP)

   Rien ne tourne en boucle au repos : chaque animation s'arrête d'elle-même.
*/
(function () {
  "use strict";

  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var stage  = document.getElementById("stage");
  var world  = document.getElementById("world");
  var mark   = document.querySelector(".mark");
  var hint   = document.getElementById("hint");
  var veil   = document.getElementById("veil");
  var sheet  = document.getElementById("sheet");
  var panel  = document.getElementById("sheet-panel");
  var sImg   = document.getElementById("sheet-img");
  var sBody  = document.getElementById("sheet-body");
  var sClose = document.getElementById("sheet-close");
  var tiles  = [].slice.call(document.querySelectorAll(".tile"));

  if (!stage || !world) return;

  function alea(min, max) { return min + Math.random() * (max - min); }

  /* -----------------------------------------------------------
     1. Dérive — chaque tuile reçoit sa propre amplitude, sa durée
     et son décalage, pour qu'aucune ne bouge en rythme avec une autre.
     ----------------------------------------------------------- */

  tiles.forEach(function (tile) {
    var drift = tile.querySelector(".tile__drift");
    if (!drift) return;
    drift.style.setProperty("--dx", alea(-16, 16).toFixed(1) + "px");
    drift.style.setProperty("--dy", alea(-14, 14).toFixed(1) + "px");
    drift.style.setProperty("--dur", alea(14, 28).toFixed(1) + "s");
    drift.style.setProperty("--delay", (-alea(0, 20)).toFixed(1) + "s");
  });

  /* -----------------------------------------------------------
     2. Glissement du plan
     ----------------------------------------------------------- */

  var ouverte = null;              // la tuile actuellement ouverte en modale
  var px = 0, py = 0;              // position courante du plan
  var vx = 0, vy = 0;              // vitesse, pour l'inertie au relâchement
  var startX = 0, startY = 0, originX = 0, originY = 0;
  var lastX = 0, lastY = 0;
  var dragging = false, moved = false, glisse = 0;

  function bornes() {
    // Le plan est plus grand que l'écran : on l'empêche seulement de
    // découvrir du vide au-delà de ses bords.
    return {
      minX: Math.min(0, stage.clientWidth - world.offsetWidth),
      minY: Math.min(0, stage.clientHeight - world.offsetHeight)
    };
  }

  function poser(x, y) {
    var b = bornes();
    px = Math.max(b.minX, Math.min(0, x));
    py = Math.max(b.minY, Math.min(0, y));
    world.style.setProperty("--px", px + "px");
    world.style.setProperty("--py", py + "px");
  }

  // On démarre au centre du plan : il y a alors à découvrir dans toutes
  // les directions, pas seulement vers la droite et vers le bas.
  function centrer() {
    var b = bornes();
    poser(b.minX / 2, b.minY / 2);
  }

  centrer();
  window.addEventListener("resize", centrer);

  // 0,90 et non 0,94 : la distance parcourue après le relâchement vaut à peu
  // près la dernière vitesse divisée par (1 - FREIN). À 0,94 cela faisait
  // seize fois la vitesse, et le moindre geste vif projetait le plan contre
  // ses bords.
  var FREIN = 0.90;
  var V_MAX = 36;   // px par image : au-delà, c'est un à-coup, pas une intention

  function brider(v) { return Math.max(-V_MAX, Math.min(V_MAX, v)); }

  function inertie() {
    vx *= FREIN;
    vy *= FREIN;
    poser(px + vx, py + vy);
    if (Math.abs(vx) > 0.15 || Math.abs(vy) > 0.15) {
      glisse = requestAnimationFrame(inertie);
    }
  }

  stage.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (ouverte) return;   // le voile masque le plan : il ne doit pas bouger dessous
    cancelAnimationFrame(glisse);
    dragging = true;
    moved = false;
    vx = vy = 0;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    originX = px;
    originY = py;
    stage.classList.add("is-dragging");
    // Pas de setPointerCapture ici : capturer dès l'appui redirige le `click`
    // vers le plan, et le bouton de la tuile ne le reçoit jamais. On ne
    // capture qu'une fois le glissement engagé — cas où le clic est de toute
    // façon annulé.
  });

  stage.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var dx = e.clientX - startX;
    var dy = e.clientY - startY;

    // En deçà de 6 px on considère que c'est un clic qui tremble, pas un
    // glissement : sans ce seuil, ouvrir une tuile devient impossible.
    if (!moved && Math.abs(dx) + Math.abs(dy) > 6) {
      moved = true;
      if (hint) hint.classList.add("is-gone");
      // Maintenant seulement : le pointeur peut sortir du plan sans que le
      // glissement s'interrompe.
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* sans effet */ }
    }
    if (!moved) return;

    // Vitesse lissée : une seule image peut donner un delta aberrant, qui
    // se retrouverait multiplié par l'inertie.
    vx = brider(vx * 0.6 + (e.clientX - lastX) * 0.4);
    vy = brider(vy * 0.6 + (e.clientY - lastY) * 0.4);
    lastX = e.clientX;
    lastY = e.clientY;
    poser(originX + dx, originY + dy);
  });

  function relacher(e) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("is-dragging");
    if (e && e.pointerId != null && stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
    if (moved && !calme) glisse = requestAnimationFrame(inertie);
  }

  stage.addEventListener("pointerup", relacher);
  stage.addEventListener("pointercancel", relacher);

  /* La marque suit la souris, bornée et lissée : collée au curseur le
     mouvement serait nerveux. */
  if (mark && !calme) {
    var vise = 0, actuel = 0, anime = false;

    function tourner() {
      var ecart = vise - actuel;
      if (Math.abs(ecart) < 0.01) { actuel = vise; anime = false; }
      actuel += ecart * 0.08;
      mark.style.setProperty("--spin", actuel.toFixed(2) + "deg");
      if (anime) requestAnimationFrame(tourner);
    }

    window.addEventListener("pointermove", function (e) {
      vise = ((e.clientX / window.innerWidth) * 2 - 1) * 18;
      if (!anime) { anime = true; requestAnimationFrame(tourner); }
    }, { passive: true });
  }

  /* -----------------------------------------------------------
     3. Modale — la tuile s'agrandit jusqu'au panneau (FLIP)
     ----------------------------------------------------------- */

  var rendre = null;       // l'élément à qui rendre le focus

  function flip(depuis) {
    // On mesure le panneau une fois en place, puis on le ramène par
    // transformation sur la tuile de départ avant de le laisser revenir.
    var vers = panel.getBoundingClientRect();
    var sx = depuis.width / vers.width;
    var sy = depuis.height / vers.height;
    return [
      { transform: "translate(" + (depuis.left - vers.left) + "px," +
                   (depuis.top - vers.top) + "px) scale(" + sx + "," + sy + ")" },
      { transform: "none" }
    ];
  }

  function ouvrir(tile) {
    var img = tile.querySelector("img");
    var legende = tile.querySelector("figcaption");
    if (!img || ouverte) return;

    ouverte = tile;
    rendre = document.activeElement;

    sImg.src = img.currentSrc || img.src;
    sImg.alt = "";
    sBody.innerHTML = legende ? legende.innerHTML : "";
    var titre = sBody.querySelector("h2");
    if (titre) titre.id = "sheet-title";

    var depuis = img.getBoundingClientRect();

    veil.hidden = false;
    sheet.hidden = false;
    // Forcer un calcul de style : sans ça la transition du voile est sautée.
    void veil.offsetWidth;
    veil.classList.add("is-on");
    sheet.classList.add("is-on");
    tile.classList.add("is-open");

    if (!calme && panel.animate) {
      panel.animate(flip(depuis), {
        duration: 420,
        easing: "cubic-bezier(0.2, 0.7, 0.3, 1)"
      });
    }

    document.body.style.overflow = "hidden";
    sClose.focus({ preventScroll: true });
  }

  function fermer() {
    if (!ouverte) return;
    var tile = ouverte;
    var img = tile.querySelector("img");
    ouverte = null;

    var fini = function () {
      veil.hidden = true;
      sheet.hidden = true;
      tile.classList.remove("is-open");
      if (rendre && rendre.focus) rendre.focus({ preventScroll: true });
    };

    veil.classList.remove("is-on");
    sheet.classList.remove("is-on");

    if (!calme && panel.animate && img) {
      var anim = panel.animate(flip(img.getBoundingClientRect()).reverse(), {
        duration: 320,
        easing: "cubic-bezier(0.4, 0, 0.6, 1)"
      });
      anim.onfinish = fini;
      // Si l'animation ne se termine jamais (onglet masqué), on ferme quand même.
      setTimeout(function () { if (!ouverte) fini(); }, 500);
    } else {
      fini();
    }
  }

  tiles.forEach(function (tile) {
    var btn = tile.querySelector(".tile__btn");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      if (moved) { e.preventDefault(); return; }   // c'était un glissement
      ouvrir(tile);
    });
  });

  sClose.addEventListener("click", fermer);
  veil.addEventListener("click", fermer);
  sheet.addEventListener("click", function (e) {
    if (e.target === sheet) fermer();               // clic à côté du panneau
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && ouverte) fermer();
  });

  // Première interaction : l'indication n'a plus lieu d'être.
  window.addEventListener("pointerdown", function () {
    if (hint) hint.classList.add("is-gone");
  }, { once: true });
})();
