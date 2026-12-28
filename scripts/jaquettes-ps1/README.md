# L'atelier des jaquettes PS1

Les jaquettes des cartouches et le décor du hub ne sont ni dessinées à la main
ni générées : ce sont de petites scènes 3D low-poly, modelées en code avec
three.js, rendues avec les défauts d'une PlayStation, puis figées en WebP.

| Fichier | Rôle |
|---|---|
| `ps1.js` | La boîte à outils : matériau PS1, textures minuscules, logos au pixel, tramage |
| `scenes.js` | Une fonction par jeu, plus `decor` (le fond du hub) |
| `index.html` | La page qui rend une scène : `?scene=belotom&style=A` |
| `rendre.mjs` | Rend tout (ou une liste) dans `public/` |

```sh
node scripts/jaquettes-ps1/rendre.mjs                  # toutes les jaquettes et le décor
node scripts/jaquettes-ps1/rendre.mjs lutom,yamstom    # seulement celles-là
node scripts/jaquettes-ps1/rendre.mjs belotom A        # piste A → public/covers/tbp-001-A.webp
```

Il faut Playwright (déjà dans les dépendances de dev), `python3` avec Pillow
pour l'encodage WebP sans perte, et les polices URW (`fonts-urw-base35` sur
Debian/Ubuntu) pour les logos.

Une police absente arrête la scène qui s'en sert avec un message clair, plutôt
que de sortir un logo en police de secours. **Teamtom** et **Traitom** n'utilisent que des
polices livrées par npm : ils se rendent partout. Sous Windows, si le Chromium de
Playwright n'est pas installé, `CANAL=chrome` fait prendre le Chrome du PC.

## Ce qui fait PS1

- **Sommets aimantés** sur la grille de l'écran (240×256) : le tremblement.
- **Textures affines** : on interpole `uv × w` et `w` puis on divise dans le
  fragment, donc aucune correction de perspective — les textures gondolent.
- **Textures de 16 à 64 px**, filtrage au plus-proche, pas de mipmaps.
- **Éclairage par sommet** (Gouraud) : une directionnelle, une ponctuelle, une
  ambiante. Les grands plans sont subdivisés pour que la lumière s'y voie.
- **Brouillard de distance**, calculé par sommet.
- **Couleur 15 bits** (32 niveaux par canal) avec **tramage ordonné** Bayer 4×4.
- **Logos au pixel** : le texte est seuillé (aucun anticrénelage), extrudé en
  escalier, cerné, rempli de bandes franches. Ils sont posés après le tramage,
  comme une impression sur la boîte.

## Les deux pistes

- **B, plein cadre** (en service, choisie par Tom le 12 novembre) : pas de
  bandeau, logo en bas, penché ; le numéro de disque sur une languette noire en
  haut à gauche, hors du coin coupé de l'étiquette.
- **A, boîtier** : bandeau noir à gauche avec la marque à la verticale et le
  numéro de disque, logo en haut.

La piste en service est `EN_SERVICE` dans `rendre.mjs` : c'est elle qui
s'écrit sans suffixe dans `public/covers/`. Le code du hub ne change pas.

## Ajouter un jeu

1. Écrire sa scène dans `scenes.js` (copier la plus proche), l'ajouter à `SCENES`.
2. Ajouter son identifiant dans `JEUX` de `rendre.mjs` et dans `JAQUETTES` de
   `src/components/CoverArt.tsx`.
3. `node scripts/jaquettes-ps1/rendre.mjs <nom>`, regarder le résultat, viser
   moins de 25 Ko.

Le rendu est déterministe à un détail près : deux pièces de puzzle coplanaires
peuvent échanger quelques pixels d'un rendu à l'autre.

## Rendre chez GitHub

`.github/workflows/jaquette.yml` rend les jeux en parallèle, une machine et une
archive `jaquette-<jeu>` chacun : à chaque envoi de l'atelier sur la branche
`trio`, ou à la main avec une liste (`["questom","centom"]`). On récupère les
images avec `gh run download`, on les regarde, puis on range les bonnes dans
`public/covers/`.

Une couleur donnée à `mat({ color })` ou `setLight` ressort plus sombre qu'écrite
(three.js la convertit) ; `vif('#…')`, dans `scenes.js`, la garde telle quelle.
