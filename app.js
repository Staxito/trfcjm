/* La marque pivote avec la souris.

   Deux partis pris :
   - la rotation est lissée (on avance d'une fraction de l'écart à chaque
     image) plutôt que collée au curseur, sinon le mouvement est nerveux ;
   - elle est bornée à ±AMPLITUDE, parce que « légèrement » veut dire un
     basculement perceptible, pas un moulin.

   La boucle ne tourne que tant que la marque n'est pas arrivée à
   destination : au repos, elle ne consomme rien. */

(function () {
  "use strict";

  var mark = document.querySelector(".mark");
  if (!mark) return;

  // Un visiteur qui a demandé moins d'animations n'en reçoit aucune.
  var calme = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (calme.matches) return;

  var AMPLITUDE = 18;   // degrés de part et d'autre
  var SOUPLESSE = 0.08; // fraction de l'écart rattrapée à chaque image

  var vise = 0;
  var actuel = 0;
  var anime = false;

  function boucle() {
    var ecart = vise - actuel;

    if (Math.abs(ecart) < 0.01) {
      actuel = vise;
      anime = false;
    }

    actuel += ecart * SOUPLESSE;
    mark.style.setProperty("--spin", actuel.toFixed(2) + "deg");

    if (anime) requestAnimationFrame(boucle);
  }

  function viser(deg) {
    vise = deg;
    if (!anime) {
      anime = true;
      requestAnimationFrame(boucle);
    }
  }

  window.addEventListener("pointermove", function (e) {
    // Position horizontale du curseur ramenée dans [-1, 1].
    var ratio = (e.clientX / window.innerWidth) * 2 - 1;
    viser(ratio * AMPLITUDE);
  }, { passive: true });

  // Sur mobile il n'y a pas de curseur : la marque reste droite.
  window.addEventListener("pointerleave", function () { viser(0); });
})();
