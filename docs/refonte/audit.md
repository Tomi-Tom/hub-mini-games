# Audit — Le hub (arcade.tombp.fr)

Audité le 8 septembre 2026, sur le dépôt `hub/` (Vite 6 · React 19 · TypeScript ·
CSS pur), serveur de dev en `--port 5201`, plus une requête unique sur la
production pour vérifier qu'elle est vivante et à jour.

---

## Verdict en 5 lignes

Le hub est **la plus belle chose de la collection et la moins solide** : la
direction artistique « cartouches PS1 × frutiger aero » est tenue sans une seule
image, avec un boot, un carrousel en 3D et une animation d'insertion qui sont du
vrai travail d'auteur. Le pire défaut n'est pas un bug, c'est **une erreur de
structure : la fiche est une vitre posée sur un décor animé**, donc elle recouvre
le rack à 7 des 12 tailles d'écran testées (jusqu'à 120 px), et le texte du pitch
tombe à **1,57:1** de contraste là où le reflet de la cartouche lui passe dessous.
La meilleure qualité est l'artisanat : zéro image, zéro `any`, zéro `console.log`,
31 tests verts, un bundle de 76 Ko gzip et une prod strictement identique au build
local. Priorité : **refonte UI/UX de la mise en page** (le rack et la fiche ; le
reste se corrige au ciseau). **Note globale : 6,5/10** — 9/10 de caractère,
5/10 de clarté.

---

## Chiffres

| Mesure | Valeur | Comment constaté |
|---|---|---|
| LOC `src/` | 6 681 lignes | `wc -l src/**` |
| dont `styles.css` | **3 020** (45 % du dépôt) | idem — le plus gros fichier, très au-dessus du seuil de 600 |
| dont `CoverArt.tsx` | **723** | idem — au-dessus du seuil, dont ~43 lignes de motifs morts |
| `App.tsx` | 422 | idem |
| Typecheck | ✅ 0 erreur, 0,72 s | `tsc --noEmit` |
| Tests | ✅ **31 passés / 31**, 169 ms, 3 fichiers | `vitest run` |
| Couverture réelle | `rack.ts`, `search.ts`, `piste.ts` uniquement | aucun test sur `ringOffset`, sur les composants, ni sur l'intégrité de `games.ts` |
| Erreurs console | **0** (desktop, mobile, 900×620) | `page.on('console')` + `pageerror`, voir `console.txt` |
| Build | ✅ 1,73 s | `npm run build` |
| Poids `dist/` | 2,0 Mo (dont 1,25 Mo de musique en deux encodages) | `du -sh dist` |
| JS livré | 242,6 Ko → **76,5 Ko gzip** | sortie Vite |
| CSS livré | 53,9 Ko → **12,0 Ko gzip** | sortie Vite |
| Polices dans `dist/` | **400 Ko** en 30 fichiers (woff + woff2, 3 sous-ensembles) | `du -ch dist/assets/*.woff*` |
| Poids réel au premier rendu | ≈ **200 Ko** (JS + CSS + woff2 latin) | somme des fichiers effectivement servis |
| Musique | 531 Ko (Opus) ou 719 Ko (AAC), au repos, **1 seul des deux** | `README` + `piste.ts`, vérifié en réseau |
| `load` desktop | 66 ms (dev, local) | `performance.getEntriesByType('navigation')` |
| **Clic START → rack utilisable** | **2 182 ms** | mesuré, `tabcheck.mjs` |
| Cartouches visibles d'un coup d'œil | **5 sur 11** | `opacity !== 0`, `.case` |
| Cibles tactiles sous 44 px (390×844) | **1 sur 14** : `.tomaimai` (72×13) | balayage du DOM en émulation iPhone |
| Colonne `.nav` à 320 px | 46 × **228 px**, posée sur les cartouches voisines | idem |
| Tabulations pour atteindre « LANCER » | **16**, dont 11 pastilles de 13×13 px | `tabcheck.mjs` |
| `aria-live` / `role="status"` | **0** dans tout le document | idem |
| Prod à jour | ✅ `index-BwzXAtCD.js` en ligne = build local, 200 en 0,34 s | `curl https://arcade.tombp.fr/` |
| Jeux avec lien retour | **11 / 11** | grep `arcade.tombp.fr` dans chaque dossier |

### Contrastes mesurés au pixel (capture `03-hub-idx00-1280.png`)

| Élément | Taille | Contraste | Seuil WCAG AA |
|---|---|---|---|
| « FICHE TECHNIQUE » | 10,9 px | **2,10:1** | 4,5:1 ❌ |
| Sous-titre du panneau | 18,9 px | **3,75:1** | 4,5:1 ❌ |
| Pitch, hors reflet | 19,2 px | **4,07:1** | 4,5:1 ❌ (de justesse) |
| **Pitch, sous le reflet de la cartouche** | 19,2 px | **1,57:1** | 4,5:1 ❌❌ |
| « naviguer » (raccourcis) | 10,6 px | 4,92:1 | ✅ |
| « GENRE » | 10,9 px | 7,13:1 | ✅ |
| « LANCER LE DISQUE » | 20 px | 6,29:1 | ✅ |

Le 1,57:1 est mesuré deux fois, sur deux cartouches de palettes opposées
(Bataillotom marine, Rafalotom violet) : **4,02:1 hors reflet, 1,57:1 sous le
reflet, dans la même phrase**. Ce n'est pas un réglage de couleur, c'est le fond
qui bouge sous le texte.

---

## A. Technique

### Ce qui est solide

L'architecture est nette et le code est propre au sens strict : `strict: true`,
`noUnusedLocals`, `noUnusedParameters`, **aucun `any`**, **aucun `TODO`**,
**aucun `console.log`**, aucun `@ts-ignore`. Les deux seuls `as unknown` sont les
cast légitimes de `webkitAudioContext`. Les quatre dépendances sont toutes
utilisées. Le typecheck fait partie du `build`, donc une régression de type ne
peut pas partir en prod.

La séparation logique pure / effet est faite là où elle compte :
`appliquerConfig` (pure) est testée, `chargerConfig` n'est qu'un `fetch` autour.
`searchGames` et `scoreGame` sont pures et testées. `piste.ts` isole la boucle
audio, testée sur la période exacte, le choix de format, la courbe de volume.
Les commentaires ne décrivent pas le code, ils **expliquent la décision** — c'est
rare et c'est précieux (« un jeu absent du fichier reste affiché », « tout
masquer est presque toujours une faute de frappe »).

Les détails d'exécution sont sérieux : mesure de `--plug-dist` à l'exécution pour
que l'insertion tombe juste à toute taille ; téléchargement de la musique à
l'inactivité et jamais si le son était coupé ; `capture: true` et rien
d'asynchrone entre le geste et `deverrouiller()` pour iOS ; `inert` sur la barre
de volume masquée ; `useMemo` sur les bulles pour figer leurs positions.

### Ce qui ne l'est pas

**`styles.css` fait 3 020 lignes**, soit 45 % du dépôt dans un seul fichier sans
sommaire ni découpage. Toute la direction artistique y est, y compris les
19 requêtes média dont l'ordre est significatif (le commentaire du
`pointer: coarse and max-height: 460px` le dit lui-même : « la règle vient après
celle du `max-height: 700px` parce qu'elle la corrige »). Un fichier dont la
correction dépend de l'ordre d'écriture sur 3 000 lignes est une bombe à
retardement.

**`CoverArt.tsx` fait 723 lignes** et contient **quatre motifs morts** —
`grid`, `orb`, `bolt`, `none` — qu'aucun jeu n'utilise (les 11 jeux utilisent
`belote`, `gear`, `dice`, `code`, `bataille`, `yams`, `motus`, `puzzle`,
`runner`, `onde`, `gateau`). Le type union de `games.ts` les déclare encore.

**Le cœur du carrousel n'est pas testé.** `ringOffset` — la fonction qui décide
quelle cartouche est à quelle distance sur l'anneau, donc toute la géométrie du
rack — vit dans `App.tsx` et n'est appelée qu'une fois, dans le rendu. Aucun test.
C'est l'angle mort classique « état → affichage » : on teste `appliquerConfig`
(qui range la liste) et pas `ringOffset` (qui la dessine).

**Rien ne garde l'intégrité de `games.ts`.** Aucun test n'affirme que chaque jeu
a une `palette` complète, un `art` que `CoverArt` sait dessiner, un `url`
cohérent avec son `status`, ni que `GAMES.md` et `games.ts` disent la même chose
— alors que `GAMES.md` prévient en toutes lettres : « quand un jeu bouge, il faut
mettre à jour les deux ».

**Les polices sont chargées en entier.** `main.tsx` importe
`@fontsource/barlow-condensed/400.css` (et 600, et 700) sans restreindre le
sous-ensemble : Vite émet donc **9 fichiers Barlow** (latin, latin-ext,
vietnamese × 3 graisses), dont le vietnamien qu'aucun caractère du hub n'emploie.
Press Start 2P, lui, est bien restreint à `latin` + `latin-ext` — la bonne
pratique existe dans le fichier, elle n'a simplement pas été appliquée aux trois
autres familles. Et les `.woff` de repli doublent le `dist/` pour des navigateurs
qui n'existent plus.

**`rack.json` est téléchargé en `cache: 'no-cache'` à chaque visite** (1 490
octets, dont 1 100 de prose française dans `_lisez_moi`, servie à tous les
visiteurs). Le commentaire est excellent pour le mainteneur ; il n'a rien à faire
sur le réseau du visiteur.

### Accessibilité

- **`role="listbox"` sur `.rack` avec des `<button>` pour enfants.** Un listbox
  doit contenir des `role="option"` porteurs d'`aria-selected` ; il y en a **0**
  (mesuré). Les lecteurs d'écran annoncent une liste vide ou se contredisent.
  `aria-current` sur un bouton n'a pas ce sens.
- **Aucune région live.** Changer de cartouche aux flèches met à jour tout le
  panneau **en silence** : 0 élément `aria-live` / `role="status"` dans le
  document. Un utilisateur non voyant peut tourner le rack sans jamais savoir où
  il est arrivé.
- **L'ordre de tabulation ne suit pas l'importance.** Mesuré :
  `volume` → `curseur` → `CHERCHER` → `◀` → cartouche → `▶` → **11 pastilles de
  13×13 px** → `LANCER LE DISQUE`. Seize arrêts pour atteindre l'action
  principale, dont onze sur des cibles trois fois trop petites. (`Entrée` lance
  directement, ce qui sauve l'usage — mais rien ne l'annonce à un lecteur
  d'écran.)
- **Le focus est perdu au changement d'écran.** Au clic sur START, l'élément
  focalisé est démonté et rien ne reprend le focus : le Tab suivant repart au
  milieu du document (constaté — on atterrit sur `CHERCHER`, pas au début).
- Point positif : `.case` et `.nav` ont de vrais styles `:focus-visible`
  personnalisés. `.launch`, `.pip`, `.repo`, `.search-open` n'en ont pas et
  héritent de l'anneau par défaut du navigateur, peu visible sur ce verre sombre.

### Performances

Rien d'alarmant. Un `setInterval` de 15 s pour l'horloge, correctement nettoyé.
Les écouteurs `wheel`/`pointer` sont posés et retirés proprement, avec un verrou
de 320 ms sur la molette. Les bulles sont mémoïsées. `document.documentElement.style`
n'est touché qu'au lancement.

Deux réserves. Le décor empile **onze couches en position absolue** animées en
continu (ciel, soleil, six rayons, nuages, collines, sol, 22 bulles, dither,
pixels, scanlines, roll, vignette, grain, tube) : sur une machine modeste, cela
tourne en permanence derrière une page qui, la plupart du temps, ne bouge pas.
Et les **11 cartouches sont toutes montées et transformées en 3D** même quand 6
sont à `opacity: 0` — à 11 jeux c'est indolore, à 30 ce ne le sera plus.

---

## B. Exécution — le hub fait-il son travail ?

### Ce qu'il promet

Un portail doit répondre à trois questions : *qu'est-ce qu'il y a ?*, *à quoi ça
ressemble ?*, *comment j'y vais ?* Le hub répond très bien à la deuxième, mal à
la première, très bien à la troisième.

### Le carrousel : fluide, oui ; compréhensible, à moitié

Le mouvement est excellent. Barillet en perspective, la cartouche du centre se
redresse de trois quarts, les voisines partent en biais, l'échelle décroît, le
sol renvoie un reflet. Flèches, molette, glissé, clic direct, pastilles : cinq
manières d'en changer, toutes réactives, avec un verrou anti-toupie sur la
molette.

Mais **on ne voit que 5 cartouches sur 11** (mesuré : `opacity !== 0`). Six jeux
sur onze — la majorité du catalogue — n'existent tout simplement pas à l'écran.
Le compteur `01 / 11` et les pastilles le disent, mais dire n'est pas montrer :
un rack qui cache 55 % de sa marchandise n'est pas un rack, c'est une vitrine à
un article. Et sur mobile les pastilles disparaissent (`pointer: coarse`, choix
assumé et documenté), donc **il ne reste que le compteur** : on ne sait plus
combien il y en a devant, ni derrière, ni où on en est.

**La barre de pagination traverse la cartouche active à 11 des 12 tailles
testées.** Elle est posée exactement sur le bandeau « ◆ TOMBP · TBP-001 » du bas
de la coque — le seul endroit où la cartouche porte son numéro. Visible sur
`rack-04.png`, `rack-08.png`, `03-hub-idx00-1280.png`, `21-hub-390.png`.

### La fiche : le pitch disparaît là où il servirait le plus

`styles.css:2667` — `.panel-blurb { display: none }` sous **1080 px de large**.
Vérifié à 1100×700, 1024×768, 960×640, 900×620, 820×1180 : **pitch CACHÉ**.

Autrement dit : sur tout téléphone, toute tablette, et toute fenêtre de portable
non maximisée, la fiche d'un jeu se réduit à un titre, un sous-titre, un genre,
un nombre de joueurs, une année, et **quatre barres inventées**. La seule phrase
qui dit ce que le jeu *est* et donne envie d'y jouer est celle qu'on supprime en
premier. C'est l'inverse de la hiérarchie.

Et sur grand écran, où le pitch s'affiche, la case qui le contient est
dimensionnée sur le plus long des onze pitchs (celui de Tartopom, six lignes) :
avec Belotom, **230 px de vide** séparent la phrase de la ligne
GENRE / JOUEURS / ANNÉE. Constaté sur `03-hub-idx00-1280.png`.

### La « fiche technique » occupe la meilleure place pour ne rien dire

VITESSE 062 · TACTIQUE 094 · CHAOS 071 · **AMITIÉ 018**. C'est drôle une fois,
c'est un décor la deuxième, et cela occupe **toute la colonne droite** — la
moitié de la surface d'information — sur les onze cartouches. Les faits qui
aideraient vraiment à choisir n'y sont nulle part : combien de temps dure une
partie ? faut-il des amis connectés en même temps ? y a-t-il des robots ?
faut-il un compte ? est-ce jouable au doigt ? Sur mobile, ces quatre barres
survivent alors que le pitch, lui, est supprimé.

### Le rite d'entrée est une taxe sur les visites suivantes

Mesuré : **2 182 ms entre le clic sur START et un rack utilisable**, plus le clic
lui-même, à **chaque** chargement de page. Et au rechargement, on retombe sur
l'écran d'attente **et sur la cartouche n° 1** (constaté : sélection MASTOMMIND
avant, `phase-attract` + Belotom après).

Or les onze jeux ramènent au hub par un lien « Arcade ». Le parcours réel de
quelqu'un qui essaie la collection est donc : hub → jeu → **hub (attract + boot +
retour à Belotom)** → jeu → **hub (attract + boot + retour à Belotom)**… La
cérémonie qui rend la première visite mémorable devient un péage à chaque
aller-retour, et le rack oublie systématiquement où on en était. **Aucun état
n'est dans l'URL** : on ne peut ni partager un lien vers une cartouche, ni
revenir dessus. C'est, à mon sens, le défaut d'usage le plus coûteux du hub —
plus que n'importe quel problème de contraste.

### La recherche

Bien pensée (pondération par champ, insensible aux accents, tous les mots exigés,
`Entrée` va à la cartouche et ne lance pas — bonne décision), correctement testée
en 11 cas. Un défaut : la correspondance est en **sous-chaîne, pas en mot**.
Constaté : taper `des` remonte **6 jeux sur 11**, dont Wolfenstom (« des
automates »), Rythmotom et Tartopom (« des choses différentes »). Le classement
sauve la mise — les vrais jeux de dés sortent en tête — mais la liste ment sur ce
qu'elle contient.

### Chaque cartouche annonce-t-elle son jeu ?

Les dessins de `CoverArt` sont **le point fort du hub**. Bataillotom (deux mains
qui s'abattent sur une carte, une gantée de blanc, une de rouge) est excellent :
on comprend le jeu sans lire le titre. Wolfenstom (engrenage en visée), Rafalotom
(silhouette qui court sur un ciel de nuit), Tartopom (le gâteau sous cloche),
Rythmotom (l'onde), Belotom (l'éventail de cartes sur le tapis en fuite) sont
tous lisibles à vignette. Mastommind, Yamstom, Motustom et Puzzlotom sont
corrects sans être mémorables.

**Mais la palette de la cartouche ne dit pas toujours la vérité sur le jeu.**
J'ai comparé les palettes de `games.ts` aux variables CSS réelles de chaque jeu :

| Jeu | Cartouche | Jeu réel | Verdict |
|---|---|---|---|
| Belotom | vert tapis + or + coque bordeaux | `--color-felt-600 #14483d`, `--gold #c9a227` | ✅ juste |
| Wolfenstom | `#9b5e2a` / `#e8b84b` / `#c8922a` | `--copper #9b5e2a`, `--gold #e8b84b`, `--brass #c8922a` | ✅ **identique** |
| Lutom | parchemin + laiton + bois | `--parchment`, `--brass #c8912f`, `--wood-500 #7b4d2c` | ✅ juste |
| Yamstom | papier + feutre vert | `--paper`, `--color-feutre #2f6b4f` | ✅ juste |
| Motustom | bleu plateau + rouge + jaune | `--plateau #0b1a4a`, `--place #d92b2b`, `--ailleurs #f2c230` | ✅ juste |
| Puzzlotom | `#6b4b2a` / `#f2d9a8` / `#d98d3a` | `--carton #d98d3a`, `--halo #f2d9a8`, `--bois-bord #3b3126` | ✅ **identique** |
| Rythmotom | bleu pétrole `#0e6f96` + rose | `--chassis #0b0714` (violet-noir), `--neon #ff2e88`, `--neon-2 #22e8ff` | ⚠️ approximatif |
| Tartopom | rose fraise + menthe + crème | `--noyer #2e2420`, `--creme #f6ecd9`, `--laiton #c9a227` | ⚠️ la crème seule |
| MastomMind | bleu-violet + rose | `--neon #22e2f5` (**cyan**), `--signal #ff45a8` | ❌ le cyan signature est absent |
| Bataillotom | marine + rouge urgence | `--color-felt-500 #1d5734` (**tapis vert**) + or | ❌ aucune couleur commune |
| Rafalotom | violet prune + jade | `--fond #000`, `--accent #41a6f6` (**bleu**) | ❌ aucune couleur commune |

Six justes, deux approximatives, **trois fausses**. Et les commentaires de
`games.ts` assument le choix : « le rack compte déjà trois bleus sombres […] mais
personne n'y porte le violet ». C'est-à-dire que **la couleur a été choisie pour
la lisibilité du rack, pas pour ressembler au jeu**. Décision défendable, mais
elle a un prix : on choisit une boîte violette et jade, on arrive sur un jeu noir
et bleu, et l'arrivée se lit comme un changement de site. Le vrai problème caché
derrière ce compromis, c'est que **Belotom et Bataillotom se ressemblent trop
dans la réalité** (deux jeux de cartes sur tapis vert et or) — et le hub règle ce
problème en travestissant l'un des deux, au lieu de le régler à la source.

---

## C. Stabilité

Le hub est **stable**. Aucune erreur console sur aucun des trois contextes testés
(desktop 1280×800, petite fenêtre 900×620, iPhone émulé 390×844) : les seuls
messages sont ceux de Vite et l'invitation aux React DevTools (`console.txt`).

| Épreuve | Résultat |
|---|---|
| Spam de 8 clics sur « LANCER LE DISQUE » | ✅ **1 seule navigation** tentée — le verrou `if (launching) return` tient |
| F5 en pleine consultation | ⚠️ fonctionne, mais retombe sur l'attract **et sur la cartouche n° 1** ; aucun état en URL |
| 320 px de large | ✅ pas de débordement horizontal (`scrollW == clientW == 320`), ❌ mais mise en page cassée (voir D) |
| Téléphone couché (844×390) | ✅ pas de scroll, `.stats` masquées comme prévu, bouton de lancement visible à 48 px de haut |
| Redimensionnement en direct | ✅ le rack se recalcule proprement (12 tailles balayées) |
| `rack.json` absent / cassé | ✅ le rack complet s'affiche — comportement testé en 9 cas |
| `prefers-reduced-motion` | ✅ pris en charge (`40-reduced-motion.png`) |
| Cible de lancement injoignable | ⚠️ le tube s'éteint **avant** que la navigation aboutisse : si le jeu est lent ou mort, on reste devant un écran noir sans retour possible (constaté avec la navigation bloquée : `chrome-error://`, plus de hub) |
| Production | ✅ 200 en 0,34 s, hachages `index-BwzXAtCD.js` / `index-DDKhZ-kI.css` **identiques au build local** |

Le seul vrai reproche de stabilité est le dernier : l'extinction du tube est
lancée sur une minuterie (`setTimeout` à 2 060 ms) sans jamais vérifier que la
destination répond. C'est un pari sur le réseau.

---

## D. UI/UX et identité

### Identité actuelle

**Une borne de démonstration laissée allumée en 1999, filmée à travers un tube
cathodique, dans un ciel de fond d'écran de 2007** — et ce n'est pas une
approximation : c'est exactement ce que le README annonce, et c'est exactement ce
qu'on voit. Il n'y a pas une once de générique là-dedans.

Ce qui la rend crédible, dans le détail : le losange en fil de fer qui se
referme au boot ; « Licencié par Tom Bariteau-Peter · Région PAL · 50 Hz » ;
`MEM 2048K · PAL · 01:55` en haut à droite ; « JETON 01 » en bas à gauche de
l'attract ; le titre en chrome avec sa frange chromatique ; le sol quadrillé qui
file vers l'horizon ; les coins bombés du tube ; la cartouche qui se redresse,
vise la fente, s'y enfonce, le connecteur qui claque, et l'écran qui s'écrase sur
une ligne puis un point. Tout cela est dessiné, pas photographié — et le pari
« zéro image » est tenu jusqu'au favicon.

**Caractère : 9/10.** Il ne perd un point que parce que l'accueil (turquoise
sombre), le boot (bleu nuit) et le hub (aqua clair) sont trois univers de couleur
successifs sans transition de teinte entre eux : on traverse trois pièces plutôt
qu'on n'entre dans une.

**Clarté : 5/10.** Et c'est le vrai sujet. Le hub est composé **comme une
affiche** — une image fixe, magnifique, réglée pour une taille — alors qu'il doit
se comporter **comme une machine**, c'est-à-dire tenir à toutes les tailles avec
la même lisibilité. Les preuves :

1. **Le panneau recouvre le rack à 7 des 12 tailles testées**, dont les plus
   répandues : 1366×768 (**64 px**), 1280×800 (36 px), 1280×720 (107 px),
   1024×768 (38 px), 960×640 (105 px), 900×620 (**120 px**), 1180×820 (17 px).
   Sur `30-taille-1366x768.png`, « FICHE TECHNIQUE » est écrit **par-dessus la
   cartouche Wolfenstom** — d'où le contraste de 2,10:1 mesuré. Les cartouches
   ont l'air de s'enfoncer dans le panneau.
2. **Le reflet de la cartouche est dessiné par-dessus le panneau** et divise le
   contraste du pitch par 2,5 (4,02:1 → **1,57:1**) sur la colonne centrale de la
   phrase, à chaque cartouche.
3. **Le verre est posé sur un décor qui bouge.** Aucune valeur de texte ne peut
   être juste sur un fond qui change — c'est très exactement la leçon que
   Tartopom a payée (« un accent ne s'emploie pas sur deux fonds ») et que le hub
   ne s'est pas appliquée à lui-même.
4. **À 320 px** (`32-320x640.png`) : le panneau recouvre presque toute la
   cartouche, « CHERCHER » est **coupé en deux** par la pastille de volume
   (« CHER|CHER »), la marque passe sur deux lignes et bute dessus, « LANCER LE
   DISQUE » passe sur deux lignes, et les colonnes `.nav` font **228 px de haut**
   posées sur les cartouches voisines.
5. **En paysage** (`31-paysage-844x390.png`), même collision « CHER|CHER », et le
   panneau tranche les cartouches à mi-hauteur.

### Motion : ce qui existe, ce qui manque

**Existe :** balancement du rack, redressement de la cartouche active, reflet
mobile, bulles, rayons de soleil, roll cathodique, grain, tremblement de sommets,
clignotement de « APPUYEZ SUR START », tracé du losange au boot, et surtout
**l'insertion** — mesurée à l'exécution, calée sur trois sons, avec extinction du
tube. Cette séquence-là est irréprochable.

**Manque :** rien ne se passe **entre** deux cartouches. La fiche est remplacée
d'un coup — les chiffres sautent, les barres sautent, le pitch se substitue.
Aucune valeur ne roule, aucune barre ne se remplit, aucun liséré ne balaie.
Le rack tourne magnifiquement et la fiche, elle, se contente de changer. C'est le
seul endroit du hub où l'artisanat s'arrête net.

### Direction proposée pour le hub

**Le concept ne change pas — il se corrige à sa racine.** « Cartouches PS1 ×
frutiger aero » est juste, distinctif, et personne d'autre ne le fait. Ce qui
doit changer, c'est **l'erreur de matière** : aujourd'hui tout est du verre posé
sur du ciel, en haut comme en bas. Le hub doit devenir **deux zones franches** —
et c'est ce qui règle d'un coup le contraste, le recouvrement et la hiérarchie.

> **Concept en une phrase : « le monde est derrière la vitre, la machine est
> devant. »** La moitié haute est le ciel, le sol en fuite et les cartouches —
> décor, profondeur, mouvement. La moitié basse est **une plaque d'acier
> anodisé opaque** vissée sur le tube : c'est la console, elle ne laisse rien
> passer. Le contraste vit **entre** les deux zones, jamais à l'intérieur d'une
> zone.

**Palette** (5 couleurs, plus la couleur du jeu sélectionné comme unique tache) :

| Rôle | Hex |
|---|---|
| Nuit de tube (fond, cadre, hors-champ) | `#061826` |
| Acier anodisé (la plaque, opaque) | `#12303f` |
| Menthe d'écran (accent vif, états actifs) | `#7fe9c8` |
| Ambre de LED (chiffres, valeurs, compteurs) | `#ffcf4a` |
| Blanc de phosphore (texte principal) | `#f2f7f8` |

La couleur du jeu sélectionné (`palette.glow`) reste, mais **une seule fois** :
le projecteur derrière la cartouche, plus un liséré de 3 px sur l'arête haute de
la plaque. Elle ne teinte plus le texte, plus le fond, plus les barres.

**Typographie :** garder Michroma (titres), Barlow Condensed (texte), Share Tech
Mono (HUD et chiffres) — le trio fonctionne et il est déjà payé. **Retirer Press
Start 2P du panneau** : c'est cette police, dessinée sur une grille de 8, qui
oblige à écrire « JOUABLE » sans accent et « JETON » au lieu de « CRÉDIT ». Une
police qui dicte la langue est une police mal placée ; la garder pour l'attract et
le compteur, où le pixel est le sujet.

**Huit gestes signature :**

1. **Le cran.** Le rack s'arrête avec un micro-rebond de 40 ms, et la fiche
   arrive **60 ms après** la cartouche — elle la rattrape, elle ne l'accompagne
   pas. C'est ce décalage qui fait sentir la mécanique.
2. **Les compteurs roulent.** Les valeurs de la fiche défilent comme un compteur
   kilométrique mécanique (0,4 s), et les barres se remplissent de gauche à
   droite au lieu d'apparaître.
3. **Le liséré prend la couleur.** L'arête haute de la plaque balaie de gauche à
   droite dans la teinte du jeu sélectionné, en 240 ms. C'est le seul endroit où
   la couleur du jeu touche la machine.
4. **La cartouche respire.** Flottement de 2 px sur 4 s au repos, qui s'arrête
   net au survol — un objet posé, pas une image collée.
5. **La voisine réagit.** Au survol, une cartouche latérale avance de 8 px et sa
   tranche s'allume, sans faire tourner le rack : on peut *regarder* sans
   *choisir*.
6. **L'insertion : ne rien toucher.** Elle est déjà la meilleure animation de la
   collection.
7. **L'arrivée.** Revenir d'un jeu rouvre le tube à l'envers — le point s'étire
   en ligne puis en plein écran, 320 ms — **et rien d'autre** : ni attract, ni
   boot, et sur la cartouche qu'on avait quittée.
8. **La recherche fait fuir le rack.** Les cartouches partent en profondeur
   pendant que le panneau descend, au lieu du voile actuel.

**Structure des écrans à changer :**

- **L'attract et le boot deviennent un rite de première visite**, retenu dans
  `localStorage`. Aux visites suivantes : le rack directement. Le premier geste,
  qui débloque le son, se capte aussi bien sur le rack lui-même.
- **La plaque ne recouvre jamais le rack.** Le rack et la plaque se partagent la
  hauteur en `grid-template-rows: 1fr auto`, pas en superposition. La barre de
  pagination monte **sur la plaque**, pas sur la cartouche.
- **Le pitch est visible partout**, y compris à 320 px. C'est la seule phrase qui
  vend ; c'est la dernière qu'on doit supprimer, pas la première.
- **La « fiche technique » passe après les faits.** Trois lignes d'abord —
  *durée d'une partie · seul ou à plusieurs · au doigt ou au clavier* — puis les
  quatre barres, qui redeviennent ce qu'elles sont : une plaisanterie de fiche
  de bagnole, à leur place et pas au centre.
- **L'état entre dans l'URL** : `arcade.tombp.fr/#TBP-005` ouvre sur
  Bataillotom, sans cérémonie. Partageable, rechargeable, et c'est ce que les
  jeux renverront dans leur lien retour.
- **Le rack montre 7 cartouches au lieu de 5** sur grand écran, et **affiche une
  bande de progression au lieu de 11 pastilles** sur mobile.

---

## Le système commun à toute la collection

Onze jeux, onze équipes d'une personne, onze conventions. Aujourd'hui **tous
ramènent au hub** (11/11 vérifiés) — mais avec neuf implémentations différentes
d'un même lien : `BackToHub.tsx` ×8, `LienHub.tsx` (Tartopom), un `<a class="hub-link">`
en HTML brut (Wolfenstom), un `<footer class="pied">` (Rafalotom). Trois symboles
différents (`◆`, `←`, une pastille losange), deux libellés (« Arcade »,
« L'arcade »), des tailles allant de 26 px (corrigée depuis) à 44 px, et des
placements qui vont de « accueil seulement » (Rythmotom) à sept écrans
(Tartopom). La convention existe dans les têtes et dans `GAMES.md` ; elle
n'existe nulle part dans le code.

### Ce qui doit être partagé — un paquet `@tombp/arcade`

Un seul petit paquet, publié depuis le hub, consommé par les onze jeux. Sans
build lourd : du CSS en variables + trois composants React + un module de son.

**1. L'ID est le fil.** `TBP-0xx` apparaît sur la cartouche, sur l'écran
d'accueil du jeu, dans le pied de l'écran de fin, dans le titre de l'onglet.
C'est le numéro de série de l'objet, et c'est lui qui dit « même famille » avant
toute couleur.

**2. L'écran d'accueil type : « le dos de la boîte ».** Chaque jeu ouvre sur le
même gabarit que la fiche du hub — bandeau `TBP-0xx` + statut, titre en Michroma,
sous-titre, pitch, puis les commandes du jeu. Rempli par **la palette du jeu**,
pas par celle du hub. On reconnaît le meuble, pas la couleur. Conséquence
salutaire : le pitch de `games.ts` devient la source unique, et le hub cesse de
pouvoir mentir sur le jeu.

**3. Le lien retour : un composant, un seul.** Pastille losange + « ARCADE »,
44 px de haut, **toujours en haut à gauche**, sur l'accueil, la pause **et** la
fin de partie — jamais pendant l'action. Il renvoie vers
`https://arcade.tombp.fr/#TBP-0xx`, de sorte que le hub rouvre **sur la cartouche
du jeu qu'on vient de quitter**, sans attract ni boot. C'est ce détail-là qui
transforme onze culs-de-sac en une collection.

**4. Le bouton de son : la même pastille partout.** Les quatre barres
d'égaliseur de la `VolumeBar` du hub, en haut à droite, dans tous les jeux, avec
le **même réglage partagé** (`localStorage` sous `tombp.volume`) : couper le son
au hub le coupe dans le jeu, et le rallumer dans le jeu le rallume au hub. Une
seule décision pour toute la collection.

**5. La transition d'entrée et de sortie : deux moitiés d'un même mouvement.**
Le hub finit sur l'écrasement du tube (ligne, puis point) ; **chaque jeu commence
par l'inverse** — le point qui se rouvre en ligne puis en plein écran, 320 ms,
même courbe. Et le lien retour rejoue l'écrasement avant de naviguer. Le passage
d'un écran à l'autre cesse d'être un chargement pour devenir un geste.

**6. L'écran de fin type.** Même gabarit dans les onze : le **verdict en un mot**
(GAGNÉ / PERDU / SERVICE TERMINÉ), le chiffre en gros en Share Tech Mono, trois
lignes de détail, puis **trois boutons dans le même ordre, toujours** :
`REJOUER` · `L'ARCADE` · `PARTAGER`. C'est là que la collection se boucle sur
elle-même : la fin d'un jeu est la porte d'entrée du suivant.

**7. La signature.** `fait par Tomi-Tom` dans le même pied, même graisse, même
taille, à côté de l'ID — et rien d'autre. Un crédit, pas une commande.

Le contrat en une phrase : **le cadre est commun, l'intérieur est libre.** Même
gabarit, même retour, même son, même transition, même fin, même signature — et
chaque jeu garde sa matière, sa palette et son vocabulaire. C'est ce qui
distingue une collection d'un dossier de projets.

---

## Liste des défauts, triés par gravité

| Gravité | Axe | Description | Où | Constaté par |
|---|---|---|---|---|
| **P0** | B / D | Le pitch — la seule phrase qui dit ce qu'est le jeu — est masqué sous 1080 px de large, donc sur tout mobile, toute tablette et toute fenêtre non maximisée | `styles.css:2667` et `:2705` | balayage de 12 tailles, `pitch=CACHÉ` à 5 d'entre elles |
| **P0** | D | Le panneau recouvre le rack à **7 des 12 tailles testées**, jusqu'à 120 px ; « FICHE TECHNIQUE » s'écrit par-dessus une cartouche | mise en page `.frame` / `.panel` | `mesures2.txt`, `30-taille-1366x768.png`, `11-hub-900x620.png` |
| **P0** | D / A | Le reflet de la cartouche passe sous le texte du panneau : contraste du pitch **4,02:1 → 1,57:1** dans la même phrase | `.case-mirror` vs `.panel` | mesure au pixel sur `rack-04.png` et `rack-08.png` |
| **P1** | B | Aucun état en URL : rechargement et retour d'un jeu ramènent à l'attract + à la cartouche n° 1, avec **2 182 ms** de cérémonie obligatoire à chaque fois | `App.tsx` (pas de routage) | `tabcheck.mjs`, test de rechargement |
| **P1** | D | La barre de pagination traverse la cartouche active et masque son bandeau `TOMBP · TBP-00x` à **11 des 12 tailles** | `.pager` | `mesures2.txt`, toutes les captures `rack-*.png` |
| **P1** | B | Seules **5 cartouches sur 11** sont visibles ; sur mobile les pastilles disparaissent et il ne reste que le compteur | `Cartridge.tsx:53` (`opacity: dist > 2.6 ? 0 : 1`) | comptage DOM en direct |
| **P1** | A | `role="listbox"` sans aucun `role="option"` (0 mesuré) ; aucune région `aria-live` (0 mesurée) : changer de cartouche est **silencieux** pour un lecteur d'écran | `App.tsx:325`, `App.tsx:349-360` | comptage DOM |
| **P1** | D | Mise en page cassée à 320 px : « CHERCHER » coupé en deux par la pastille de volume, marque sur 2 lignes, bouton de lancement sur 2 lignes, colonnes `.nav` de 228 px sur les cartouches | responsive | `32-320x640.png` |
| **P1** | D | Trois cartouches sur onze annoncent une palette que le jeu ne porte pas (Bataillotom marine/rouge vs tapis vert ; Rafalotom violet/jade vs noir/bleu ; MastomMind sans son cyan) | `data/games.ts` | comparaison avec les variables CSS des onze jeux |
| **P1** | D | Contrastes sous le seuil AA : « FICHE TECHNIQUE » **2,10:1**, sous-titre **3,75:1**, pitch **4,07:1** | `styles.css` | mesure au pixel |
| **P2** | A | `styles.css` fait **3 020 lignes** dont l'exactitude dépend de l'ordre d'écriture des 19 requêtes média | `src/styles.css` | `wc -l`, commentaire `:2724` |
| **P2** | A | `ringOffset` — le cœur géométrique du carrousel — n'est couvert par **aucun test** | `App.tsx:25` | grep, lecture des 31 tests |
| **P2** | A | Rien ne garde l'intégrité de `games.ts` (palettes complètes, `art` dessinable, cohérence avec `GAMES.md`) | `data/games.ts` | aucun test correspondant |
| **P2** | A | Le focus est perdu au changement d'écran : après START, le Tab suivant repart au milieu du document | `AttractScreen.tsx` / `App.tsx` | `tabcheck.mjs` |
| **P2** | A | **16 tabulations** pour atteindre « LANCER LE DISQUE », dont 11 pastilles de 13×13 px | `.pager` | `tabcheck.mjs` |
| **P2** | B | 230 px de vide entre le pitch et la ligne GENRE sur les fiches courtes (la case est calée sur le pitch le plus long) | `.panel-blurb` | `03-hub-idx00-1280.png` |
| **P2** | C | L'extinction du tube est lancée sur minuterie sans vérifier que la destination répond : jeu lent ou mort ⇒ écran noir sans retour | `App.tsx:110-116` | navigation bloquée ⇒ `chrome-error://` |
| **P2** | B | La recherche compare en sous-chaîne et pas en mot : `des` remonte 6 jeux sur 11, dont quatre par hasard | `lib/search.ts:73` | `05-recherche-des-1280.png` |
| **P3** | A | Polices non restreintes : 9 fichiers Barlow (dont le sous-ensemble vietnamien inutile) ; `.woff` de repli qui doublent `dist/` | `main.tsx:4-6` | `ls dist/assets` |
| **P3** | A | 4 motifs morts dans `CoverArt.tsx` (`grid`, `orb`, `bolt`, `none`), toujours déclarés dans le type union | `CoverArt.tsx:333-357, 578-595` | grep des `art` utilisés |
| **P3** | A | `rack.json` servi en `no-cache` à chaque visite, avec 1,1 Ko de prose destinée au mainteneur | `lib/rack.ts:78`, `public/rack.json` | lecture + réseau |
| **P3** | D | `.launch`, `.pip`, `.repo`, `.search-open` n'ont pas de `:focus-visible` personnalisé sur un fond où l'anneau par défaut se voit mal | `styles.css` | grep + `06-focus-tab-1280.png` |
| **P3** | D | `.tomaimai` : 72 × **13 px**, seule cible tactile sous le plancher des 44 px | `ToMaiMaiLink.tsx` | balayage DOM en émulation iPhone |
| **P3** | A | 11 cartouches montées et transformées en 3D même quand 6 sont invisibles ; 11 couches de décor animées en permanence | `App.tsx`, `Background.tsx` | lecture + profil visuel |

---

## Ce qu'il ne faut PAS casser

1. **L'animation d'insertion.** Distance mesurée à l'exécution, trois sons calés
   dessus, extinction du tube en ligne puis en point. C'est la meilleure
   animation de toute la collection — elle ne demande qu'une chose : être
   complétée par son inverse à l'arrivée.
2. **Le pari « zéro image ».** Cartouches, étiquettes, décor, logo, favicon :
   tout en CSS et SVG, jusqu'au bout. C'est la contrainte qui donne au hub son
   unité, et elle ne coûte rien (200 Ko au premier rendu).
3. **Les dessins de `CoverArt`.** Onze motifs distincts et procéduraux, dont
   trois ou quatre sont franchement bons (Bataillotom, Wolfenstom, Rafalotom,
   Tartopom). C'est le patrimoine visuel de la collection.
4. **Les bruitages synthétisés.** Aucun fichier, tout en WebAudio, et le son ne
   démarre qu'après un geste. Le réglage retenu d'une visite à l'autre et la mise
   en veille quand l'onglet passe derrière sont des attentions qu'on ne remarque
   que quand elles manquent.
5. **La robustesse de `rack.json`.** « Un jeu absent reste affiché », « toute
   anomalie rend le rack complet » : c'est la bonne décision, elle est
   documentée, et elle est testée en neuf cas.
6. **Les commentaires qui expliquent la décision et pas le code.** Ils sont la
   raison pour laquelle cet audit a pu être précis. Toute refonte doit les
   emporter avec elle.
7. **Le vocabulaire.** « Sélection du disque », « JETON 01 », « Région PAL ·
   50 Hz », « MEM 2048K ». Ce n'est pas du décor, c'est ce qui fait qu'on croit à
   la machine.

---

## Captures

Toutes dans `audits/hub/`. Résolutions : 1280×800 (desktop), 390×844 et 320×640
(mobile, `isMobile` + `hasTouch`), 844×390 (paysage), plus un balayage de tailles.

| Fichier | Ce qu'il montre |
|---|---|
| `01-attract-1280.png` | L'écran d'attente : titre en chrome, « APPUYEZ SUR START », JETON 01 |
| `02-boot-1280.png` | Le démarrage : losange en fil de fer, « TOMBP INTERACTIVE » |
| `03-hub-idx00-1280.png` | Le hub, Belotom sélectionné — **les 230 px de vide sous le pitch, le reflet sur le panneau, la barre de pagination sur la cartouche** |
| `04-recherche-vide-1280.png` | Le panneau de recherche à l'ouverture |
| `05-recherche-des-1280.png` | Recherche « des » — **6 résultats sur 11, dont quatre par sous-chaîne** |
| `06-focus-tab-1280.png` | État du focus après 14 tabulations (dans les pastilles) |
| `07/08/09/10-lancement-*.png` | La séquence d'insertion, puis l'écran noir final |
| `11-hub-900x620.png` | **Le panneau recouvre le rack de 120 px** ; les cartouches sont tranchées |
| `20-attract-390.png` | L'attract sur iPhone |
| `21-hub-390.png` · `22-hub-390-full.png` | Le hub sur iPhone — **pitch absent, pastilles absentes, volume réduit à un rond posé sur une cartouche** |
| `23-mobile-apres-tap-centre.png` | Tap au centre du rack = lancement immédiat |
| `24/25-mobile-*.png` | Paysage et 320 px pris **après** un lancement raté (écran noir) — remplacés par 31/32 |
| `30-taille-1024x768.png` | Recouvrement de 38 px |
| `30-taille-1100x700.png` | Pas de recouvrement, mais **pitch masqué** |
| `30-taille-1366x768.png` | **Recouvrement de 64 px ; « FICHE TECHNIQUE » écrit sur la cartouche Wolfenstom** |
| `31-paysage-844x390.png` | Téléphone couché : « CHER\|CHER » coupé, cartouches tranchées par le panneau |
| `32-320x640.png` | **320 px : marque sur 2 lignes, « CHER\|CHER », panneau sur la cartouche, bouton sur 2 lignes** |
| `40-reduced-motion.png` | Rendu sous `prefers-reduced-motion: reduce` |
| `rack-00.png` … `rack-10.png` | Les onze cartouches, chacune au centre du rack — pour juger les étiquettes |

Fichiers de mesures : `console.txt` (journal navigateur complet),
`mesures.txt`, `mesures2.txt`, `mesures3.txt`. Scripts Playwright utilisés :
`shoot.mjs`, `shoot2.mjs`, `shoot3.mjs`, `tabcheck.mjs`.

Aucun fichier du dépôt n'a été modifié. Aucun serveur de dev ne tourne encore.
