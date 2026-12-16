# trfcjm — site

Un plan **sans fin** qu'on fait glisser pour découvrir les projets : il se
répète dans toutes les directions, on n'atteint jamais de bord. Les tuiles
dérivent doucement. On se déplace au glissement, à la molette ou au trackpad.
La marque, fixe au centre de l'écran, **attire comme un aimant** la carte qui
s'en approche et la recentre sous elle ; un clic ouvre alors le projet en
modale, par-dessus le plan resté visible et flouté.

En ligne sur **[trfcjm.com](https://trfcjm.com)** · Instagram :
[@trfcjm](https://www.instagram.com/trfcjm/)

```
index.html        la page, et les textes des projets (bloc #textes)
styles.css        les styles
app.js            glissement, dérive, modale
assets/mark.svg   la marque
assets/works/     les images des projets (01 à 04, en WebP)
CNAME             le domaine, écrit par GitHub Pages
```

Pas de build, pas de framework. Double-clique sur `index.html` pour voir la
page. Seule dépendance externe : la police Familjen Grotesk, servie par Google
Fonts.

## Mettre vos projets

**Les images** : écrase `assets/works/01.webp` … `04.webp` **en gardant les
mêmes noms**. Elles sont recadrées en carré, donc c'est le centre qui reste
visible ; 1200 px de côté suffisent.

**Les textes** : tout est dans le bloc `<div id="textes">`, à la fin de
`index.html` — **un seul bloc par projet**, quel que soit le nombre de tuiles
qui le montrent. Chaque tuile ne porte qu'un `data-oeuvre="01"` qui pointe
dessus, et la modale va y chercher son contenu au clic. Le bloc est `hidden` :
il ne s'affiche jamais sur le plan, mais il reste dans le HTML, donc éditable
et lisible par les moteurs de recherche, plutôt que caché dans le JavaScript.

Le `<h2>` sert aussi de nom accessible au bouton de la tuile (via
`aria-labelledby`), d'où son `id` : ne le supprime pas.

**Chaque projet est posé deux fois sur le plan**, à deux tailles et deux
endroits — huit tuiles pour quatre projets. Avec une tuile par projet, l'écran
était quasi vide entre deux glissements. Comme le plan se répète de toute façon,
revoir une image n'a rien d'anormal.

La taille du plan est calée sur ce nombre de tuiles : mesuré sur 400 positions
de caméra, on en voit **4,3 en moyenne** au bureau (3 au pire, 6 au mieux) et
3,2 sur mobile. Si tu ajoutes ou retires des projets, ajuste `--world-w` et
`--world-h` dans `styles.css` : l'aire du plan doit suivre le nombre de tuiles,
sinon la page paraît vide ou surchargée.

**Ajouter un projet** : un bloc `<div class="texte" id="oeuvre-05">` dans
`#textes`, puis une ou deux `<figure class="tile" data-oeuvre="05">` avec leur
`--x` / `--y` / `--w` et le nom du fichier image.

## Régler le plan

| Ce que tu veux | Où |
|---|---|
| Resserrer ou étaler les tuiles | `--world-w` / `--world-h` dans `styles.css` |
| Position d'une tuile | `--x` / `--y` de son `<figure>` (en % du plan) |
| Taille des tuiles | `--w` de chaque `<figure>` (en % du plan) |
| Taille des tuiles sur mobile | `--tile-scale` dans la requête média |
| Amplitude de la dérive | `alea(-16, 16)` dans `app.js` |
| Portée de l'aimant | `RAYON` dans `app.js` (280 px) |
| Inertie après le glissement | `FREIN` dans `app.js` |

## Ce qui mérite une explication

**Tout ce qui bouge partage une seule boucle d'animation**, et une unique
écriture dans le DOM par image : glissement, inertie, aimant et rotation de la
marque. Deux raisons mesurées, pas supposées.

D'abord, une souris récente émet jusqu'à mille `pointermove` par seconde :
écrire le DOM à chaque évènement, c'est travailler des dizaines de fois pour
une seule image affichée.

Ensuite, la position passait par des variables CSS (`--px`) lues dans la
transformation. Changer une variable sur le plan invalide le style de tout ce
qui en hérite — les quarante tuiles — à chaque image. Mesuré sur un glissement
d'une seconde et demie : **268 ms de recalcul de styles contre 121 ms** en
écrivant la transformation directement sur l'élément. Sous bridage CPU 6×, qui
imite une machine lente, l'écart va de **2068 ms à 744 ms**, et la seule image
à 33 ms disparaît.

**L'aimant n'agit qu'au relâchement.** Tirer la carte sous le doigt pendant le
geste donnerait l'impression de lutter contre la page. Quand l'inertie
s'essouffle, la carte la plus proche du centre — si elle est à moins de 280 px —
est recentrée sous la marque.

Sa dérive est **mise en pause avant** le recentrage : sans cela la carte
continue de bouger pendant qu'on la rattrape, et on court après une cible
mouvante. Elle repart dès qu'un nouveau geste commence.

La libération se déclenche au premier mouvement réel, pas au `pointerdown` : un
clic commence lui aussi par un `pointerdown`, et la carte serait relâchée juste
avant d'ouvrir son projet — elle dériverait alors pendant qu'on lit la modale.

**La carte tenue grandit de 6 %** pour signaler qu'un clic l'ouvrira. La mise à
l'échelle porte sur `.tile` et non sur `.tile__drift` : la transformation de ce
dernier appartient à l'animation de dérive, et même en pause une animation
l'emporte sur une déclaration ordinaire.

**Le plan se répète en damier.** `app.js` crée trois copies du plan autour de
l'originale et ramène le déplacement modulo sa taille : la copie d'origine
couvre toujours un bord de l'écran, sa voisine le reste. Deux colonnes et deux
rangées suffisent, à condition que le plan soit au moins aussi grand que la
fenêtre — ce que le script garantit au chargement et à chaque redimensionnement.
Les copies sont `aria-hidden` et hors tabulation : une seule version compte pour
les lecteurs d'écran.

**Le menu et la marque sont en fondu « différence ».** Ils passent devant des
images très contrastées : en encre fixe, « about » disparaissait sur une tuile
noire et la marque, désormais ancrée au centre, s'effaçait sur un fond sombre.
Le fondu leur fait afficher l'inverse de ce qu'ils recouvrent — sombre sur le
fond clair, clair sur une image noire. La marque est blanchie au préalable
(`filter: invert(1)`), le fondu n'inversant le fond que si la source est
blanche. Contraste mesuré : 18:1 pour le menu, 13:1 au pire pour la marque.

**La sélection de texte est désactivée sur le plan.** Sans cela, glisser
sélectionne le contenu et Chromium teinte toutes les images en bleu — ce qui se
voit dès le premier geste.

**Le seuil de 6 pixels.** Un clic tremble toujours un peu. Sans ce seuil entre
« clic » et « glissement », ouvrir une tuile devenait impossible sur mobile.

**La capture du pointeur arrive tard.** Capturer dès l'appui permettrait de
glisser en sortant de l'écran — mais cela redirige l'évènement `click` vers le
plan, et le bouton de la tuile ne le reçoit jamais. On ne capture donc qu'une
fois le glissement engagé, cas où le clic est de toute façon annulé.

**L'inertie freine à 0,90 par image.** La distance parcourue après le
relâchement vaut à peu près la dernière vitesse divisée par `1 - FREIN`. À 0,94
cela faisait seize fois la vitesse : le moindre geste vif projetait le plan
contre ses bords. La vitesse est aussi lissée et bridée, car une seule image
peut donner un écart aberrant.

**`[hidden] { display: none !important }`.** L'attribut `hidden` ne masque un
élément que si aucune règle ne lui redonne un `display`. La modale est en
`display: grid` : sans cette ligne elle restait invisible mais présente, et
interceptait tous les clics au centre de l'écran.

**Les points de la grille font 2 px.** Chrome rend ces dégradés sans
anticrénelage et les arrondit au pixel : en dessous de 2 px, la texture était
deux fois moins dense que sur la maquette.

**Rien ne tourne au repos.** La dérive est une animation CSS (le navigateur la
gère), et les boucles d'inertie et de rotation s'arrêtent dès qu'elles sont
arrivées. Les visiteurs qui ont activé « réduire les animations » n'ont ni
dérive, ni rotation, ni expansion.

## À remplir

| Où | Quoi |
|---|---|
| Menu principal | Les cinq liens pointent sur `#` — les pages n'existent pas |
| Lien `spotify` | L'adresse du profil du collectif |
| Textes des projets | Les titres, années et crédits sont les bons ; il manque la phrase de présentation de chacun |
| Liens d'écoute | Seul le projet 01 a le sien (YouTube) |

Le lien Instagram est déjà le bon.

## Mise en ligne

GitHub Pages sert la branche `main` à la racine. Chaque `git push` met le site à
jour en une minute environ.

DNS, chez IONOS : quatre `A` sur `@` vers les adresses de GitHub Pages, un
`CNAME` sur `www` vers `staxito.github.io`. Les enregistrements `MX`, `SPF`,
`autodiscover` et `_dmarc` servent à la messagerie du domaine et ne doivent pas
être supprimés.
