/* trfcjm — plan infini, dérive des tuiles, ouverture en modale.

   Quatre morceaux indépendants :
     1. la dérive      — valeurs aléatoires passées au CSS, qui anime
     2. la répétition  — le plan est cloné en damier, le déplacement est
                         ramené modulo sa taille : plus aucun bord
     3. le glissement  — pointeur unifié souris/tactile, avec inertie
     4. la modale      — expansion de la tuile vers le panneau (FLIP)

   Rien ne tourne en boucle au repos : chaque animation s'arrête d'elle-même.
*/
(function () {
  "use strict";

  var calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var stage  = document.getElementById("stage");
  var field  = document.getElementById("field");
  var world  = document.getElementById("world");
  var mark   = document.querySelector(".mark");
  var hint   = document.getElementById("hint");
  var veil   = document.getElementById("veil");
  var sheet  = document.getElementById("sheet");
  var panel  = document.getElementById("sheet-panel");
  var sImg   = document.getElementById("sheet-img");
  var sBody  = document.getElementById("sheet-body");
  var sClose = document.getElementById("sheet-close");

  if (!stage || !field || !world) return;

  function alea(min, max) { return min + Math.random() * (max - min); }

  /* -----------------------------------------------------------
     1. Dérive — chaque tuile reçoit son amplitude, sa durée et son
     décalage, pour qu'aucune ne bouge en rythme avec une autre.
     Appliqué AVANT le clonage : une tuile et ses copies dérivent
     alors à l'identique, ce qui est bien le but puisqu'elles
     représentent le même projet.
     ----------------------------------------------------------- */

  [].forEach.call(world.querySelectorAll(".tile__drift"), function (drift) {
    drift.style.setProperty("--dx", alea(-16, 16).toFixed(1) + "px");
    drift.style.setProperty("--dy", alea(-14, 14).toFixed(1) + "px");
    drift.style.setProperty("--dur", alea(14, 28).toFixed(1) + "s");
    drift.style.setProperty("--delay", (-alea(0, 20)).toFixed(1) + "s");
  });

  /* -----------------------------------------------------------
     2. Répétition — un damier 2×2 de copies du plan.

     Le déplacement est ramené dans [-W, 0) : la copie d'origine couvre
     alors toujours le bord gauche de l'écran, et sa voisine de droite
     le reste. Deux colonnes suffisent donc, à condition que le plan soit
     au moins aussi large que la fenêtre — ce que `ajuster()` garantit.
     ----------------------------------------------------------- */

  var W = 0, H = 0;
  var clones = [];

  function creerClones() {
    clones.forEach(function (c) { c.remove(); });
    clones = [];
    [[1, 0], [0, 1], [1, 1]].forEach(function (d) {
      var c = world.cloneNode(true);
      c.removeAttribute("id");
      // Les copies sont décoratives : une seule version compte pour les
      // lecteurs d'écran et pour la tabulation.
      c.setAttribute("aria-hidden", "true");
      [].forEach.call(c.querySelectorAll("button, a"), function (el) {
        el.setAttribute("tabindex", "-1");
      });
      c.dataset.col = d[0];
      c.dataset.row = d[1];
      field.appendChild(c);
      clones.push(c);
    });
  }

  function ajuster() {
    // Le plan doit couvrir au moins la fenêtre, sinon deux copies ne
    // suffisent plus à masquer les bords.
    var base = parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue("--world-w")) || 2400;
    var baseH = parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue("--world-h")) || 1700;
    W = Math.max(base, window.innerWidth + 1);
    H = Math.max(baseH, window.innerHeight + 1);
    world.style.width = W + "px";
    world.style.height = H + "px";
    clones.forEach(function (c) {
      c.style.width = W + "px";
      c.style.height = H + "px";
      c.style.left = (c.dataset.col === "1" ? W : 0) + "px";
      c.style.top = (c.dataset.row === "1" ? H : 0) + "px";
    });
  }

  creerClones();
  ajuster();

  /* -----------------------------------------------------------
     3. Mouvement — une seule boucle d'animation

     Tout ce qui bouge (glissement, inertie, aimant, rotation de la
     marque) partage la même boucle et une unique écriture dans le DOM
     par image. Deux raisons mesurées :

     - une souris récente émet jusqu'à mille `pointermove` par seconde ;
       écrire le DOM à chaque évènement, c'est travailler des dizaines de
       fois pour une seule image affichée ;
     - la position passait par des variables CSS (`--px`) lues dans la
       transformation. Changer une variable sur le plan invalide le style
       de tout ce qui en hérite, soit les quarante tuiles, à chaque image :
       268 ms de recalcul de styles par glissement d'une seconde et demie,
       contre 129 ms en écrivant la transformation directement.

     La boucle s'arrête d'elle-même dès que plus rien ne bouge.
     ----------------------------------------------------------- */

  var ouverte = null;              // la tuile actuellement ouverte en modale
  var cx = 0, cy = 0;              // position de la caméra, sans borne
  var vx = 0, vy = 0;              // vitesse, pour l'inertie au relâchement
  var startX = 0, startY = 0, originX = 0, originY = 0;
  var lastX = 0, lastY = 0;
  var dragging = false, moved = false;

  var spin = 0, spinVise = 0;      // rotation de la marque
  var viseX = 0, viseY = 0;        // cible de l'aimant
  var inertieActive = false, aimantActif = false;
  var tourne = false;              // une image est déjà programmée

  // Modulo qui reste positif : en JavaScript, (-5 % 3) vaut -2.
  function boucler(v, taille) { return ((v % taille) + taille) % taille - taille; }

  function appliquer() {
    field.style.transform =
      "translate3d(" + boucler(cx, W) + "px," + boucler(cy, H) + "px,0)";
    if (mark && !calme) {
      mark.style.transform =
        "translate(-50%,-50%) rotate(" + spin.toFixed(2) + "deg)";
    }
  }

  function reveiller() {
    if (tourne) return;
    tourne = true;
    requestAnimationFrame(boucle);
  }

  function poser(x, y) { cx = x; cy = y; reveiller(); }

  // 0,90 et non 0,94 : la distance parcourue après le relâchement vaut à peu
  // près la dernière vitesse divisée par (1 - FREIN). À 0,94 cela faisait
  // seize fois la vitesse, et le moindre geste vif emballait le plan.
  var FREIN = 0.90;
  var V_MAX = 36;   // px par image : au-delà, c'est un à-coup, pas une intention

  function brider(v) { return Math.max(-V_MAX, Math.min(V_MAX, v)); }

  function boucle() {
    var encore = dragging;

    if (inertieActive) {
      vx *= FREIN;
      vy *= FREIN;
      cx += vx;
      cy += vy;
      if (Math.abs(vx) > 0.6 || Math.abs(vy) > 0.6) {
        encore = true;
      } else {
        inertieActive = false;
        aimanter();                 // la course finie, la marque attrape
        encore = encore || aimantActif;
      }
    }

    if (aimantActif) {
      var ex = viseX - cx, ey = viseY - cy;
      if (Math.abs(ex) < 0.3 && Math.abs(ey) < 0.3) {
        cx = viseX; cy = viseY;
        aimantActif = false;
      } else {
        cx += ex * 0.16;
        cy += ey * 0.16;
        encore = true;
      }
    }

    if (mark && !calme && Math.abs(spinVise - spin) > 0.01) {
      spin += (spinVise - spin) * 0.08;
      encore = true;
    }

    appliquer();
    tourne = encore;
    if (encore) requestAnimationFrame(boucle);
  }

  appliquer();

  window.addEventListener("resize", function () {
    ajuster();
    reveiller();
  });

  /* -----------------------------------------------------------
     3 bis. L'aimant — la marque, fixe au centre, attire la carte
     qui s'en approche et la recentre sous elle.

     L'attraction n'agit qu'au relâchement, jamais pendant le geste :
     tirer la carte sous le doigt donnerait l'impression de lutter
     contre la page.
     ----------------------------------------------------------- */

  var RAYON = 280;        // px : au-delà, aucune carte n'est attrapée
  var aimant = null;      // la carte actuellement tenue par la marque

  function plusProche() {
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var gagnante = null, mini = Infinity;
    [].forEach.call(field.querySelectorAll(".tile"), function (t) {
      var r = t.getBoundingClientRect();
      // Inutile de mesurer les copies hors écran.
      if (r.right < 0 || r.bottom < 0 ||
          r.left > window.innerWidth || r.top > window.innerHeight) return;
      var dx = r.left + r.width / 2 - mx;
      var dy = r.top + r.height / 2 - my;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < mini) { mini = d; gagnante = t; }
    });
    return mini <= RAYON ? gagnante : null;
  }

  function liberer() {
    aimantActif = false;
    if (!aimant) return;
    aimant.classList.remove("is-magnet");
    var d = aimant.querySelector(".tile__drift");
    if (d) d.style.animationPlayState = "";
    aimant = null;
  }

  function aimanter() {
    if (ouverte || dragging) return;
    var cible = plusProche();
    if (!cible) { liberer(); return; }
    if (cible === aimant) return;
    liberer();

    // On fige d'abord sa dérive : sans ça, la carte continue de bouger
    // pendant qu'on la recentre, et on court après une cible mouvante.
    var drift = cible.querySelector(".tile__drift");
    if (drift) drift.style.animationPlayState = "paused";

    aimant = cible;
    cible.classList.add("is-magnet");

    var r = cible.getBoundingClientRect();
    viseX = cx + (window.innerWidth / 2 - (r.left + r.width / 2));
    viseY = cy + (window.innerHeight / 2 - (r.top + r.height / 2));

    if (calme) { cx = viseX; cy = viseY; appliquer(); return; }
    aimantActif = true;
    reveiller();
  }

  stage.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (ouverte) return;   // le voile masque le plan : il ne doit pas bouger dessous
    inertieActive = false;
    aimantActif = false;
    // On interrompt un recentrage en cours, mais on ne libère PAS la carte
    // ici : un clic commence aussi par un pointerdown, et la carte serait
    // relâchée juste avant d'ouvrir son projet. La libération attend qu'un
    // vrai glissement soit engagé (voir pointermove).
    dragging = true;
    moved = false;
    vx = vy = 0;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    originX = cx;
    originY = cy;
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
    // glissement : sans ce seuil, ouvrir une tuile devient impossible au doigt.
    if (!moved && Math.abs(dx) + Math.abs(dy) > 6) {
      moved = true;
      liberer();        // c'est bien un geste : on reprend la carte à la marque
      if (hint) hint.classList.add("is-gone");
      // Maintenant seulement : le pointeur peut sortir du plan sans que le
      // glissement s'interrompe.
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* sans effet */ }
    }
    if (!moved) return;

    // Vitesse lissée : une seule image peut donner un écart aberrant, qui se
    // retrouverait multiplié par l'inertie.
    vx = brider(vx * 0.6 + (e.clientX - lastX) * 0.4);
    vy = brider(vy * 0.6 + (e.clientY - lastY) * 0.4);
    lastX = e.clientX;
    lastY = e.clientY;
    // On ne touche pas au DOM ici : la boucle s'en charge une fois par image.
    cx = originX + dx;
    cy = originY + dy;
    reveiller();
  });

  function relacher(e) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("is-dragging");
    if (e && e.pointerId != null && stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
    if (!moved) return;
    // Sans inertie, on passe directement à l'aimant.
    if (calme) { aimanter(); return; }
    inertieActive = true;
    reveiller();
  }

  stage.addEventListener("pointerup", relacher);
  stage.addEventListener("pointercancel", relacher);

  // Ceinture et bretelles : certains navigateurs lancent un glisser-déposer
  // natif sur l'image avant même que le CSS n'ait son mot à dire.
  stage.addEventListener("dragstart", function (e) { e.preventDefault(); });

  /* Molette et trackpad. Au bureau, le premier réflexe est de faire défiler
     à deux doigts ; sans ça il faut cliquer-glisser, ce qui est pénible sur
     un portable. Le `preventDefault` évite aussi le geste « page précédente »
     que déclenche un défilement horizontal sur trackpad. */
  var finRoulette = 0;

  stage.addEventListener("wheel", function (e) {
    if (ouverte) return;            // la modale a son propre défilement
    if (e.ctrlKey) return;          // pincer pour zoomer reste au navigateur
    e.preventDefault();
    liberer();
    inertieActive = false;
    cx -= e.deltaX;
    cy -= e.deltaY;
    if (hint) hint.classList.add("is-gone");
    reveiller();
    // L'aimant attend l'arrêt : l'appeler à chaque cran se battrait avec
    // le geste en cours.
    clearTimeout(finRoulette);
    finRoulette = setTimeout(aimanter, 180);
  }, { passive: false });

  /* La marque suit la souris, bornée et lissée : collée au curseur le
     mouvement serait nerveux. */
  if (mark && !calme) {
    window.addEventListener("pointermove", function (e) {
      spinVise = ((e.clientX / window.innerWidth) * 2 - 1) * 18;
      reveiller();
    }, { passive: true });
  }

  /* -----------------------------------------------------------
     4. Modale — la tuile s'agrandit jusqu'au panneau (FLIP)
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
    // Le texte vit une seule fois dans #textes : deux tuiles peuvent montrer
    // le meme projet, et une legende par tuile se dupliquerait quarante fois
    // une fois les copies du plan creees.
    var cle = tile.getAttribute("data-oeuvre");
    var legende = cle ? document.getElementById("oeuvre-" + cle) : null;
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

  // Délégation : les copies du plan sont créées après coup, un écouteur par
  // bouton les manquerait.
  stage.addEventListener("click", function (e) {
    if (moved) { e.preventDefault(); return; }   // c'était un glissement
    var btn = e.target.closest(".tile__btn");
    if (!btn) return;
    var tile = btn.closest(".tile");
    if (tile) ouvrir(tile);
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
