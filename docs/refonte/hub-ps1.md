# Le hub en PS1 — jaquettes, cartouche, décor

Branche `refonte-ps1`, partie de `main` (`197c026`). Pas fusionnée : Tom valide d'abord.

## La demande

« Les images des jeux font beaucoup trop IA : régénère-les avec des images qui
font design de jeu PS1 et qui prennent plus de place sur la cartouche.
Améliore globalement le design du hub, sans que ça prenne trop de perfs. »

## Pourquoi les anciennes jaquettes faisaient « IA »

Elles sortaient toutes du même gabarit SVG : ciel en dégradé lisse, soleil
radial flou, grille synthwave à l'horizon, et un pictogramme centré et
symétrique. Pas de matière, pas de lumière qui vienne de quelque part, pas de
point de vue, le titre en police système sur un bandeau dégradé.

## Ce qui a changé

| Commit | Quoi |
|---|---|
| `9d58331` | Neuf jaquettes en vraies scènes 3D low-poly PS1 (WebP sans perte, 10 à 17 Ko) ; l'étiquette passe de ~43 % à ~66 % de la face ; plastique en aplats et biseaux, sans reflet animé ni lueur |
| `fce3392` | Le décor de quinze calques animés devient une image PS1 fixe de 4 Ko ; plus de tremblement permanent de la scène ; lueurs remplacées par des ombres franches ; bouton de lancement en bouton de menu de console |
| `85690aa` | Plus de flou d'arrière-plan sur l'accueil ni sous la recherche |
| `16a7da4` | L'atelier qui fabrique les jaquettes, dans `scripts/jaquettes-ps1/` |

**Piste B, plein cadre, choisie par Tom le 12 novembre.** Les jaquettes n'ont
plus de bandeau de boîtier : le logo est en bas, penché, et le numéro de
disque sur une languette noire en haut à gauche, hors du coin coupé de
l'étiquette. Comme le logo vit en bas à gauche, le rack s'écarte un peu plus
à partir de la deuxième voisine : la tranche de la première en masquait les
23 premiers pixels (le L de LUTOM). Mesuré par points en 1920×1080 et
1440×810, sur trois positions du rack, la zone du logo est maintenant visible
à 100 % sur les cinq cartouches de devant.

Rafalotom, Rythmotom et Tartotom, retirés du rack par `rack.json`, n'ont pas
de jaquette : leurs fiches restent dans `@tombp/arcade`, et s'ils revenaient
leur cartouche montrerait leur nom en clair.

## Mesures

Chromium headless (rendu logiciel), préversion de production servie en
local, médiane de trois passes alternées `main` / branche. Images par seconde
mesurées sur 4 s au repos et pendant six crans de rotation du rack, avec le
processeur bridé à ×4 (`Emulation.setCPUThrottlingRate`).

| | `main` | `refonte-ps1` |
|---|---|---|
| JS (gzip) | 248,0 Ko (78,2) | 233,1 Ko (74,1) |
| CSS (gzip) | 62,6 Ko (13,7) | 54,7 Ko (11,8) |
| Images (jaquettes + décor) | 0 | 131 Ko |
| Total transféré | 699 Ko | 824 Ko |
| Premier rendu, 1280×800 | 576 ms | 336 ms |
| LCP, 1280×800 | 1 512 ms | 668 ms |
| LCP, 390×844 | 684 ms | 326 ms |
| Repos, CPU ×4, 1280×800 | 6,5 img/s (pire image 317 ms) | 48,9 img/s (67 ms) |
| Repos, CPU ×4, 390×844 | 14,1 img/s | 60,2 img/s |
| Rotation, CPU ×4, 1280×800 | 4,6 img/s | 29,1 img/s |
| Rotation, CPU ×4, 390×844 | 11,6 img/s | 50,2 img/s |

Le seul recul est le poids des images (+125 Ko). Elles sont gardées en cache
un jour, revalidées en arrière-plan un mois (`vercel.json`), comme la musique.

Vérifié visuellement en 1920×1080 et 1440×810 (la référence est le PC), ainsi
qu'en 390×844 où le hub reste fonctionnel.

`npm run check`, `check:recouvrement` (douze tailles) et `check:contraste`
(douze fiches) restent verts.
