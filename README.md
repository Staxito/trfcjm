# trfcjm — site

Site vitrine d'une page pour **trfcjm**, collectif créatif.

Trois fichiers, aucune dépendance, aucune étape de build : du HTML et du CSS.
La page s'affiche instantanément, fonctionne hors ligne et se modifie sans
outil particulier.

```
index.html      la page
styles.css      les styles
assets/         le logo
```

## Voir le site

Double-clique sur `index.html` : il s'ouvre dans ton navigateur.

Pour un rendu identique à la mise en ligne (chemins absolus, partage réseau) :

```bash
cd trfcjm
python3 -m http.server 8000
```

Puis ouvre http://localhost:8000.

## À remplir avant de publier

Le squelette est là, les textes sont des consignes à remplacer. Cherche
`À REMPLACER` dans `index.html` — il y a quatre endroits :

| Où | Quoi |
|---|---|
| Accroche (hero) | La phrase qui dit ce que vous faites et pour qui |
| `01 — Le collectif` | Deux ou trois phrases de présentation |
| `02 — Ce qu'on fait` | Vos vrais domaines (ajoute ou retire des blocs `<li class="card">`) |
| Contact | **L'adresse email**, aux deux endroits : dans `href="mailto:…"` et dans le texte du lien |

L'adresse `bonjour@trfcjm.com` est un exemple : elle n'existe probablement pas,
un visiteur qui écrirait dessus n'aurait jamais de réponse.

Le lien Instagram, lui, est déjà le bon :
[@trfcjm](https://www.instagram.com/trfcjm/).

## Mettre en ligne (gratuit, avec GitHub Pages)

Une fois le dépôt sur GitHub :

1. Dépôt → **Settings** → **Pages**
2. *Source* : **Deploy from a branch**
3. *Branch* : `main`, dossier `/ (root)` → **Save**

Le site est en ligne sur `https://<ton-compte>.github.io/trfcjm/` après une
minute ou deux. Chaque `git push` le met à jour.

Pour un nom de domaine à toi (`trfcjm.com`), même page *Pages*, champ
**Custom domain**.

## Choix techniques

- **Pas de police à télécharger.** Les titres utilisent la police système, ce
  qui évite un chargement réseau et un texte qui saute à l'affichage. Le
  caractère du site vient du logo, du noir et blanc et de l'échelle.
- **Pas de framework.** À cette taille, un framework ajouterait un build, des
  dépendances à mettre à jour et aucun bénéfice.
- `#1D1D1D` est l'encre exacte relevée dans le fichier du logo, pas un noir
  approché.
