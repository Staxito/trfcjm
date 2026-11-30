# trfcjm — site

Homepage du collectif : un plan libre sur grille de points, des vignettes
posées comme sur la maquette, et la marque qui pivote avec la souris.

En ligne sur **[trfcjm.com](https://trfcjm.com)** · Instagram :
[@trfcjm](https://www.instagram.com/trfcjm/)

```
index.html        la page
styles.css        les styles
app.js            la rotation de la marque
assets/mark.svg   la marque
assets/works/     les vignettes (01 à 05)
CNAME             le domaine, écrit par GitHub Pages
```

Pas de build, pas de framework. Double-clique sur `index.html` pour voir la
page. Seule dépendance externe : la police Poppins, servie par Google Fonts.

## Mettre vos images

Écrase les fichiers `assets/works/01.jpg` … `05.jpg` **en gardant les mêmes
noms**. Rien d'autre à modifier.

Les images sont recadrées en carré (`object-fit: cover`), donc le centre de
l'image est ce qui restera visible. Un JPEG de 1200 px de côté suffit
largement.

Pour ajouter une sixième vignette : copie un bloc `<figure class="tile">` dans
`index.html`, donne-lui `tile--6`, et ajoute sa position dans `styles.css` à
côté des autres (`left` / `top` en pourcentages).

## À remplir

| Où | Quoi |
|---|---|
| `index.html`, menu principal | Les cinq liens pointent sur `#` — les pages n'existent pas encore |
| `index.html`, lien `spotify` | L'adresse du profil Spotify du collectif |
| `assets/works/` | Les cinq vraies images |

Le lien Instagram est déjà le bon.

## Comment c'est construit

**Le plan est en pourcentages du viewport**, pas en grille. C'est ce qui permet
aux vignettes de garder leur disposition dispersée quelle que soit la taille de
l'écran. Sous 820 px cette composition ne tient plus — les vignettes se
chevaucheraient — donc la page repasse en colonne, avec des décalages alternés
qui gardent un peu du désordre d'origine.

**La rotation de la marque** (`app.js`) suit la position horizontale de la
souris, bornée à ±18°. Le mouvement est lissé : à chaque image, la marque
rattrape 8 % de l'écart qui la sépare de sa cible, au lieu d'être collée au
curseur — sinon le mouvement est nerveux. La boucle d'animation s'arrête quand
la marque est arrivée, elle ne tourne donc pas en continu. Les visiteurs qui ont
activé « réduire les animations » n'ont aucune rotation.

**Les valeurs viennent de la maquette**, relevées dans le fichier : fond
`#F3F3F3`, points `#EDEDED` tous les 16 px, encre `#18181B`. Les points font 2 px
et non 1 : Chrome rend ces dégradés sans anticrénelage et arrondit au pixel, si
bien qu'en dessous de 2 px la texture était deux fois moins dense que l'original.

**La police est Poppins**, géométrique à `a` unijambiste, la plus proche de la
maquette parmi les polices libres. Pour en changer, c'est la règle
`font-family` de `body` dans `styles.css`, et le `<link>` dans `index.html`.

## Mise en ligne

GitHub Pages sert la branche `main` à la racine. Chaque `git push` met le site à
jour en une minute environ.

DNS, chez IONOS : quatre `A` sur `@` vers les adresses de GitHub Pages, un
`CNAME` sur `www` vers `staxito.github.io`. Les enregistrements `MX`, `SPF`,
`autodiscover` et `_dmarc` servent à la messagerie du domaine et ne doivent pas
être supprimés.
