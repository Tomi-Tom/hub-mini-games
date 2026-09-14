# La refonte — Le hub et le paquet @tombp/arcade

Ce dossier est la copie, dans ce dépôt, de ce que la refonte de la collection
a produit pour ce jeu. L'original et les onze autres vivent dans le dépôt
[`Tomi-Tom/mini-games-docs`](https://github.com/Tomi-Tom/mini-games-docs),
sous `docs/refonte/`.

| Document | Ce qu'il contient |
|---|---|
| [`audit.md`](audit.md) | L'audit du 8 septembre 2026 : chiffres, défauts par gravité, ce qu'il ne faut pas casser, direction d'identité |
| [`plan.md`](plan.md) | Le plan d'implémentation, tâche par tâche, avec ses tests, ses commandes et ses commits |
| [`synthese-collection.md`](synthese-collection.md) | Ce que les douze audits disent ensemble, le système commun `@tombp/arcade`, l'ordre des paliers |
| [`decisions.md`](decisions.md) | Les questions posées à Tom et sa réponse du 8 septembre : **les défauts des plans, partout** |

| [`plan-tartopom.md`](plan-tartopom.md) | Le plan de Tartopom v2, premier consommateur du paquet |


## Où en est-on

**Vague 1, lancée le 8 septembre 2026, reprise et menée jusqu'à la vérification
finale le 13.** Le périmètre de cette vague pour ce dépôt : le plan en entier,
parties A à D, **sauf trois choses qui ne peuvent pas se faire ici** et qui sont
listées plus bas.

### Les commits, dans l'ordre

Chacun est une tâche du plan, testée. Les deux parties A n'ont pas de commit
ici : elles vivent dans les dépôts `Rythmotom` et `mini-games-docs`.

| Tâche | Commit | Message |
|---|---|---|
| B1 | `826c08e` | Ouvre le paquet qui portera le cadre commun des onze jeux |
| B2 | `22fa913` | Pose le socle de test de rendu, une fois pour les onze jeux |
| B3 | `6ab8292` | Fait du catalogue la source unique, et la garde par des tests |
| — | `d7c66b4` | Dépose les documents de la refonte, et l'état de la vague 1 à la pause |
| B4 | `6b44967` | Donne au son une seule clé, partagée par le hub et les jeux |
| B5 | `7c9ab46` | Donne au cadre ses quatre bruitages, sans un octet d'asset |
| B6 | `295fe97` | Remplace neuf liens retour par un seul, qui emporte le numéro |
| B7 | `df5fd0f` | Donne aux onze jeux le même bouton de son, et la même amorce |
| B8 | `31a3dfa` | Complète l'insertion du hub par son inverse à l'arrivée |
| B9 | `d7c906e` | Donne aux onze jeux le même dos de boîte, rempli par le catalogue |
| B10 | `5ccc4f7` | Donne à la collection une seule fin de partie |
| B11 | `8251cef` | Fait du hub le premier client de son propre paquet |
| B12 | `fc490b0` | Prépare la publication du cadre commun, et dit comment un jeu l'installe |
| C1 | `142624b` | Rend le pitch visible partout, y compris à 320 px |
| C2 | `551c926` | Fait de la fiche une plaque, et non plus une vitre sur le rack |
| C3 | `fd7f6ee` | Retire le reflet de sous le texte de la fiche |
| C4 | `db12997` | Met l'état du rack dans l'URL, et fait du boot un rite de première visite |
| — | `7aa6f21` | Renomme Tartopom en Tartotom dans le catalogue |
| C5 | `4e92992` | Fait monter la pagination sur la plaque |
| C6 | `a131bd5` | Rend le rack audible, et lui redonne le focus |
| C7 | `7b95e66` | Répare la mise en page à 320 px et en paysage |
| — | `9472530` | Donne à la doublure d'AudioContext du socle l'analyseur qui lui manquait |
| C8 | `4e6dc50` | Rend aux trois cartouches menteuses la couleur de leur jeu |
| C9 | `1b97168` | Inscrit la mesure des quatre contrastes de la fiche dans le check |
| C10 | `4363189` | Met les faits avant la plaisanterie sur la fiche |
| C11 | `163b27e` | Montre sept cartouches au lieu de cinq, et une bande au doigt |
| — | `11e278e` | Renomme Tartopom en Tartotom dans le dernier commentaire du hub qui l'ignorait |
| B12 | `f8de4a8` | Dit dans le README du paquet comment un jeu l'installe avant qu'il soit publié |
| D1 | `8740f2e` | Constate que tout est vert, à la racine comme dans le paquet, et l'inscrit au plan |
| D2 | `3696cd6` | Rend le voile de recherche modal pour de bon, et son champ touchable au doigt |
| D3 | `8ecfed0` | Ajoute la traversée et les captures aux trois formats |

Les chiffres de la vérification finale sont écrits sous les tâches D1, D2 et D3
du plan. Les trois qui comptent : **97 tests verts** — 45 à la racine, 52 dans le
paquet —, `check` vert de bout en bout ;
**le retour d'un jeu est passé de 2 182 ms de cérémonie à 236 ms**, et le rack
rouvre sur la cartouche de l'adresse ; **dix-sept captures** dans
[`captures/`](captures/), regardées une à une.

## Vérifié en ligne le 14 septembre au soir

**Le hub est poussé et déployé** : `origin/main` est à `d0b4e1b`, et
`arcade.tombp.fr` sert bien ce commit — même hachage de CSS de part et d'autre.
La phrase « rien n'est poussé » de la section précédente datait du 13 ; elle est
caduque. Deux commits du soir sont en avance sur `origin/main`, tous les deux
dans le paquet, tous les deux venus d'un jeu (voir plus bas).

### Ce qui a été essayé, et où

Sur la production, avec Playwright, aux trois formats (390×844, 820×1180,
1280×800) : la première visite (attract → START → rack), les onze cartouches du
rack, la fiche, la recherche modale et son Échap, l'état du rack dans l'URL
(flèche droite : `#TBP-001` → `#TBP-002`), l'arrivée directe sur `/#TBP-007`
**sans attract**, les polices, le débordement horizontal, les erreurs console et
les requêtes en échec. **Rien de cassé : zéro erreur, zéro requête ≥ 400, aucun
débordement**, et `document.fonts.size = 14` avec les quatre familles mesurées
distinctes de leur repli. Le clavier aussi : `scripts/tabcheck.mjs` sur la prod
donne le focus de départ sur la cartouche active et **deux tabulations** jusqu'à
« LANCER LE DISQUE ».

### L'étape 5 de la tâche D4 : les onze adresses

Les onze rendent `200`, et **dix des onze renvoient au hub avec leur numéro** —
vérifié en suivant vraiment le lien, pas en lisant le code : `arcade.tombp.fr`
rouvre alors le rack sur la bonne cartouche, sans cérémonie.

L'onzième est Tartotom. Son adresse provisoire `tartopom.tombp.fr` sert la v1,
qui est d'avant le cadre commun : son lien de retour est `arcade.tombp.fr` nu,
donc le retour repasse par le boot complet et retombe sur Belotom. Ce n'est pas
un défaut du hub — il disparaît le jour où le CNAME existe et où la v2 est
déployée. `tartotom.tombp.fr` ne répond toujours pas.

Les palettes ont été comparées à l'œil, cartouche contre accueil, capture contre
capture. Neuf sur onze disent la vérité. **Lutom ment** : sa cartouche est
bois et or, son accueil est vert — exactement la faute corrigée le 13 septembre
sur trois autres cartouches (`4e6dc50`), et Lutom n'était pas de cette passe.
C'est une ligne de `fiches.ts`, mais c'est un choix de couleur : il revient à
Tom, pas à un exécutant. Belotom est tiède, dans l'autre sens — son vert de
cartouche est bien plus clair que son jeu.

Trois défauts relevés chez les jeux sont notés pour leurs agents : Rafalotom
pose son lien de retour en bas à gauche et Belotom en haut à droite, alors que
la règle du paquet dit en haut à gauche ; Rythmotom n'affiche aucun lien de
retour visible sur son accueil à 1280×800, et tombe sur un `404`
`/cartes-locales/index.json` au chargement.

### Quatre défauts du paquet, signalés par quatre jeux et réparés ici

- **`<BoutonSon>` coupait le son sans couper le bus** (Yamstom). `deverrouiller()`
  puis `basculer()`, dans cet ordre : le gain du bus gardait l'ancienne valeur
  jusqu'au déblocage suivant, donc on coupait et l'on entendait encore le dé
  tomber. Pire à la remise du son : le bus restait à zéro. Le réglage se diffuse
  maintenant hors de React (`abonnerVolume`) et le bus s'y abonne. Trois tests,
  qui tombaient avant. `9fab667`.
- **Le paquet ne se chargeait pas sous Node** (Bataillotom). `dist/index.js`
  réexportait depuis `'./fiches'` sans extension : `ERR_MODULE_NOT_FOUND`, que
  les onze jeux contournaient chacun par un `test.server.deps.inline`. Les
  sources portent leur `.js`, `moduleResolution` passe en `NodeNext` pour que
  l'oubli ne revienne pas, et `paquet.test.ts` charge vraiment le fichier livré
  dans un Node nu. `9a38369`.

- **Le réglage de son ne traversait pas les sous-domaines** (Rythmotom). Il
  écrivait `0.123` sous `tombp.volume` chez lui, le hub relisait `null` :
  `localStorage` est cloisonné par origine, et la collection en compte douze.
  « Une seule clé, partagée par le hub et les jeux » était vrai dans le code et
  faux dans le navigateur — couper le son au hub ne coupait rien dans les jeux.
  Le réglage vit maintenant dans un cookie de `.tombp.fr`, `localStorage` restant
  le repli hors du domaine. Vérifié dans un vrai navigateur sur les vraies
  adresses : écrit au hub, relu à `0.123` sur `yamstom.tombp.fr` et
  `rythmotom.tombp.fr`, là où `localStorage` rend `null`. `26749b7`.

- **Les cartes de source désignaient le vide** (Motustom). Tous les fichiers de
  `dist` portent un `sourceMappingURL`, les cartes visent `../src/*.tsx`, et
  l'archive ne livrait que `dist` : un avertissement par module à chaque
  `vitest`, chez les onze. L'archive emporte maintenant `src`, tests exclus —
  une seule mécanique pour les `.js.map` comme pour les `.d.ts.map`, là où
  `inlineSources` n'aurait couvert que les premières. Elle passe de 37 à 53 ko.
  `afd8011`.

Le paquet est en **0.1.1**, et `check` est vert : **108 tests** — 45 à la racine,
63 dans le paquet. L'archive est empaquetée hors du dépôt, dans le bac à sable de
la session ; **les `vendor/` des onze jeux ne sont pas touchés** : la diffusion
est une décision du chef d'orchestre.

Le hub, lui, n'avait aucun des trois : il a son propre moteur audio, qui règle
son gain dans `reglerVolume()` et non dans `deverrouiller()`, et ses polices
viennent d'imports JS `@fontsource/*` et non d'un `@import` CSS — la classe de
défaut signalée par Bataillotom (l'`@import` avalé au build, donc aucune police
servie) a été cherchée ici et ne s'y trouve pas.

### Ce qui n'a pas pu être mesuré

`scripts/traversee.mjs` donne le retour à 1 027–1 292 ms sur quatre mesures,
contre les 236 ms inscrits le 13 et une cible à 600. **La machine portait une
charge de 16,6 sur douze cœurs** — onze autres agents y travaillaient au même
moment — et la mesure est un rendu client, donc elle en prend la pleine part.
Ce chiffre ne dit rien tant qu'il n'est pas repris au calme. Rien n'a été
touché : ni la cible, ni le script.

### Ce qui reste, et à qui

Trois choses, et aucune ne peut se faire sans Tom.

- **D4 — pousser, et vérifier en ligne.** Rien n'est poussé : tout le travail
  ci-dessus est local, sur `main`. **Et il ne faut pas pousser en l'état** :
  voir l'avertissement sur Tartotom, juste en dessous.
- **B12 étape 3 — publier `@tombp/arcade` sur npm.** Il faut le compte npm de
  Tom, et le scope `@tombp` est à créer au premier `publish`. En attendant, les
  dix autres jeux consomment le paquet depuis une archive `npm pack` **vendue
  dans leur propre dépôt** — `vendor/tombp-arcade-0.1.0.tgz`, déclarée en
  `file:` dans leur `package.json`. C'est le seul chemin qui traverse le build
  Vercel d'un dépôt privé sans jeton. Le jour de la publication, cette ligne
  redevient un numéro de version et l'archive disparaît de chaque dépôt ; le
  hub, lui, n'est pas concerné, il passe par l'espace de travail npm. Le
  `README.md` du paquet le dit aussi, à l'endroit où on l'installe.
- **A2 — la réécriture d'historique de Rythmotom.** Destructive (`git
  filter-repo`, puis un push forcé), donc réservée à Tom. Vérifié le
  13 septembre : `check-purete-depot.mjs` sort en `1` sur la **seule** ligne
  d'historique — « l'historique nomme encore 858 chemins interdits » —, les
  trois dossiers suivis étant propres. C'est exactement l'état que le plan
  décrit tant que A2 n'a pas été lancée.

### Avant de pousser : Tartotom

Le jeu s'appelait Tartopom ; il a été renommé **Tartotom** dans le catalogue
(`7aa6f21`, puis `11e278e` pour le dernier commentaire qui l'ignorait).

**Le sous-domaine `tartotom.tombp.fr` n'existe pas encore.** Mesuré le
13 septembre, puis à nouveau le 14 : il ne répond pas, `tartopom.tombp.fr` rend
un `200`. Le DNS de `tombp.fr` est chez Scaleway, sans jeton sur cette machine :
le CNAME est à créer par Tom (`GAMES.md` dit l'ordre : DNS d'abord, Vercel
ensuite).

**Le 14 septembre, pour pouvoir pousser sans lien mort, la fiche `TBP-011`
pointe provisoirement sur `https://tartopom.tombp.fr`**, l'adresse qui sert la
v1. Le commentaire au-dessus de la ligne dans `packages/arcade/src/fiches.ts`
dit pourquoi. Le jour où le CNAME existe et est attaché au projet Vercel, la
ligne redevient `https://tartotom.tombp.fr`, et l'étape 5 de la tâche D4, qui
interroge les onze adresses, le vérifie.

## Reprendre

1. Lire `plan.md` : les cases cochées disent ce qui est fait, et les blocs
   « Mesuré le … » sous les tâches D disent avec quels chiffres.
2. Ce qui reste est la liste ci-dessus, dans cet ordre : le sous-domaine
   Tartotom, puis la publication npm, puis le push (D4). A2 est indépendante.
3. Les parties qui adoptent `@tombp/arcade` — à commencer par
   `plan-tartopom.md` — n'attendent plus la publication : l'archive vendue leur
   suffit (voir `synthese-collection.md` et `decisions.md`).
