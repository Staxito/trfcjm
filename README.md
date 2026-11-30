# trfcjm — page d'entrée

Une page : le logo, sur le fond de sa propre encre. Un clic n'importe où mène au
compte Instagram du collectif.

En ligne sur **[trfcjm.com](https://trfcjm.com)** · Instagram :
[@trfcjm](https://www.instagram.com/trfcjm/)

```
index.html      la page (une quinzaine de lignes)
styles.css      les styles
assets/         le logo
CNAME           le domaine, écrit par GitHub Pages
```

Aucune dépendance, aucune étape de build, aucune police à télécharger.
Double-clique sur `index.html` pour la voir.

## Deux choix qui méritent une explication

**Le fond est `#1D1D1D`** — l'encre exacte relevée dans le PNG du logo, pas un
noir approché.

**Le logo n'a pas été retouché pour autant**, et c'est voulu. Dans le fichier
d'origine, le corps du mot est `#1D1D1D` et l'intérieur des lettres `#F5F5F6`.
Posé sur un fond de sa propre encre, le corps disparaît : il reste le wordmark
en blanc, et la fleur — qui n'est pas grise mais blanc cassé — cesse d'être un
filigrane pour devenir une vraie marque. Le logo fonctionne donc tel quel sur
fond sombre, sans fichier alternatif à maintenir.

## Modifier

- **La destination du lien** : attribut `href` de la balise `<a class="stage">`
  dans `index.html`.
- **La taille du logo** : `.logo { width: … }` dans `styles.css`
  (`min(560px, 82vw)` — la première valeur borne le bureau, la seconde le mobile).
- **Le fond** : la variable `--ink` en haut de `styles.css`. Pense à changer aussi
  la balise `<meta name="theme-color">` dans `index.html`, qui colore la barre du
  navigateur sur mobile.

Pour une redirection automatique vers Instagram plutôt qu'un clic, ajouter dans
le `<head>` : `<meta http-equiv="refresh" content="0; url=https://www.instagram.com/trfcjm/">`.
Le logo ne serait alors plus visible — d'où le choix du lien.

## Mise en ligne

GitHub Pages sert la branche `main` à la racine. Chaque `git push` met le site à
jour en une minute environ.

DNS, chez IONOS : quatre enregistrements `A` sur `@` vers les adresses de GitHub
Pages, et un `CNAME` sur `www` vers `staxito.github.io`. Les enregistrements
`MX`, `SPF`, `autodiscover` et `_dmarc` servent à la messagerie du domaine et ne
doivent pas être supprimés.
