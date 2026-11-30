# trfcjm — site

Un plan plus grand que l'écran, qu'on fait glisser pour découvrir les projets.
Les tuiles dérivent doucement ; au clic, la carte s'agrandit en modale par-dessus
le plan resté visible et flouté.

En ligne sur **[trfcjm.com](https://trfcjm.com)** · Instagram :
[@trfcjm](https://www.instagram.com/trfcjm/)

```
index.html        la page et les textes des projets
styles.css        les styles
app.js            glissement, dérive, modale
assets/mark.svg   la marque
assets/works/     les images des tuiles (01 à 08)
CNAME             le domaine, écrit par GitHub Pages
```

Pas de build, pas de framework. Double-clique sur `index.html` pour voir la
page. Seule dépendance externe : la police Familjen Grotesk, servie par Google
Fonts.

## Mettre vos projets

**Les images** : écrase `assets/works/01.jpg` … `08.jpg` **en gardant les mêmes
noms**. Elles sont recadrées en carré, donc c'est le centre qui reste visible.
1200 px de côté suffisent.

**Les textes** : dans `index.html`, chaque tuile contient un `<figcaption>` avec
un titre, une description et une ligne de métadonnées. Ce bloc ne s'affiche pas
sur le plan — c'est lui qui remplit la modale au clic. Les textes vivent donc
dans le HTML, où ils restent éditables et lisibles par les moteurs de recherche,
plutôt que cachés dans le JavaScript.

**Ajouter une tuile** : copie un bloc `<figure class="tile">`, change le
`--x` / `--y` / `--w` de son attribut `style` et le nom du fichier image.

## Régler le plan

| Ce que tu veux | Où |
|---|---|
| Resserrer ou étaler les tuiles | `--world-w` / `--world-h` dans `styles.css` |
| Taille des tuiles | `--w` de chaque `<figure>` (en % du plan) |
| Taille des tuiles sur mobile | `--tile-scale` dans la requête média |
| Amplitude de la dérive | `alea(-16, 16)` dans `app.js` |
| Inertie après le glissement | `FREIN` dans `app.js` |

## Ce qui mérite une explication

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
| `assets/works/` | Les huit vraies images |
| `<figcaption>` | Les vrais titres et descriptions |

Le lien Instagram est déjà le bon.

## Mise en ligne

GitHub Pages sert la branche `main` à la racine. Chaque `git push` met le site à
jour en une minute environ.

DNS, chez IONOS : quatre `A` sur `@` vers les adresses de GitHub Pages, un
`CNAME` sur `www` vers `staxito.github.io`. Les enregistrements `MX`, `SPF`,
`autodiscover` et `_dmarc` servent à la messagerie du domaine et ne doivent pas
être supprimés.
