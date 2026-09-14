# Palier 0 — le hub et le socle commun

> **Pour les exécutants :** exécuter tâche par tâche avec
> superpowers:subagent-driven-development ou superpowers:executing-plans.
> Les étapes sont des cases à cocher (`- [ ]`).

**Objectif :** éteindre les deux alertes de la synthèse, écrire le paquet
`@tombp/arcade` qui donnera aux onze jeux le même cadre, et réparer la mise en
page du hub pour que la fiche cesse d'être une vitre posée sur le rack.

**Architecture :** le paquet vit dans `hub/packages/arcade`, à l'intérieur du
dépôt du hub, comme espace de travail npm. Il porte le catalogue (`fiches.ts`,
qui remplace `hub/src/data/games.ts` et en devient la source unique), cinq
composants React, un synthétiseur de bruitages au `AudioContext`, un réglage de
volume partagé et un socle de test de rendu réutilisable. Le hub le consomme par
l'espace de travail ; les onze jeux, qui vivent dans onze **autres dépôts**, le
consomment depuis npm (justification en tâche B12). Le hub, lui, passe d'une
superposition à deux zones franches : le rack au-dessus, la plaque en dessous,
et plus rien qui recouvre rien.

**Stack :** Vite 6 · React 19 · TypeScript strict · CSS pur · vitest 3 + jsdom +
`@testing-library/react` · Playwright pour les vérifications visuelles.

**Ce que ce palier vise, à la place d'une durée de partie :** le retour d'un jeu
vers le hub doit coûter **0 ms de cérémonie** — aujourd'hui 2 182 ms d'attract
et de boot mesurés à l'audit — et rouvrir sur la cartouche qu'on venait de
quitter. C'est mesuré à la tâche D3.

---

## Plan des fichiers

### Créés

| Fichier | Responsabilité |
|---|---|
| `hub/packages/arcade/package.json` | le paquet `@tombp/arcade`, ses points d'entrée, ses `peerDependencies` |
| `hub/packages/arcade/tsconfig.json` · `tsconfig.build.json` | typage strict, émission ESM + `.d.ts` dans `dist/` |
| `hub/packages/arcade/vitest.config.ts` | la configuration de test du paquet lui-même |
| `hub/packages/arcade/src/test/config.ts` | `configVitestRendu()` — la config que les onze jeux réutilisent |
| `hub/packages/arcade/src/test/setup.ts` | `matchMedia`, `AudioContext` et `localStorage` en doublures de scène |
| `hub/packages/arcade/src/fiches.ts` | le catalogue des onze jeux — déménagé depuis `hub/src/data/games.ts` |
| `hub/packages/arcade/src/fiches.test.ts` | l'intégrité du catalogue (palettes complètes, `art` connu, `url` cohérent avec `status`) |
| `hub/packages/arcade/src/volume.ts` | `useVolume()`, `lireVolume()`, `ecrireVolume()`, clé `tombp.volume` |
| `hub/packages/arcade/src/volume.test.ts` | la persistance, la migration des anciennes clés, le repli quand le stockage jette |
| `hub/packages/arcade/src/bruitages.ts` | `clic`, `claque`, `cloche`, `verdict`, et le contexte partagé |
| `hub/packages/arcade/src/bruitages.test.ts` | qu'un bruitage crée bien des nœuds, et qu'il n'en crée aucun à volume nul |
| `hub/packages/arcade/src/LienArcade.tsx` + `.test.tsx` | le losange + ARCADE, 44 px, en haut à gauche |
| `hub/packages/arcade/src/BoutonSon.tsx` + `.test.tsx` | la pastille d'égaliseur, branchée sur `useVolume()` |
| `hub/packages/arcade/src/DosDeBoite.tsx` + `.test.tsx` | l'écran d'accueil type, rempli par la fiche |
| `hub/packages/arcade/src/EcranFin.tsx` + `.test.tsx` | verdict · chiffre · trois lignes · `REJOUER · L'ARCADE · PARTAGER` |
| `hub/packages/arcade/src/Rideau.tsx` + `.test.tsx` | la transition en deux moitiés, 320 ms |
| `hub/packages/arcade/src/arcade.css` | les variables et les gabarits, importables d'une ligne |
| `hub/packages/arcade/README.md` | comment un jeu l'installe et s'en sert |
| `hub/src/lib/hash.ts` + `hash.test.ts` | l'état du hub dans l'URL : `#TBP-0xx` ⇄ index |
| `hub/src/lib/anneau.ts` + `anneau.test.ts` | `ringOffset` sorti d'`App.tsx` et enfin testé |
| `hub/src/components/InfoPanel.test.tsx` | le premier test de rendu du hub |
| `hub/vitest.config.ts` | jsdom pour le hub, via `configVitestRendu()` |

### Modifiés

| Fichier | Ce qui change |
|---|---|
| `hub/package.json` | `workspaces: ["packages/*"]`, dépendance `@tombp/arcade`, scripts `test` et `check` |
| `hub/src/data/games.ts` | devient un simple ré-export du paquet (tâche B3) |
| `hub/src/App.tsx` | l'état dans l'URL, le rite de première visite, l'aria, le focus, `ringOffset` importé |
| `hub/src/components/InfoPanel.tsx` | les trois lignes de faits avant la fiche technique |
| `hub/src/components/Cartridge.tsx` | 7 cartouches au lieu de 5 |
| `hub/src/styles.css` | la plaque, le pitch, le reflet, la pagination, 320 px, les contrastes |
| `hub/src/audio/moteur.ts` · `hub/src/lib/audio.ts` | lisent le volume par `@tombp/arcade` |
| `Rythmotom/.gitignore` · `Rythmotom/README.md` | remis d'accord avec la réalité |
| `GAMES.md` | Rafalotom en ligne, avec son dépôt |

### Supprimés

| Fichier | Pourquoi |
|---|---|
| `Rythmotom/_local/` **du suivi git puis de l'historique** | 429 fichiers, 15 Mo, un index qui nomme des bandes-son commerciales |

---

## Partie A — les deux alertes

Ces trois tâches sont indépendantes du reste du plan et se poussent seules.

### Tâche A1 : sortir `_local/` du suivi git de Rythmotom, et remettre les docs d'accord

**Ce qui est constaté**, à vérifier avant de commencer :

```bash
cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/Rythmotom"
git ls-files _local | wc -l           # attendu : 429
git ls-files -z _local | xargs -0 du -ch | tail -1   # attendu : 15M
head -c 200 _local/index.json         # l'index nomme des titres commerciaux
```

Le dépôt est **privé** (`gh repo view Tomi-Tom/Rythmotom --json visibility` →
`PRIVATE`), donc rien n'est publié aujourd'hui — mais trois documents affirment
l'inverse de ce que fait le dépôt, et c'est cette contradiction qu'on éteint :

- `Rythmotom/README.md:31-34` : « la musique déposée dans `_AUDIO/` et les cartes
  fabriquées dans `_local/` ne quittent jamais la machine : les deux dossiers
  sont ignorés par git » — faux depuis le commit `236d319` ;
- `GAMES.md:38` : « `_AUDIO/` et `_local/` sont ignorés par git » — faux ;
- `Rythmotom/packages/client/src/lib/locales.ts:6-13` : « un dossier **ignoré par
  git** » — faux ;
- `Rythmotom/.gitignore:17-30` : « `_local/` n'est plus ignoré », avec une
  justification écrite (« un dépôt privé », « éviter de reperdre des heures
  d'analyse »). C'est la seule des quatre sources qui dit la vérité, et c'est
  elle qu'on renverse — voir « Questions pour Tom ».

**Fichiers :**
- Modifier : `Rythmotom/.gitignore:17-31`
- Modifier : `Rythmotom/README.md:31-34`
- Modifier : `GAMES.md:38`
- Modifier : `Rythmotom/packages/client/src/lib/locales.ts` (rien à changer si la
  phrase redevient vraie — vérifier seulement)
- Créer : `Rythmotom/scripts/verifier-purete-depot.mjs`
- Test : `Rythmotom/scripts/verifier-purete-depot.mjs` est lui-même le test

- [x] **Étape 1 : sauvegarder `_local/` hors du dépôt, avant tout**
  Les cartes sont des heures d'analyse. Elles doivent survivre à la manœuvre,
  et elles ne doivent pas survivre *dans* le dépôt.
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/Rythmotom"
  mkdir -p ~/Sauvegardes/rythmotom
  tar czf ~/Sauvegardes/rythmotom/_local-$(date +%Y%m%d).tar.gz _local
  ls -lh ~/Sauvegardes/rythmotom/
  ```
  Attendu : une archive d'environ 2 à 3 Mo (les JSON se compressent bien).
  Vérifier qu'elle se relit :
  ```bash
  tar tzf ~/Sauvegardes/rythmotom/_local-$(date +%Y%m%d).tar.gz | wc -l
  ```
  Attendu : `430` (429 fichiers + le dossier).

- [x] **Étape 2 : écrire le script qui échoue**
  Créer `Rythmotom/scripts/verifier-purete-depot.mjs` :
  ```js
  #!/usr/bin/env node
  /**
   * Le dépôt ne contient ni musique ni carte du répertoire personnel.
   *
   * Ce script existe parce que la contradiction a duré : le README, `GAMES.md`
   * et `locales.ts` affirmaient tous les trois que `_local/` était ignoré, alors
   * que 429 fichiers et quinze mégaoctets y étaient versionnés depuis le commit
   * `236d319`. Une affirmation qui n'est vérifiée par rien finit par mentir.
   */

  import { execFileSync } from 'node:child_process';

  /** Ce qui ne doit jamais être suivi par git, et la raison de chacun. */
  const INTERDITS = [
    ['_AUDIO/', 'de la musique sous copyright'],
    ['_local/', 'un index qui nomme des bandes commerciales'],
    ['packages/client/public/appariement/', 'une copie périssable de _local/'],
  ];

  let fautes = 0;

  for (const [chemin, raison] of INTERDITS) {
    const suivis = execFileSync('git', ['ls-files', '--', chemin], {
      encoding: 'utf8',
    })
      .split('\n')
      .filter(Boolean);

    if (suivis.length > 0) {
      fautes += 1;
      console.error(
        `✗ ${chemin} — ${suivis.length} fichier(s) suivis par git (${raison})`,
      );
      for (const f of suivis.slice(0, 5)) console.error(`    ${f}`);
      if (suivis.length > 5) console.error(`    … et ${suivis.length - 5} autres`);
    } else {
      console.log(`✓ ${chemin} — rien de suivi`);
    }
  }

  // Le suivi ne suffit pas : un fichier retiré de l'index reste dans les objets
  // du dépôt tant que l'historique le nomme.
  const dansHistoire = execFileSync(
    'git',
    ['log', '--all', '--format=%H', '--name-only', '--', '_local/', '_AUDIO/'],
    { encoding: 'utf8' },
  )
    .split('\n')
    .filter((l) => l.startsWith('_local/') || l.startsWith('_AUDIO/'));

  if (dansHistoire.length > 0) {
    fautes += 1;
    console.error(
      `✗ l'historique nomme encore ${dansHistoire.length} chemin(s) interdits — voir la tâche A2`,
    );
  } else {
    console.log(`✓ l'historique ne nomme aucun chemin interdit`);
  }

  process.exit(fautes === 0 ? 0 : 1);
  ```

- [x] **Étape 3 : le lancer et vérifier qu'il échoue**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/Rythmotom"
  node scripts/verifier-purete-depot.mjs; echo "code = $?"
  ```
  Attendu : `✗ _local/ — 429 fichier(s) suivis par git`, puis
  `✗ l'historique nomme encore … chemins interdits`, et `code = 1`.

- [x] **Étape 4 : corriger le `.gitignore`**
  Remplacer les lignes 17 à 31 de `Rythmotom/.gitignore` par :
  ```
  # `_local/` non plus. La distinction méritait d'être posée, elle a été posée à
  # l'envers, et elle a coûté 429 fichiers et quinze mégaoctets dans l'historique.
  #
  # L'argument d'alors : une carte n'est pas un enregistrement, `_local/*.json` ne
  # contient que des instants, des hauteurs et des forces, et le dépôt est privé.
  # Il est juste sur le fond et faux sur la forme : `_local/index.json` **nomme**
  # les morceaux, un par un, avec leur album et leur chemin de fichier. Ce n'est
  # pas de la musique, c'est un catalogue de musique — et un catalogue de bandes
  # commerciales dans un dépôt est exactement ce qu'on ne veut pas avoir à
  # expliquer le jour où le dépôt s'ouvre.
  #
  # Les cartes se refabriquent : `node scripts/cartes-locales.mjs` les réécrit
  # depuis `_AUDIO/`. C'est du temps machine, pas du travail perdu.
  _local/

  # Les cartes appariables sont fabriquées par `scripts/cartes-appariees.mjs` au
  # moment du build, à partir de `_local/`. Les versionner dupliquerait ce que le
  # build sait refaire, et une copie se périme.
  packages/client/public/appariement/
  ```

- [x] **Étape 5 : retirer les fichiers de l'index sans les effacer du disque**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/Rythmotom"
  git rm -r --cached _local
  git status --short | head -5
  ls _local | wc -l
  ```
  Attendu : 429 lignes `D  _local/…` dans `git status`, et **429** fichiers
  toujours présents sur le disque. Si le second nombre est 0, le `--cached` a
  été oublié : restaurer depuis l'archive de l'étape 1 avant d'aller plus loin.

- [x] **Étape 6 : remettre les trois documents d'accord**
  Dans `Rythmotom/README.md:31-34`, la phrase redevient vraie sans modification.
  La relire et vérifier qu'elle dit bien « les deux dossiers sont ignorés par
  git » ; si oui, ne rien toucher.
  Dans `GAMES.md:38`, idem.
  Dans `Rythmotom/packages/client/src/lib/locales.ts:6-13`, idem.
  Ajouter en revanche, à la fin de la section « Jouer » du README de Rythmotom,
  après la ligne 34 :
  ```markdown
  Un script le vérifie plutôt que de l'affirmer :
  `node scripts/verifier-purete-depot.mjs`.
  ```

- [x] **Étape 7 : inscrire le script dans les vérifications**
  Dans `Rythmotom/package.json`, ajouter au bloc `scripts` :
  ```json
  "check:purete-depot": "node scripts/verifier-purete-depot.mjs",
  ```
  et l'enchaîner dans le `check` existant (lire la valeur actuelle de `check`
  avant de la réécrire ; y ajouter ` && npm run check:purete-depot`).

- [x] **Étape 8 : relancer, vérifier qu'il ne reste que l'historique**
  ```bash
  node scripts/verifier-purete-depot.mjs; echo "code = $?"
  ```
  Attendu : `✓ _local/ — rien de suivi`, puis toujours
  `✗ l'historique nomme encore …`, et `code = 1`. C'est normal : l'historique
  est la tâche A2, qui est destructive et que Tom lance lui-même.

- [x] **Étape 9 : commit**
  ```bash
  git add -A
  git commit -m "Sort les cartes du répertoire personnel du dépôt, et le vérifie

  Le .gitignore disait une chose, le README, GAMES.md et locales.ts en disaient
  une autre, et c'est le .gitignore qui avait raison : 429 fichiers et quinze
  mégaoctets étaient versionnés, dont un index qui nomme les morceaux un par un.
  Les cartes se refabriquent depuis _AUDIO/ ; un catalogue de bandes commerciales
  dans un historique, non."
  ```

### Tâche A2 : sortir `_local/` de l'historique — **destructive, à lancer par Tom**

> **Cette tâche ne s'exécute pas par un agent.** Elle réécrit l'historique du
> dépôt `Tomi-Tom/Rythmotom` et exige un `push --force`. Un exécutant qui arrive
> ici s'arrête, montre cette section à Tom, et attend.

**Ce qui rend la manœuvre facile ici :** `_local/` n'a été introduit que par
**un seul commit**, `236d319` (« Verse les cartes du répertoire personnel au
dépôt »), et il ne reste que **deux commits après lui** :

```
532835f  Renvoie vers ToMaiMai depuis le pied de page
6e2e996  Apparie le fichier apporté à sa carte, sans publier la musique
236d319  Verse les cartes du répertoire personnel au dépôt     ← ici
7f78424  Remet le jeu en ligne, et dit ce qui y monte
```

Sur 19 commits au total. `git filter-repo` reste la bonne façon de faire : il
est le seul outil qui nettoie **aussi** les objets, les reflogs et les
références de remplacement, et un `rebase -i` laisserait les blobs dans le
dépôt.

**Fichiers :** aucun fichier du dépôt de travail n'est modifié. Le `.git/` l'est.

- [ ] **Étape 1 : vérifier que la sauvegarde de la tâche A1 existe et se relit**
  ```bash
  ls -lh ~/Sauvegardes/rythmotom/
  tar tzf ~/Sauvegardes/rythmotom/_local-*.tar.gz | wc -l
  ```
  Attendu : `430`. **Ne pas continuer sans cette ligne.**

- [ ] **Étape 2 : cloner le dépôt à côté, comme filet**
  Une réécriture d'historique se rate une fois dans une vie ; le filet coûte
  quinze secondes.
  ```bash
  cd ~/Sauvegardes/rythmotom
  git clone --mirror git@github.com:Tomi-Tom/Rythmotom.git Rythmotom-avant.git
  du -sh Rythmotom-avant.git
  ```
  Attendu : environ 65 Mo.

- [ ] **Étape 3 : installer `git-filter-repo`**
  Il n'est pas présent sur cette machine (`git filter-repo --version` répond
  `'filter-repo' is not a git command`).
  ```bash
  brew install git-filter-repo
  git filter-repo --version
  ```
  Attendu : un numéro de version (`git-filter-repo 2.47.0` ou plus récent).
  Sans Homebrew : `pipx install git-filter-repo`, ou télécharger le script
  unique depuis <https://github.com/newren/git-filter-repo> et le poser dans le
  `PATH`.

- [ ] **Étape 4 : la réécriture**
  `git filter-repo` refuse de travailler sur un dépôt qui a un `origin` et des
  modifications non commitées — c'est une sécurité, pas un obstacle. Vérifier
  d'abord que l'arbre est propre :
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/Rythmotom"
  git status --short
  ```
  Attendu : **rien** (la tâche A1 est commitée).
  Puis :
  ```bash
  git filter-repo --invert-paths --path _local/ --path _AUDIO/ --force
  ```
  `--path _AUDIO/` est là par précaution : l'historique n'en contient rien
  aujourd'hui (vérifié), et cette ligne fait que ce sera encore vrai demain.
  `--force` est exigé parce que le dépôt n'est pas un clone frais.
  Attendu en sortie : `Parsed 19 commits`, puis `Completed successfully`.

- [ ] **Étape 5 : vérifier que c'est parti**
  ```bash
  git log --all --format=%H --name-only -- _local/ _AUDIO/ | grep -c "^_" || echo "0 chemin interdit"
  git count-objects -vH | grep size-pack
  node scripts/verifier-purete-depot.mjs; echo "code = $?"
  ```
  Attendu : `0 chemin interdit`, un `size-pack` retombé sous 50 Mo, et
  `code = 0` avec les quatre `✓`.
  Vérifier aussi que le travail est intact :
  ```bash
  git log --oneline | head -4
  ls packages/client/src | head
  npm ci && npm run check
  ```
  Attendu : les mêmes quatre titres de commit qu'avant (les empreintes, elles,
  ont changé), et un `check` vert.

- [ ] **Étape 6 : remettre le `remote`, que `filter-repo` a retiré**
  ```bash
  git remote -v            # attendu : vide
  git remote add origin git@github.com:Tomi-Tom/Rythmotom.git
  git remote -v
  ```

- [ ] **Étape 7 : le push forcé**
  ```bash
  git push --force-with-lease origin main
  ```
  `--force-with-lease` plutôt que `--force` : il refuse si quelqu'un a poussé
  entre-temps. Ici il n'y a personne d'autre, mais l'habitude est bonne.
  Attendu : `+ <ancien>...<nouveau> main -> main (forced update)`.

- [ ] **Étape 8 : faire oublier les anciens objets à GitHub**
  Un `push --force` laisse les objets orphelins atteignables par leur empreinte
  pendant un temps indéterminé. Deux gestes :
  1. dans les réglages du dépôt, ouvrir un ticket au support GitHub pour
     demander un `gc` — ou, plus simple sur un dépôt privé de dix-neuf commits :
  2. supprimer et recréer le dépôt distant, puis repousser.
  ```bash
  gh repo view Tomi-Tom/Rythmotom --json isPrivate,visibility
  # -> {"isPrivate":true,"visibility":"PRIVATE"} : le dépôt est privé, la
  #    fenêtre d'exposition est nulle. Le gc suffit, la recréation est
  #    facultative.
  ```
  **Décision à prendre par Tom**, notée dans « Questions pour Tom ».

- [ ] **Étape 9 : vérifier que Vercel n'a rien perdu**
  ```bash
  curl -sI -o /dev/null -w "%{http_code}\n" https://rythmotom.tombp.fr/
  ```
  Attendu : `200`. Un `push --force` déclenche un redéploiement ; si le site
  répond 404 ou 500, ouvrir les journaux de build Vercel avant toute autre
  chose.

- [ ] **Étape 10 : ranger le filet**
  Garder `~/Sauvegardes/rythmotom/Rythmotom-avant.git` et l'archive au moins
  une semaine. Les supprimer ensuite : un miroir de l'historique qu'on vient de
  nettoyer, gardé pour toujours, annule le nettoyage.

### Tâche A3 : `GAMES.md` dit la vérité sur Rafalotom

**Ce qui est constaté :**

```bash
curl -sI -o /dev/null -w "%{http_code}\n" https://rafalotom.tombp.fr/
# -> 200
gh repo view Tomi-Tom/Rafalotom --json visibility,url
# -> {"visibility":"PRIVATE","url":"https://github.com/Tomi-Tom/Rafalotom"}
```

Le jeu est en ligne, le dépôt existe, et `hub/src/data/games.ts` le sait déjà
(`url: 'https://rafalotom.tombp.fr'`, `repo: 'Tomi-Tom/Rafalotom'`,
`status: 'wip'`, avec un commentaire qui explique que « en ligne » et « en
chantier » ne s'excluent pas). Seul `GAMES.md:31` porte encore deux tirets.

**Fichiers :**
- Modifier : `GAMES.md:31`

- [x] **Étape 1 : corriger la ligne**
  Remplacer :
  ```markdown
  | TBP-009 | **Rafalotom**, run and gun solo en navigateur | 🟡 en chantier | `Rafalotom/` | — | — |
  ```
  par :
  ```markdown
  | TBP-009 | **Rafalotom**, run and gun solo en navigateur | 🟡 en chantier | `Rafalotom/` | https://rafalotom.tombp.fr | [Tomi-Tom/Rafalotom](https://github.com/Tomi-Tom/Rafalotom) |
  ```

- [x] **Étape 2 : ajouter la phrase qui explique le statut**
  Après le tableau des statuts (`GAMES.md`, sous la ligne « Statuts : 🟢
  jouable · … »), ajouter :
  ```markdown
  **« En chantier » et « en ligne » ne s'excluent pas.** Rafalotom est publié
  sur son sous-domaine alors que le statut le dit prototype : c'est le seul
  moyen d'obtenir des retours sur un prototype vertical. Le statut dit dans quel
  état il est, l'adresse permet d'y aller voir. `hub/src/data/games.ts` porte le
  même choix, commenté au même endroit.
  ```

- [x] **Étape 3 : vérifier la cohérence des deux registres**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games"
  grep -c "rafalotom.tombp.fr" GAMES.md hub/src/data/games.ts
  ```
  Attendu : `GAMES.md:1` et `hub/src/data/games.ts:1`.

- [x] **Étape 4 : commit**
  ```bash
  git add GAMES.md
  git commit -m "Dit que Rafalotom est en ligne, parce qu'il l'est

  L'inventaire portait deux tirets là où le hub, lui, avait déjà l'adresse et le
  dépôt. Un registre qui contredit la source de vérité qu'il prétend refléter est
  pire qu'un registre vide."
  ```

---

## Partie B — le paquet `@tombp/arcade`

### Ce que le paquet doit couvrir, relevé sur les jeux réels

Avant d'écrire une ligne, le relevé qui fixe l'API. Les onze jeux ramènent tous
au hub — c'est vérifié — mais par **neuf implémentations** :

| Jeu | Fichier | Ce qu'il fait |
|---|---|---|
| Tartopom | `Tartopom/packages/client/src/composants/LienHub.tsx` | `<a class="lien-hub" href="https://arcade.tombp.fr">` · glyphe `←` · libellé « L'arcade » · prop `discret` qui joue sur l'`opacity` |
| Bataillotom | `Bataillotom/packages/client/src/components/BackToHub.tsx` | `<a class="hub">` · pastille `<span class="hub__dot">` · libellé « Arcade » · prop `className` |
| Yamstom | `Yamstom/packages/client/src/components/BackToHub.tsx` | `<a>` en classes Tailwind · glyphe `←` · libellé « Arcade » · `min-h-11` (44 px) · couleurs par `color-mix` sur les variables du jeu |
| Wolfenstom | `Wolfenstom3D/index.html` | un `<a class="hub-link">` en HTML brut |
| Rafalotom | `Rafalotom/packages/client/src/App.tsx` + `composants/Pause.tsx` | un pied de page, et une entrée dans la pause |
| Belotom · Lutom · MastomMind · Motustom · Puzzlotom · Rythmotom | `…/components/BackToHub.tsx` | six variantes du même |

Trois symboles (`◆`, `←`, une pastille), deux libellés, des tailles de 26 à
44 px, et **aucune des onze n'emporte l'identifiant `TBP-0xx` dans l'URL** :
toutes rouvrent le hub sur sa première cartouche, après 2 182 ms de cérémonie.
C'est exactement ce que `<LienArcade id />` remplace.

Trois enseignements du relevé, qui deviennent des contraintes de l'API :

1. **La prop `className` est indispensable.** Bataillotom et Yamstom la passent
   déjà ; sans elle, un jeu ne peut pas poser le lien dans sa mise en page.
2. **Le composant n'impose aucune couleur.** Yamstom le teinte avec
   `var(--paper-mine)` et `var(--ink-mid)`, qui sont ses variables à lui. Le
   paquet expose donc quatre variables (`--arcade-encre`, `--arcade-fond`,
   `--arcade-trait`, `--arcade-accent`) que chaque jeu redéfinit, et n'écrit
   jamais un hex en dur. On reconnaît le meuble, pas la couleur.
3. **Le plancher des 44 px est déjà su et déjà raté.** Le commentaire de Yamstom
   le dit en toutes lettres (« Discret ne veut pas dire minuscule : 30 px de
   haut, c'est un lien qu'on rate au pouce »). Le paquet le porte dans sa
   feuille de style, pas dans la consigne — `docs/mobile.md`, loi 2.

Côté son, le hub a déjà tout ce qu'il faut, éparpillé en trois modules :

- `hub/src/audio/moteur.ts:29` — `CLE_STOCKAGE = 'tombp.arcade.volume'`, un
  volume 0–1, courbe en puissance 1,5, lecture entourée d'un `try` parce que le
  stockage **jette** en navigation privée ;
- `hub/src/lib/audio.ts:22` — `CLE_COUPURE = 'tombp.arcade.coupure'`, un booléen
  distinct pour les bruitages, et la fonderie `tone()` (ligne 73) qui sert de
  modèle au synthétiseur du paquet ;
- `hub/src/components/VolumeBar.tsx:67-97` — la pastille à quatre barres
  d'égaliseur, autonome, qui pose elle-même l'amorce sur le premier geste avec
  `capture: true` et **rien d'asynchrone** avant `deverrouiller()` : sur iOS
  Safari, une continuation `await` perd le jeton du geste et le déblocage échoue
  en silence. Ce détail-là ne se réinvente pas, il se déménage.

La synthèse demande **une seule clé, `tombp.volume`**. On la prend, et on migre
les deux anciennes en une fois (tâche B4).

### Tâche B1 : le squelette du paquet

**Fichiers :**
- Modifier : `hub/package.json`
- Créer : `hub/packages/arcade/package.json`
- Créer : `hub/packages/arcade/tsconfig.json` et `tsconfig.build.json`
- Créer : `hub/packages/arcade/src/index.ts`

- [x] **Étape 1 : déclarer l'espace de travail**
  Dans `hub/package.json`, après `"type": "module",` :
  ```json
  "workspaces": ["packages/*"],
  ```

- [x] **Étape 2 : le `package.json` du paquet**
  Créer `hub/packages/arcade/package.json` :
  ```json
  {
    "name": "@tombp/arcade",
    "version": "0.1.0",
    "type": "module",
    "description": "Le cadre commun de la collection : lien retour, son, dos de boîte, écran de fin, rideau.",
    "license": "MIT",
    "author": "Tom Bariteau-Peter",
    "repository": {
      "type": "git",
      "url": "git+https://github.com/Tomi-Tom/hub-mini-games.git",
      "directory": "packages/arcade"
    },
    "sideEffects": ["*.css"],
    "exports": {
      ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
      "./arcade.css": "./dist/arcade.css",
      "./test": { "types": "./dist/test/config.d.ts", "default": "./dist/test/config.js" },
      "./test/setup": "./dist/test/setup.js"
    },
    "files": ["dist"],
    "scripts": {
      "build": "tsc -p tsconfig.build.json && cp src/arcade.css dist/arcade.css",
      "typecheck": "tsc --noEmit",
      "test": "vitest run",
      "prepare": "npm run build"
    },
    "peerDependencies": { "react": ">=18", "react-dom": ">=18" },
    "devDependencies": {
      "@testing-library/jest-dom": "^6.6.3",
      "@testing-library/react": "^16.1.0",
      "@testing-library/user-event": "^14.5.2",
      "@types/react": "^19.0.8",
      "@types/react-dom": "^19.0.3",
      "jsdom": "^26.0.0",
      "react": "^19.0.0",
      "react-dom": "^19.0.0",
      "typescript": "^5.7.3",
      "vitest": "^3.0.5"
    },
    "engines": { "node": ">=20" }
  }
  ```
  `peerDependencies: ">=18"` et non `^19` : les onze jeux n'ont pas tous la même
  version de React, et le paquet n'emploie aucune API postérieure à 18.

- [x] **Étape 3 : les deux `tsconfig`**
  `hub/packages/arcade/tsconfig.json` — le socle strict du hub, recopié :
  ```json
  {
    "compilerOptions": {
      "target": "ES2022",
      "lib": ["ES2022", "DOM", "DOM.Iterable"],
      "module": "ESNext",
      "moduleResolution": "bundler",
      "jsx": "react-jsx",
      "strict": true,
      "noUnusedLocals": true,
      "noUnusedParameters": true,
      "noFallthroughCasesInSwitch": true,
      "noEmit": true,
      "skipLibCheck": true,
      "isolatedModules": true,
      "verbatimModuleSyntax": true,
      "types": ["vitest/globals"]
    },
    "include": ["src"]
  }
  ```
  `hub/packages/arcade/tsconfig.build.json` — celui qui émet :
  ```json
  {
    "extends": "./tsconfig.json",
    "compilerOptions": {
      "noEmit": false,
      "declaration": true,
      "declarationMap": true,
      "sourceMap": true,
      "outDir": "dist",
      "verbatimModuleSyntax": false
    },
    "exclude": ["src/**/*.test.ts", "src/**/*.test.tsx"]
  }
  ```

- [x] **Étape 4 : le point d'entrée, vide pour l'instant**
  `hub/packages/arcade/src/index.ts` :
  ```ts
  /**
   * `@tombp/arcade` — le cadre commun de la collection.
   *
   * Le contrat tient en une phrase : **le cadre est commun, l'intérieur est
   * libre.** Même gabarit d'accueil, même retour, même son, même transition,
   * même fin, même signature — et chaque jeu garde sa matière, sa palette et son
   * vocabulaire.
   *
   * Aucun composant d'ici n'écrit une couleur en dur : tous passent par les
   * quatre variables déclarées dans `arcade.css`, que le jeu redéfinit.
   */

  export {}
  ```

- [x] **Étape 5 : installer et vérifier**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  npm install
  ls -l node_modules/@tombp/arcade
  npm run typecheck -w @tombp/arcade
  ```
  Attendu : `node_modules/@tombp/arcade` est un lien symbolique vers
  `../../packages/arcade`, et le typecheck sort sans erreur.

- [x] **Étape 6 : commit**
  ```bash
  git add packages/arcade package.json package-lock.json
  git commit -m "Ouvre le paquet qui portera le cadre commun des onze jeux

  Onze jeux ramènent au hub par neuf implémentations d'un même lien. Le paquet
  vit ici parce que le hub est déjà le seul endroit qui connaisse les onze
  fiches ; la façon dont les jeux le consomment est décidée en B12."
  ```

### Tâche B2 : le socle de test de rendu, réutilisable

C'est la tâche qui débloque les onze plans suivants : douze rapports sur douze
disent « le moteur est pur, testé, juste » puis « la traduction état → affichage
n'est testée par rien ». Le socle s'écrit **une fois, ici**.

**Fichiers :**
- Créer : `hub/packages/arcade/src/test/setup.ts`
- Créer : `hub/packages/arcade/src/test/config.ts`
- Créer : `hub/packages/arcade/vitest.config.ts`
- Test : `hub/packages/arcade/src/test/socle.test.tsx`

- [x] **Étape 1 : écrire le test qui échoue**
  `hub/packages/arcade/src/test/socle.test.tsx` :
  ```tsx
  import { describe, expect, it } from 'vitest'
  import { render, screen } from '@testing-library/react'

  /**
   * Le socle se teste lui-même : si ces quatre assertions passent, un jeu qui
   * reprend `configVitestRendu()` peut monter un écran et l'interroger.
   */
  describe('le socle de test de rendu', () => {
    it('monte un composant et le retrouve par son rôle', () => {
      render(<button type="button">JOUER</button>)
      expect(screen.getByRole('button', { name: 'JOUER' })).toBeTruthy()
    })

    it('donne un matchMedia, que tout composant respectant le mouvement réduit appelle', () => {
      expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false)
    })

    it('donne un AudioContext en doublure, qui compte au lieu de sonner', () => {
      const ac = new AudioContext()
      expect(ac.createOscillator()).toBeTruthy()
      expect(ac.state).toBe('running')
    })

    it('donne un localStorage qui repart vide à chaque fichier', () => {
      expect(window.localStorage.getItem('tombp.volume')).toBe(null)
    })
  })
  ```

- [x] **Étape 2 : le lancer et vérifier qu'il échoue**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  npm test -w @tombp/arcade
  ```
  Attendu : ÉCHEC — `Cannot find package '@testing-library/react'`, ou
  `document is not defined` selon ce qui manque en premier.

- [x] **Étape 3 : la mise en scène commune**
  `hub/packages/arcade/src/test/setup.ts` :
  ```ts
  /**
   * La mise en scène commune aux tests de rendu de la collection.
   *
   * Trois doublures, une seule raison pour les trois : jsdom n'implémente ni
   * `matchMedia`, ni `AudioContext`, ni le nettoyage entre deux fichiers. Sans
   * elles, un composant qui respecte le mouvement réduit ou qui joue un bruitage
   * fait tomber le test sur une erreur qui n'a rien à voir avec ce qu'on teste —
   * et l'on passe une heure à chercher un défaut qui n'existe pas.
   */

  import '@testing-library/jest-dom/vitest'
  import { cleanup } from '@testing-library/react'
  import { afterEach, beforeEach, vi } from 'vitest'

  if (!window.matchMedia) {
    window.matchMedia = (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList
  }

  /**
   * Une doublure d'`AudioContext` qui **compte au lieu de sonner**.
   *
   * `nœudsCrees` est public parce que c'est la seule chose qu'un test de son
   * peut honnêtement affirmer : qu'un son a été *demandé*. Ce qu'il donne à
   * entendre se règle à l'oreille, pas dans un `expect`.
   */
  export class ContexteAudioFactice {
    static nœudsCrees = 0
    state: AudioContextState = 'running'
    currentTime = 0
    destination = {} as AudioDestinationNode

    private nœud() {
      ContexteAudioFactice.nœudsCrees += 1
      const param = {
        value: 0,
        setValueAtTime: () => param,
        linearRampToValueAtTime: () => param,
        exponentialRampToValueAtTime: () => param,
        setTargetAtTime: () => param,
        cancelScheduledValues: () => param,
      }
      return {
        connect: (suite: unknown) => suite,
        disconnect: () => {},
        start: () => {},
        stop: () => {},
        gain: param,
        frequency: param,
        Q: param,
        type: 'square',
      }
    }

    createOscillator() { return this.nœud() as unknown as OscillatorNode }
    createGain() { return this.nœud() as unknown as GainNode }
    createBiquadFilter() { return this.nœud() as unknown as BiquadFilterNode }
    createBufferSource() { return this.nœud() as unknown as AudioBufferSourceNode }
    resume() { this.state = 'running'; return Promise.resolve() }
    suspend() { this.state = 'suspended'; return Promise.resolve() }
    close() { this.state = 'closed'; return Promise.resolve() }
  }

  vi.stubGlobal('AudioContext', ContexteAudioFactice)

  beforeEach(() => {
    ContexteAudioFactice.nœudsCrees = 0
    // Un réglage de son laissé par le fichier précédent rendrait le suivant
    // muet, et l'échec parlerait d'autre chose que du défaut réel.
    window.localStorage.clear()
  })

  afterEach(cleanup)
  ```

- [x] **Étape 4 : la configuration que les jeux réutilisent**
  `hub/packages/arcade/src/test/config.ts` :
  ```ts
  import { fileURLToPath } from 'node:url'
  import type { UserConfig } from 'vitest/config'

  /**
   * La configuration de test de rendu de la maison, en trois lignes chez
   * l'appelant :
   *
   *     import { defineConfig } from 'vitest/config'
   *     import { configVitestRendu } from '@tombp/arcade/test'
   *     export default defineConfig(configVitestRendu())
   *
   * Elle ne fait que trois choses, et c'est exprès : jsdom, la mise en scène
   * commune, et `globals` pour que les tests déjà écrits sans importer
   * `describe` continuent de passer. Tout le reste appartient au jeu.
   */
  export function configVitestRendu(sur: UserConfig = {}): UserConfig {
    const notre = fileURLToPath(new URL('./setup.js', import.meta.url))
    const siens = sur.test?.setupFiles
    const listeSiens = siens === undefined ? [] : Array.isArray(siens) ? siens : [siens]

    return {
      ...sur,
      test: {
        environment: 'jsdom',
        globals: true,
        ...sur.test,
        // Après l'étalement, sinon un jeu qui déclare ses propres `setupFiles`
        // effacerait les nôtres sans s'en apercevoir.
        setupFiles: [notre, ...listeSiens],
      },
    }
  }
  ```

- [x] **Étape 5 : la config du paquet lui-même**
  `hub/packages/arcade/vitest.config.ts` :
  ```ts
  import { defineConfig } from 'vitest/config'

  /* Le paquet ne peut pas se consommer par son propre nom avant d'être
     construit : il pointe donc sur la source. Les jeux, eux, passent par
     `@tombp/arcade/test`. */
  export default defineConfig({
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
    },
  })
  ```

- [x] **Étape 6 : lancer, vérifier que ça passe**
  ```bash
  npm install
  npm test -w @tombp/arcade
  ```
  Attendu : `Test Files 1 passed (1)`, `Tests 4 passed (4)`.

- [x] **Étape 7 : commit**
  ```bash
  git add packages/arcade package.json package-lock.json
  git commit -m "Pose le socle de test de rendu, une fois pour les onze jeux

  Douze rapports d'audit disent la même phrase : le moteur est testé, la
  traduction état → affichage ne l'est par rien. Les P0 de Motustom, Puzzlotom,
  Bataillotom et Tartopom vivaient tous là, invisibles depuis des suites de deux
  cents à six cent quatre-vingts tests verts. Le socle s'écrit ici pour que
  personne ne le réécrive onze fois."
  ```

### Tâche B3 : le catalogue devient la source unique

Aujourd'hui `hub/src/data/games.ts` est la vérité du hub, et chaque jeu réécrit
son pitch de son côté. La synthèse veut l'inverse : « le pitch de `games.ts`
devient la source unique, et le hub cesse de pouvoir mentir sur le jeu. » Pour
cela le catalogue doit vivre dans le paquet.

**Fichiers :**
- Créer : `hub/packages/arcade/src/fiches.ts` (déplacement des 314 lignes de
  `hub/src/data/games.ts`)
- Test : `hub/packages/arcade/src/fiches.test.ts`
- Modifier : `hub/src/data/games.ts` (devient un ré-export de deux lignes)
- Modifier : `hub/packages/arcade/src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  `hub/packages/arcade/src/fiches.test.ts` :
  ```ts
  import { describe, expect, it } from 'vitest'
  import { FICHES, fiche, type Fiche } from './fiches'

  /**
   * L'intégrité du catalogue, que rien ne gardait — le P2 « rien ne garde
   * l'intégrité de games.ts » du rapport du hub, alors que `GAMES.md` prévient
   * en toutes lettres : « quand un jeu bouge, il faut mettre à jour les deux ».
   */
  describe('le catalogue', () => {
    it('compte onze fiches, toutes numérotées TBP-0xx et sans doublon', () => {
      expect(FICHES).toHaveLength(11)
      const ids = FICHES.map((f) => f.id)
      expect(new Set(ids).size).toBe(11)
      for (const id of ids) expect(id).toMatch(/^TBP-0\d{2}$/)
    })

    it('donne à chaque fiche une palette complète', () => {
      for (const f of FICHES) {
        for (const role of ['ink', 'base', 'glow', 'accent'] as const) {
          expect(f.palette[role], `${f.id}.palette.${role}`).toMatch(/^#[0-9a-f]{3,8}$/i)
        }
        if (f.palette.shell !== undefined) {
          expect(f.palette.shell, `${f.id}.palette.shell`).toMatch(/^#[0-9a-f]{3,8}$/i)
        }
      }
    })

    it("n'annonce jouable qu'un jeu qui a une adresse", () => {
      for (const f of FICHES) {
        if (f.status === 'live') expect(f.url, f.id).toBeTruthy()
        if (f.status === 'locked') expect(f.url, f.id).toBeNull()
      }
    })

    it('donne à chaque fiche un pitch, un genre, des joueurs et une année', () => {
      for (const f of FICHES) {
        expect(f.blurb.length, f.id).toBeGreaterThan(40)
        expect(f.genre, f.id).toBeTruthy()
        expect(f.players, f.id).toBeTruthy()
        expect(f.year, f.id).toMatch(/^\d{4}$/)
      }
    })

    it('se retrouve par identifiant, et jette sur un identifiant inconnu', () => {
      const t: Fiche = fiche('TBP-011')
      expect(t.title).toBe('TARTOPOM')
      expect(() => fiche('TBP-999')).toThrow(/TBP-999/)
    })
  })
  ```

- [x] **Étape 2 : le lancer et vérifier qu'il échoue**
  ```bash
  npm test -w @tombp/arcade -- fiches
  ```
  Attendu : ÉCHEC — `Failed to resolve import "./fiches"`.

- [x] **Étape 3 : déplacer le catalogue**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  git mv src/data/games.ts packages/arcade/src/fiches.ts
  ```
  Puis, dans `packages/arcade/src/fiches.ts` :
  - `export interface Game` → `export interface Fiche`, et juste dessous :
    ```ts
    /**
     * L'ancien nom, gardé parce que le hub l'emploie dans une vingtaine
     * d'endroits et qu'un renommage de plus ne dirait rien de nouveau. Les jeux,
     * eux, écrivent `Fiche`.
     */
    export type Game = Fiche
    ```
  - `export const GAMES: Game[]` → `export const FICHES: readonly Fiche[]`, avec
    `export const GAMES = FICHES` sous le tableau ;
  - `export type GameStatus` → `export type Statut`, avec
    `export type GameStatus = Statut` ;
  - ajouter à la fin du fichier :
    ```ts
    /**
     * La fiche d'un jeu, par son identifiant.
     *
     * Elle jette plutôt que de rendre `undefined` : un jeu qui se trompe de
     * numéro doit tomber au premier rendu de son accueil, pas afficher un dos de
     * boîte vide en production.
     */
    export function fiche(id: string): Fiche {
      const trouvee = FICHES.find((f) => f.id === id)
      if (!trouvee) {
        throw new Error(
          `@tombp/arcade : aucune fiche pour « ${id} ». Connus : ${FICHES.map((f) => f.id).join(', ')}`,
        )
      }
      return trouvee
    }
    ```

- [x] **Étape 4 : le hub le ré-exporte**
  Recréer `hub/src/data/games.ts`, deux lignes :
  ```ts
  /* Le catalogue a déménagé dans `@tombp/arcade` : c'est lui que les onze jeux
     lisent pour remplir leur dos de boîte, et une source unique n'a de sens que
     si elle est vraiment unique. Ce fichier ne survit que pour épargner une
     vingtaine d'imports au hub. */
  export * from '@tombp/arcade'
  ```

- [x] **Étape 5 : exposer depuis le point d'entrée**
  Dans `hub/packages/arcade/src/index.ts`, remplacer `export {}` par :
  ```ts
  export { FICHES, GAMES, fiche } from './fiches'
  export type { Fiche, Game, Statut, GameStatus } from './fiches'
  ```

- [x] **Étape 6 : lancer, vérifier que tout passe**
  ```bash
  npm test -w @tombp/arcade -- fiches
  npm run typecheck
  npm test
  ```
  Attendu : `Tests 5 passed`, typecheck sans erreur, et **les 31 tests existants
  du hub toujours verts**.

- [x] **Étape 7 : commit**
  ```bash
  git add -A
  git commit -m "Fait du catalogue la source unique, et la garde par des tests

  Le pitch des onze jeux vivait ici et se réécrivait à la main dans chaque jeu :
  le hub pouvait donc mentir sur le jeu sans que rien ne le dise. Le catalogue
  passe dans le paquet, les jeux le liront, et cinq tests affirment ce que
  personne n'affirmait — palettes complètes, adresse cohérente avec le statut,
  identifiants sans doublon."
  ```

### Tâche B4 : `useVolume()` et la clé unique `tombp.volume`

**Fichiers :**
- Créer : `hub/packages/arcade/src/volume.ts`
- Test : `hub/packages/arcade/src/volume.test.ts`
- Modifier : `hub/packages/arcade/src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  `hub/packages/arcade/src/volume.test.ts` :
  ```ts
  import { act, renderHook } from '@testing-library/react'
  import { describe, expect, it } from 'vitest'
  import { CLE_VOLUME, VOLUME_DEFAUT, lireVolume, useVolume } from './volume'

  describe('le réglage de son partagé', () => {
    it("démarre bas, parce qu'on vient jouer et pas écouter", () => {
      expect(lireVolume()).toBe(VOLUME_DEFAUT)
      expect(VOLUME_DEFAUT).toBeLessThanOrEqual(0.5)
    })

    it('retient le réglage sous une seule clé, partagée par le hub et les jeux', () => {
      const { result } = renderHook(() => useVolume())
      act(() => result.current.regler(0.8))
      expect(window.localStorage.getItem(CLE_VOLUME)).toBe('0.800')
      expect(result.current.volume).toBe(0.8)
      expect(result.current.coupe).toBe(false)
    })

    it('coupe, puis rétablit le dernier volume non nul', () => {
      const { result } = renderHook(() => useVolume())
      act(() => result.current.regler(0.7))
      act(() => result.current.basculer())
      expect(result.current.volume).toBe(0)
      expect(result.current.coupe).toBe(true)
      act(() => result.current.basculer())
      expect(result.current.volume).toBe(0.7)
    })

    it('reprend les deux anciennes clés du hub, la coupure l\'emportant', () => {
      window.localStorage.setItem('tombp.arcade.volume', '0.620')
      expect(lireVolume()).toBeCloseTo(0.62, 3)
      window.localStorage.clear()
      window.localStorage.setItem('tombp.arcade.coupure', '1')
      expect(lireVolume()).toBe(0)
    })

    it('prévient les autres composants du même onglet', () => {
      const a = renderHook(() => useVolume())
      const b = renderHook(() => useVolume())
      act(() => a.result.current.regler(0.25))
      expect(b.result.current.volume).toBe(0.25)
    })

    it('ne casse pas quand le stockage jette', () => {
      const vrai = window.localStorage.getItem
      window.localStorage.getItem = () => {
        throw new Error('navigation privée')
      }
      expect(lireVolume()).toBe(VOLUME_DEFAUT)
      window.localStorage.getItem = vrai
    })
  })
  ```

- [x] **Étape 2 : le lancer et vérifier qu'il échoue**
  ```bash
  npm test -w @tombp/arcade -- volume
  ```
  Attendu : ÉCHEC — `Failed to resolve import "./volume"`.

- [x] **Étape 3 : l'implémentation**
  `hub/packages/arcade/src/volume.ts` :
  ```ts
  import { useCallback, useEffect, useRef, useState } from 'react'

  /**
   * Le réglage de son de toute la collection, sous **une seule clé**.
   *
   * Le hub en portait deux — `tombp.arcade.volume` pour la musique,
   * `tombp.arcade.coupure` pour les bruitages — et aucun jeu n'en portait. Deux
   * réglages pour une même question (« est-ce que ça a le droit de faire du
   * bruit ? ») donnent deux boutons qui se contredisent dès qu'on les met côte à
   * côte, ce qui est exactement ce que le cadre commun vient faire.
   *
   * La valeur est un nombre entre 0 et 1, et **zéro veut dire coupé** : pas de
   * booléen à côté, parce qu'un booléen à côté d'un nombre finit toujours par le
   * démentir.
   */

  export const CLE_VOLUME = 'tombp.volume'

  /** Les deux clés du hub d'avant, reprises une fois puis oubliées. */
  const ANCIENNE_VOLUME = 'tombp.arcade.volume'
  const ANCIENNE_COUPURE = 'tombp.arcade.coupure'

  /** Bas à dessein : on vient jouer, pas écouter. */
  export const VOLUME_DEFAUT = 0.35

  function borner(v: number): number {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0
  }

  /**
   * Lit le réglage.
   *
   * Le stockage est entouré parce qu'il **jette** en navigation privée sur
   * certains navigateurs. Un jeu qui refuserait de s'afficher parce qu'il n'a
   * pas pu lire une préférence de son serait un très mauvais échange.
   */
  export function lireVolume(): number {
    try {
      const brut = globalThis.localStorage?.getItem(CLE_VOLUME)
      if (brut !== null && brut !== undefined) {
        const v = Number.parseFloat(brut)
        return Number.isFinite(v) ? borner(v) : VOLUME_DEFAUT
      }

      // La migration n'a lieu qu'une fois : elle écrit la nouvelle clé au
      // passage. La coupure l'emporte sur le volume — quelqu'un qui avait coupé
      // le son ne doit pas retrouver de la musique en revenant.
      if (globalThis.localStorage?.getItem(ANCIENNE_COUPURE) === '1') {
        ecrireVolume(0)
        return 0
      }
      const ancien = globalThis.localStorage?.getItem(ANCIENNE_VOLUME)
      if (ancien !== null && ancien !== undefined) {
        const v = borner(Number.parseFloat(ancien))
        ecrireVolume(v)
        return v
      }
    } catch {
      return VOLUME_DEFAUT
    }
    return VOLUME_DEFAUT
  }

  export function ecrireVolume(v: number): void {
    try {
      globalThis.localStorage?.setItem(CLE_VOLUME, borner(v).toFixed(3))
    } catch {
      /* tant pis : le réglage vaudra pour cette visite, et c'est tout ce que
         l'utilisateur a demandé à l'instant. */
    }
  }

  /**
   * Les abonnés du même onglet.
   *
   * L'évènement `storage` ne se déclenche que dans les *autres* onglets : sans
   * ce registre, un jeu qui affiche deux fois le bouton de son — l'accueil et la
   * pause — les verrait diverger.
   */
  const abonnes = new Set<(v: number) => void>()

  export interface ReglageSon {
    /** Entre 0 et 1. Zéro veut dire coupé. */
    volume: number
    coupe: boolean
    regler: (v: number) => void
    /** Coupe, ou rétablit le dernier volume non nul. */
    basculer: () => void
  }

  export function useVolume(): ReglageSon {
    const [volume, setVolume] = useState(lireVolume)
    const dernierNonNul = useRef(volume > 0 ? volume : VOLUME_DEFAUT)

    useEffect(() => {
      const surAbonne = (v: number) => setVolume(v)
      abonnes.add(surAbonne)

      const surStockage = (e: StorageEvent) => {
        if (e.key === CLE_VOLUME) setVolume(lireVolume())
      }
      window.addEventListener('storage', surStockage)

      return () => {
        abonnes.delete(surAbonne)
        window.removeEventListener('storage', surStockage)
      }
    }, [])

    const regler = useCallback((v: number) => {
      const borne = borner(v)
      if (borne > 0) dernierNonNul.current = borne
      ecrireVolume(borne)
      for (const a of abonnes) a(borne)
    }, [])

    const basculer = useCallback(() => {
      regler(lireVolume() > 0 ? 0 : dernierNonNul.current || VOLUME_DEFAUT)
    }, [regler])

    return { volume, coupe: volume <= 0, regler, basculer }
  }
  ```

- [x] **Étape 4 : exposer et lancer**
  Dans `src/index.ts` :
  ```ts
  export { CLE_VOLUME, VOLUME_DEFAUT, lireVolume, ecrireVolume, useVolume } from './volume'
  export type { ReglageSon } from './volume'
  ```
  ```bash
  npm test -w @tombp/arcade -- volume
  ```
  Attendu : `Tests 6 passed (6)`.

- [x] **Étape 5 : commit**
  ```bash
  git add packages/arcade
  git commit -m "Donne au son une seule clé, partagée par le hub et les jeux

  Le hub en portait deux — une pour la musique, une pour les bruitages — et les
  onze jeux n'en portaient aucune. Couper le son au hub doit le couper dans le
  jeu : c'est une décision, pas un réglage de passage, et une décision se prend
  une fois. Les deux anciennes clés sont reprises au premier chargement."
  ```

### Tâche B5 : le synthétiseur de bruitages

Quatre sons, pas un de plus : `clic`, `claque`, `cloche`, `verdict`. C'est le
vocabulaire minimal du cadre — on navigue, on valide, on gagne, ça se termine —
et chaque jeu ajoute les siens par-dessus, sur le **même contexte**. Le modèle
est `Tartopom/packages/client/src/audio/bruitages.ts` et la fonderie `tone()` de
`hub/src/lib/audio.ts:73` : zéro fichier, zéro requête.

**Fichiers :**
- Créer : `hub/packages/arcade/src/bruitages.ts`
- Test : `hub/packages/arcade/src/bruitages.test.ts`
- Modifier : `hub/packages/arcade/src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  `hub/packages/arcade/src/bruitages.test.ts` :
  ```ts
  import { describe, expect, it } from 'vitest'
  import { ContexteAudioFactice } from './test/setup'
  import { bruitages, deverrouiller } from './bruitages'
  import { ecrireVolume } from './volume'

  /**
   * Ce qu'un test de bruitage peut honnêtement affirmer : qu'un son a été
   * *demandé*, et qu'il ne l'est pas quand le son est coupé.
   */
  describe('les quatre bruitages du cadre', () => {
    it("ne crée aucun nœud tant que rien n'a débloqué le contexte", () => {
      bruitages.clic()
      expect(ContexteAudioFactice.nœudsCrees).toBe(0)
    })

    it('crée des nœuds une fois le contexte débloqué', () => {
      deverrouiller()
      ContexteAudioFactice.nœudsCrees = 0
      bruitages.clic()
      expect(ContexteAudioFactice.nœudsCrees).toBeGreaterThan(0)
    })

    it('reste muet à volume nul, sans jeter', () => {
      ecrireVolume(0)
      deverrouiller()
      ContexteAudioFactice.nœudsCrees = 0
      bruitages.clic()
      bruitages.claque()
      bruitages.cloche()
      bruitages.verdict('gagne')
      expect(ContexteAudioFactice.nœudsCrees).toBe(0)
    })

    it('donne au verdict une couleur pour gagné et une pour perdu', () => {
      ecrireVolume(0.5)
      deverrouiller()
      ContexteAudioFactice.nœudsCrees = 0
      bruitages.verdict('gagne')
      const gagne = ContexteAudioFactice.nœudsCrees
      ContexteAudioFactice.nœudsCrees = 0
      bruitages.verdict('perdu')
      expect(gagne).toBeGreaterThan(0)
      expect(ContexteAudioFactice.nœudsCrees).toBeGreaterThan(0)
    })

    it("ne jette pas quand il n'y a pas d'AudioContext du tout", () => {
      const vrai = globalThis.AudioContext
      // @ts-expect-error on retire volontairement le constructeur
      delete globalThis.AudioContext
      expect(() => bruitages.clic()).not.toThrow()
      globalThis.AudioContext = vrai
    })
  })
  ```

- [x] **Étape 2 : le lancer et vérifier qu'il échoue**
  ```bash
  npm test -w @tombp/arcade -- bruitages
  ```
  Attendu : ÉCHEC — `Failed to resolve import "./bruitages"`.

- [x] **Étape 3 : l'implémentation**
  `hub/packages/arcade/src/bruitages.ts` :
  ```ts
  import { lireVolume } from './volume'

  /**
   * Les quatre bruitages du cadre commun, synthétisés — **zéro fichier, zéro
   * requête**.
   *
   * Quatre et pas plus, parce que quatre suffisent à dire ce que le cadre a à
   * dire : on navigue (`clic`), on valide un geste (`claque`), on gagne quelque
   * chose (`cloche`), la partie se termine (`verdict`). Tout le reste appartient
   * au jeu, qui ouvre son propre atelier sur le même contexte.
   *
   * Le contexte est partagé exprès : un onglet n'a droit qu'à un petit nombre
   * d'`AudioContext`, et en ouvrir un par module est le meilleur moyen de se
   * retrouver muet au sixième jeu de la collection.
   */

  let ctx: AudioContext | null = null
  let maitre: GainNode | null = null

  /** Le plafond du bus des bruitages, sous le volume de l'utilisateur. */
  const PLAFOND = 0.32

  type Constructeur = typeof AudioContext

  /**
   * Ouvre le contexte, ou le reprend s'il dort.
   *
   * **À appeler dans le gestionnaire d'un vrai geste, sans rien d'asynchrone
   * avant.** Sur iOS Safari, une continuation `await` entre l'évènement et cet
   * appel perd le jeton du geste et le déblocage échoue en silence : c'est la
   * leçon de `hub/src/components/VolumeBar.tsx:67-75`, et elle a été payée.
   */
  export function deverrouiller(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!ctx) {
      const Ctor: Constructeur | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: Constructeur }).webkitAudioContext
      if (!Ctor) return null
      ctx = new Ctor()
      maitre = ctx.createGain()
      maitre.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    if (maitre) maitre.gain.setTargetAtTime(PLAFOND * lireVolume(), ctx.currentTime, 0.02)
    return ctx
  }

  /** Le contexte partagé, pour un jeu qui veut y brancher son propre atelier. */
  export function contexte(): AudioContext | null {
    return ctx
  }

  /** Le bus sur lequel un jeu branche ses sons pour suivre le même volume. */
  export function bus(): GainNode | null {
    return maitre
  }

  interface Note {
    freq: number
    /** Fréquence d'arrivée du glissando, si on en veut un. */
    vers?: number
    duree?: number
    type?: OscillatorType
    gain?: number
    retard?: number
  }

  function note({ freq, vers, duree = 0.09, type = 'square', gain = 0.5, retard = 0 }: Note): void {
    if (!ctx || !maitre) return
    if (lireVolume() <= 0) return

    const t0 = ctx.currentTime + retard

    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (vers) osc.frequency.exponentialRampToValueAtTime(vers, t0 + duree)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.exponentialRampToValueAtTime(gain, t0 + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)

    // Un passe-bas doux : sans lui, le carré pique les oreilles au casque.
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 4200

    osc.connect(env).connect(lp).connect(maitre)
    osc.start(t0)
    osc.stop(t0 + duree + 0.05)
  }

  export type Verdict = 'gagne' | 'perdu' | 'neutre'

  export const bruitages = {
    /** On se déplace : un bip court et montant. */
    clic: () => note({ freq: 660, vers: 880, duree: 0.06, type: 'square', gain: 0.25 }),

    /** On valide, on pose, on tape : sec, grave, sans queue. */
    claque: () => {
      note({ freq: 180, vers: 90, duree: 0.07, type: 'square', gain: 0.3 })
      note({ freq: 90, vers: 55, duree: 0.11, type: 'sine', gain: 0.34, retard: 0.01 })
    },

    /** On gagne quelque chose : la quinte qui monte, brève. */
    cloche: () => {
      note({ freq: 880, duree: 0.09, type: 'triangle', gain: 0.26 })
      note({ freq: 1319, duree: 0.22, type: 'triangle', gain: 0.24, retard: 0.07 })
    },

    /**
     * La partie se termine. Trois couleurs, parce qu'un écran de fin qui sonne
     * pareil qu'on ait gagné ou perdu ne dit rien du tout.
     */
    verdict: (issue: Verdict = 'neutre') => {
      if (issue === 'gagne') {
        note({ freq: 523, duree: 0.1, type: 'square', gain: 0.28 })
        note({ freq: 784, duree: 0.1, type: 'square', gain: 0.26, retard: 0.09 })
        note({ freq: 1046, duree: 0.34, type: 'triangle', gain: 0.3, retard: 0.18 })
      } else if (issue === 'perdu') {
        note({ freq: 392, duree: 0.13, type: 'sawtooth', gain: 0.22 })
        note({ freq: 294, duree: 0.16, type: 'sawtooth', gain: 0.22, retard: 0.12 })
        note({ freq: 196, vers: 130, duree: 0.42, type: 'sine', gain: 0.26, retard: 0.26 })
      } else {
        note({ freq: 440, duree: 0.12, type: 'triangle', gain: 0.24 })
        note({ freq: 587, duree: 0.3, type: 'triangle', gain: 0.24, retard: 0.11 })
      }
    },
  }
  ```

- [x] **Étape 4 : exposer et lancer**
  Dans `src/index.ts` :
  ```ts
  export { bruitages, deverrouiller, contexte, bus } from './bruitages'
  export type { Verdict } from './bruitages'
  ```
  ```bash
  npm test -w @tombp/arcade -- bruitages
  ```
  Attendu : `Tests 5 passed (5)`.

- [x] **Étape 5 : commit**
  ```bash
  git add packages/arcade
  git commit -m "Donne au cadre ses quatre bruitages, sans un octet d'asset

  Neuf jeux sur onze sont muets : un jeu de dés, un jeu de cartes qui claquent,
  une bataille où l'on tape, tous silencieux. Quatre sons suffisent à ce que le
  cadre a à dire, et chaque jeu branche les siens sur le même contexte, parce
  qu'un onglet n'a droit qu'à un petit nombre d'AudioContext."
  ```

### Tâche B6 : `<LienArcade id />` et la feuille de style du paquet

**Fichiers :**
- Créer : `hub/packages/arcade/src/LienArcade.tsx`
- Créer : `hub/packages/arcade/src/arcade.css` (premier bloc)
- Test : `hub/packages/arcade/src/LienArcade.test.tsx`
- Modifier : `hub/packages/arcade/src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  `hub/packages/arcade/src/LienArcade.test.tsx` :
  ```tsx
  import { render, screen } from '@testing-library/react'
  import userEvent from '@testing-library/user-event'
  import { describe, expect, it, vi } from 'vitest'
  import { LienArcade } from './LienArcade'

  describe('le lien retour', () => {
    it('pointe sur la cartouche du jeu, pas sur la racine du hub', () => {
      render(<LienArcade id="TBP-006" />)
      expect(screen.getByRole('link', { name: /arcade/i })).toHaveAttribute(
        'href',
        'https://arcade.tombp.fr/#TBP-006',
      )
    })

    it('porte le mot ARCADE', () => {
      render(<LienArcade id="TBP-001" />)
      expect(screen.getByRole('link', { name: /arcade/i })).toHaveTextContent('ARCADE')
    })

    it('accepte une classe du jeu sans perdre la sienne', () => {
      render(<LienArcade id="TBP-001" className="coin-carnet" />)
      const lien = screen.getByRole('link', { name: /arcade/i })
      expect(lien.className).toContain('arcade-lien')
      expect(lien.className).toContain('coin-carnet')
    })

    it('prévient le jeu au clic, pour qu\'il joue le rideau', async () => {
      const surDepart = vi.fn()
      render(<LienArcade id="TBP-011" surDepart={surDepart} />)
      await userEvent.click(screen.getByRole('link', { name: /arcade/i }))
      expect(surDepart).toHaveBeenCalledOnce()
    })

    it("refuse un identifiant qui n'est pas au catalogue", () => {
      expect(() => render(<LienArcade id="TBP-999" />)).toThrow(/TBP-999/)
    })
  })
  ```

- [x] **Étape 2 : le lancer et vérifier qu'il échoue**
  ```bash
  npm test -w @tombp/arcade -- LienArcade
  ```
  Attendu : ÉCHEC — `Failed to resolve import "./LienArcade"`.

- [x] **Étape 3 : l'implémentation**
  `hub/packages/arcade/src/LienArcade.tsx` :
  ```tsx
  import { fiche } from './fiches'

  /**
   * Le chemin du retour, un seul pour les onze jeux.
   *
   * Il remplace neuf implémentations d'un même lien : trois symboles, deux
   * libellés, des tailles de vingt-six à quarante-quatre pixels, et onze
   * adresses qui rouvraient toutes le hub sur sa première cartouche après deux
   * secondes de cérémonie.
   *
   * L'adresse porte l'identifiant : `arcade.tombp.fr/#TBP-006` rouvre le rack
   * **sur Yamstom**, sans attract ni boot. C'est ce détail-là qui transforme
   * onze culs-de-sac en une collection.
   *
   * Il se pose **en haut à gauche**, sur l'accueil, la pause et la fin de partie
   * — jamais pendant l'action : une sortie sur le trajet du pouce est un piège
   * (`docs/mobile.md`, « la zone du pouce »).
   */

  const HUB = 'https://arcade.tombp.fr'

  export interface LienArcadeProps {
    /** L'identifiant du jeu, `TBP-0xx`. Un identifiant inconnu jette au rendu. */
    id: string
    /**
     * Appelé au clic, avant la navigation — pour jouer l'écrasement du tube.
     * Le lien reste un vrai lien : on ne lui retire ni le clic milieu, ni le
     * « ouvrir dans un nouvel onglet ».
     */
    surDepart?: () => void
    className?: string
  }

  export function LienArcade({ id, surDepart, className = '' }: LienArcadeProps) {
    // Jette si l'identifiant est inconnu : mieux vaut tomber au premier rendu de
    // l'accueil qu'afficher un lien vers une cartouche qui n'existe pas.
    const f = fiche(id)

    return (
      <a
        className={`arcade-lien ${className}`.trim()}
        href={`${HUB}/#${f.id}`}
        onClick={surDepart}
        title={`Retour à l'arcade — ${f.title}`}
      >
        <span className="arcade-lien-losange" aria-hidden="true" />
        <span className="arcade-lien-mot">ARCADE</span>
      </a>
    )
  }
  ```

- [x] **Étape 4 : la feuille de style, premier bloc**
  Créer `hub/packages/arcade/src/arcade.css` :
  ```css
  /* ======================================================================
     @tombp/arcade — le cadre commun
     ----------------------------------------------------------------------
     Aucune couleur en dur. Tout passe par quatre variables que le jeu
     redéfinit avec ses propres teintes : on reconnaît le meuble, pas la
     couleur.

         :root {
           --arcade-encre:  var(--ink-mid);
           --arcade-fond:   var(--paper-mine);
           --arcade-trait:  var(--rule-firm);
           --arcade-accent: var(--crayon);
         }

     Les valeurs ci-dessous ne sont que des replis, pour qu'un jeu qui n'a rien
     déclaré affiche quand même quelque chose de lisible. Elles sont posées en
     `:where()` pour ne peser aucune spécificité.
     ====================================================================== */

  :where(:root) {
    --arcade-encre: #e8eef2;
    --arcade-fond: rgb(255 255 255 / 0.06);
    --arcade-trait: rgb(255 255 255 / 0.22);
    --arcade-accent: #5dffb0;
  }

  /* -- Le lien retour -----------------------------------------------------
     44 px de haut, sans condition. Le commentaire du BackToHub de Yamstom le
     disait déjà — « discret ne veut pas dire minuscule : 30 px de haut, c'est
     un lien qu'on rate au pouce et qu'on retape deux fois » — et c'est la loi 2
     de `docs/mobile.md`. Elle vit ici pour que personne n'ait à s'en souvenir. */

  .arcade-lien {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 44px;
    padding: 0 0.9rem;
    border: 1px solid var(--arcade-trait);
    border-radius: 999px;
    background: var(--arcade-fond);
    color: var(--arcade-encre);
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.2em;
    text-decoration: none;
    transition:
      color 0.2s ease,
      border-color 0.2s ease;
  }

  /* Un `:hover` non gardé reste allumé après le tap et laisse croire que la zone
     est encore active (`docs/mobile.md`, « le survol n'existe pas »). */
  @media (hover: hover) {
    .arcade-lien:hover {
      color: var(--arcade-accent);
      border-color: var(--arcade-accent);
    }
    .arcade-lien:hover .arcade-lien-losange {
      transform: rotate(45deg) scale(1.14);
    }
  }

  .arcade-lien:focus-visible {
    outline: 2px solid var(--arcade-accent);
    outline-offset: 3px;
  }

  .arcade-lien-losange {
    width: 10px;
    height: 10px;
    transform: rotate(45deg);
    background: currentColor;
    transition: transform 0.2s ease;
  }

  /* Le mot ne se coupe jamais : à 320 px, le « CHER|CHER » du hub est exactement
     le défaut qu'on ne reproduit pas ici. */
  .arcade-lien-mot {
    white-space: nowrap;
  }
  ```

- [x] **Étape 5 : exposer, lancer**
  Dans `src/index.ts` :
  ```ts
  export { LienArcade } from './LienArcade'
  export type { LienArcadeProps } from './LienArcade'
  ```
  ```bash
  npm test -w @tombp/arcade -- LienArcade
  ```
  Attendu : `Tests 5 passed (5)`.

- [x] **Étape 6 : commit**
  ```bash
  git add packages/arcade
  git commit -m "Remplace neuf liens retour par un seul, qui emporte le numéro

  Onze jeux ramenaient au hub, tous, et tous le rouvraient sur sa première
  cartouche après deux secondes de cérémonie. Le lien porte maintenant
  #TBP-0xx : le rack rouvre là où on l'avait laissé."
  ```

### Tâche B7 : `<BoutonSon />`

La pastille à quatre barres d'égaliseur de `hub/src/components/VolumeBar.tsx`,
réduite à ce qu'un jeu a besoin d'en avoir : un bouton, et le curseur en option.
Elle emporte **l'amorce sur le premier geste**, qui est la partie difficile.

**Fichiers :**
- Créer : `hub/packages/arcade/src/BoutonSon.tsx`
- Test : `hub/packages/arcade/src/BoutonSon.test.tsx`
- Modifier : `hub/packages/arcade/src/arcade.css`, `src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  ```tsx
  import { render, screen } from '@testing-library/react'
  import userEvent from '@testing-library/user-event'
  import { describe, expect, it } from 'vitest'
  import { BoutonSon } from './BoutonSon'
  import { CLE_VOLUME, ecrireVolume } from './volume'

  describe('le bouton de son', () => {
    it('annonce son état au lecteur d\'écran, et le change au clic', async () => {
      render(<BoutonSon />)
      const b = screen.getByRole('button', { name: /couper le son/i })
      expect(b).toHaveAttribute('aria-pressed', 'false')
      await userEvent.click(b)
      expect(screen.getByRole('button', { name: /réactiver le son/i })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    })

    it('écrit sous la clé partagée', async () => {
      render(<BoutonSon />)
      await userEvent.click(screen.getByRole('button', { name: /couper le son/i }))
      expect(window.localStorage.getItem(CLE_VOLUME)).toBe('0.000')
    })

    it('part de ce que la visite précédente avait réglé', () => {
      ecrireVolume(0)
      render(<BoutonSon />)
      expect(screen.getByRole('button', { name: /réactiver le son/i })).toBeTruthy()
    })

    it('donne un curseur quand on le demande, et pas sinon', () => {
      const { rerender } = render(<BoutonSon />)
      expect(screen.queryByRole('slider')).toBeNull()
      rerender(<BoutonSon curseur />)
      expect(screen.getByRole('slider', { name: /volume/i })).toBeTruthy()
    })

    it('fait 44 px de haut au moins — la classe le porte', () => {
      render(<BoutonSon />)
      expect(screen.getByRole('button').className).toContain('arcade-son-bouton')
    })
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec**
  `npm test -w @tombp/arcade -- BoutonSon` → `Failed to resolve import`.

- [x] **Étape 3 : l'implémentation**
  `hub/packages/arcade/src/BoutonSon.tsx` :
  ```tsx
  import { useEffect } from 'react'
  import { deverrouiller } from './bruitages'
  import { useVolume } from './volume'

  /**
   * Le bouton de son, le même dans les onze jeux et dans le hub.
   *
   * Il est **autonome** : il pose lui-même l'amorce sur le premier geste de
   * l'utilisateur, donc il suffit de le monter quelque part pour que le son
   * existe. Aucune autre pièce du jeu n'a à le savoir.
   *
   * Il se pose **en haut à droite**, jamais en bas : le bouton du son de
   * Bataillotom faisait 32 px, posé en bas à droite par-dessus le compteur de
   * latence, et c'est l'un des trois défauts qui ont écrit `docs/mobile.md`.
   */

  /** L'amorce n'a lieu qu'une fois par chargement, quel que soit le nombre de montages. */
  let amorceFaite = false

  export interface BoutonSonProps {
    /** Ajoute le curseur de volume à côté du bouton. Le hub s'en sert, les jeux non. */
    curseur?: boolean
    className?: string
  }

  export function BoutonSon({ curseur = false, className = '' }: BoutonSonProps) {
    const { volume, coupe, regler, basculer } = useVolume()

    /**
     * L'amorce. Les navigateurs refusent tout son avant un geste : on attend le
     * premier clic, la première touche ou le premier contact.
     *
     * `capture: true` pour passer avant les gestionnaires du jeu, et surtout
     * **rien d'asynchrone** entre l'évènement et `deverrouiller()` : sur iOS
     * Safari une continuation `await` perd le jeton du geste, et le déblocage
     * échoue en silence.
     */
    useEffect(() => {
      if (amorceFaite) return
      const evts = ['pointerdown', 'keydown', 'touchstart'] as const
      const retirer = () => {
        for (const e of evts) window.removeEventListener(e, amorcer, true)
      }
      function amorcer() {
        if (amorceFaite) return
        amorceFaite = true
        retirer()
        deverrouiller()
      }
      for (const e of evts) window.addEventListener(e, amorcer, true)
      return retirer
    }, [])

    const pct = Math.round(volume * 100)

    return (
      <div className={`arcade-son ${coupe ? 'est-coupe' : ''} ${className}`.trim()}>
        <button
          type="button"
          className="arcade-son-bouton"
          aria-pressed={coupe}
          aria-label={coupe ? 'Réactiver le son' : 'Couper le son'}
          title={coupe ? 'Réactiver le son' : 'Couper le son'}
          onClick={() => {
            deverrouiller()
            basculer()
          }}
        >
          {/* Quatre barres d'égaliseur plutôt qu'un haut-parleur : elles disent à
              la fois « son » et « ça joue en ce moment », ce qu'une icône fixe
              ne fait pas. Elles s'immobilisent quand le son est coupé. */}
          <span className="arcade-son-eq" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </button>

        {curseur && (
          <input
            type="range"
            className="arcade-son-curseur"
            min={0}
            max={100}
            step={5}
            value={pct}
            style={{ ['--remplissage' as string]: `${pct}%` }}
            aria-label="Volume"
            aria-valuetext={coupe ? 'Coupé' : `${pct} %`}
            onChange={(e) => {
              deverrouiller()
              regler(Number(e.currentTarget.value) / 100)
            }}
          />
        )}
      </div>
    )
  }
  ```

- [x] **Étape 4 : le CSS**
  Ajouter à `arcade.css` :
  ```css
  /* -- Le bouton de son ---------------------------------------------------- */

  .arcade-son {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
  }

  .arcade-son-bouton {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 1px solid var(--arcade-trait);
    border-radius: 999px;
    background: var(--arcade-fond);
    color: var(--arcade-encre);
    cursor: pointer;
  }

  .arcade-son-bouton:focus-visible {
    outline: 2px solid var(--arcade-accent);
    outline-offset: 3px;
  }

  .arcade-son-eq {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 14px;
  }

  .arcade-son-eq i {
    width: 3px;
    background: currentColor;
    animation: arcade-eq 0.9s ease-in-out infinite alternate;
  }

  .arcade-son-eq i:nth-child(1) { height: 40%; animation-delay: 0s; }
  .arcade-son-eq i:nth-child(2) { height: 90%; animation-delay: 0.12s; }
  .arcade-son-eq i:nth-child(3) { height: 60%; animation-delay: 0.24s; }
  .arcade-son-eq i:nth-child(4) { height: 100%; animation-delay: 0.36s; }

  @keyframes arcade-eq {
    from { transform: scaleY(0.45); }
    to { transform: scaleY(1); }
  }

  /* Coupé : les barres s'immobilisent à mi-hauteur. C'est ce qui distingue
     « coupé » de « rien ne joue en ce moment ». */
  .arcade-son.est-coupe .arcade-son-eq i {
    animation: none;
    height: 30%;
    opacity: 0.45;
  }

  @media (prefers-reduced-motion: reduce) {
    .arcade-son-eq i { animation: none; }
  }
  ```

- [x] **Étape 5 : exposer, lancer**
  ```ts
  export { BoutonSon } from './BoutonSon'
  export type { BoutonSonProps } from './BoutonSon'
  ```
  `npm test -w @tombp/arcade -- BoutonSon` → `Tests 5 passed (5)`.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Donne aux onze jeux le même bouton de son, et la même amorce

  L'amorce sur le premier geste est la partie difficile — capture: true, et rien
  d'asynchrone avant deverrouiller(), sans quoi iOS perd le jeton du geste. Elle
  était écrite une fois, dans le hub ; elle est maintenant écrite une fois pour
  tout le monde."
  ```

### Tâche B8 : `<Rideau />` — la transition en deux moitiés

Le hub finit sur l'écrasement du tube (ligne, puis point). Chaque jeu commence
par l'inverse : le point qui se rouvre en ligne puis en plein écran, **320 ms**,
même courbe. Le lien retour rejoue l'écrasement avant de naviguer.

**Fichiers :**
- Créer : `hub/packages/arcade/src/Rideau.tsx`
- Test : `hub/packages/arcade/src/Rideau.test.tsx`
- Modifier : `arcade.css`, `src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  ```tsx
  import { act, render, screen } from '@testing-library/react'
  import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
  import { DUREE_RIDEAU, Rideau } from './Rideau'

  describe('le rideau', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('dure 320 ms — la même valeur que l\'écrasement du hub', () => {
      expect(DUREE_RIDEAU).toBe(320)
    })

    it("s'ouvre puis se retire du document tout seul", () => {
      render(<Rideau sens="ouverture" />)
      expect(screen.getByTestId('arcade-rideau')).toBeTruthy()
      act(() => void vi.advanceTimersByTime(DUREE_RIDEAU + 20))
      expect(screen.queryByTestId('arcade-rideau')).toBeNull()
    })

    it('prévient quand il a fini, pour que le jeu navigue après et pas avant', () => {
      const fini = vi.fn()
      render(<Rideau sens="fermeture" surFin={fini} />)
      expect(fini).not.toHaveBeenCalled()
      act(() => void vi.advanceTimersByTime(DUREE_RIDEAU + 20))
      expect(fini).toHaveBeenCalledOnce()
    })

    it('est invisible pour le lecteur d\'écran : ce n\'est que du mouvement', () => {
      render(<Rideau sens="ouverture" />)
      expect(screen.getByTestId('arcade-rideau')).toHaveAttribute('aria-hidden', 'true')
    })

    it('reste en fermeture jusqu\'à la navigation, sans se démonter', () => {
      render(<Rideau sens="fermeture" />)
      act(() => void vi.advanceTimersByTime(DUREE_RIDEAU + 20))
      // La fermeture laisse l'écran noir : le démonter rallumerait le jeu
      // pendant que le navigateur charge le hub.
      expect(screen.getByTestId('arcade-rideau')).toBeTruthy()
    })
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec.**
  `npm test -w @tombp/arcade -- Rideau` → `Failed to resolve import`.

- [x] **Étape 3 : l'implémentation**
  `hub/packages/arcade/src/Rideau.tsx` :
  ```tsx
  import { useEffect, useState } from 'react'

  /**
   * La transition en deux moitiés d'un même mouvement.
   *
   * Le hub finit sur l'écrasement du tube — l'écran se réduit à une ligne, puis
   * à un point. Le jeu **commence par l'inverse** : le point se rouvre en ligne,
   * puis en plein écran. Même durée, même courbe. Le passage d'un écran à
   * l'autre cesse d'être un chargement pour devenir un geste.
   *
   * La courbe est celle du hub (`--ease-rack`), recopiée ici pour que le paquet
   * ne dépende pas de la feuille de style du hub.
   */

  /** 320 ms. La même valeur des deux côtés, sinon les deux moitiés ne se rejoignent pas. */
  export const DUREE_RIDEAU = 320

  export interface RideauProps {
    /**
     * `ouverture` — on arrive : le point s'étire, puis le rideau disparaît.
     * `fermeture` — on part : l'écran s'écrase, et le rideau **reste**, parce
     * que le démonter rallumerait le jeu pendant que le navigateur charge le hub.
     */
    sens: 'ouverture' | 'fermeture'
    /** Appelé quand le mouvement est fini. C'est là qu'on navigue, jamais avant. */
    surFin?: () => void
  }

  export function Rideau({ sens, surFin }: RideauProps) {
    const [fini, setFini] = useState(false)

    useEffect(() => {
      const id = window.setTimeout(() => {
        setFini(true)
        surFin?.()
      }, DUREE_RIDEAU)
      return () => window.clearTimeout(id)
      // `surFin` volontairement hors des dépendances : une fonction recréée à
      // chaque rendu relancerait la minuterie sans fin.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sens])

    if (sens === 'ouverture' && fini) return null

    return (
      <div
        data-testid="arcade-rideau"
        className={`arcade-rideau arcade-rideau--${sens}`}
        aria-hidden="true"
      />
    )
  }
  ```

- [x] **Étape 4 : le CSS**
  ```css
  /* -- Le rideau ----------------------------------------------------------
     Deux moitiés d'un même mouvement : le hub écrase le tube en un point, le
     jeu le rouvre à l'inverse. 320 ms, même courbe des deux côtés. */

  .arcade-rideau {
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: #000;
    pointer-events: none;
    transform-origin: center;
  }

  .arcade-rideau--ouverture {
    animation: arcade-rouvrir 320ms cubic-bezier(0.19, 0.92, 0.24, 1) both;
  }

  .arcade-rideau--fermeture {
    animation: arcade-ecraser 320ms cubic-bezier(0.19, 0.92, 0.24, 1) both;
  }

  /* Le point s'étire en ligne, la ligne s'ouvre en plein écran — et c'est le
     rideau noir qui se retire, pas le jeu qui apparaît. */
  @keyframes arcade-rouvrir {
    0% { clip-path: inset(50% 50%); }
    45% { clip-path: inset(50% 0%); }
    100% { clip-path: inset(0% 0%); opacity: 0; }
  }

  @keyframes arcade-ecraser {
    0% { clip-path: inset(100% 0%); }
    55% { clip-path: inset(0% 0%); }
    100% { clip-path: inset(0% 0%); }
  }

  /* Sous mouvement réduit, le rideau devient un fondu : le geste reste lisible,
     l'écrasement disparaît. */
  @media (prefers-reduced-motion: reduce) {
    .arcade-rideau--ouverture { animation: arcade-fondu-sortie 200ms linear both; }
    .arcade-rideau--fermeture { animation: arcade-fondu-entree 200ms linear both; }
  }

  @keyframes arcade-fondu-sortie { from { opacity: 1; } to { opacity: 0; } }
  @keyframes arcade-fondu-entree { from { opacity: 0; } to { opacity: 1; } }
  ```

- [x] **Étape 5 : exposer, lancer**
  ```ts
  export { Rideau, DUREE_RIDEAU } from './Rideau'
  export type { RideauProps } from './Rideau'
  ```
  `npm test -w @tombp/arcade -- Rideau` → `Tests 5 passed (5)`.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Complète l'insertion du hub par son inverse à l'arrivée

  L'animation d'insertion est la meilleure de la collection, et elle ne demandait
  qu'une chose : être complétée. Le point qui se rouvre en ligne puis en plein
  écran, 320 ms, même courbe. Le passage d'un écran à l'autre cesse d'être un
  chargement."
  ```

### Tâche B9 : `<DosDeBoite />` — l'écran d'accueil type

**Fichiers :**
- Créer : `hub/packages/arcade/src/DosDeBoite.tsx`
- Test : `hub/packages/arcade/src/DosDeBoite.test.tsx`
- Modifier : `arcade.css`, `src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  ```tsx
  import { render, screen } from '@testing-library/react'
  import { describe, expect, it } from 'vitest'
  import { DosDeBoite } from './DosDeBoite'
  import { fiche } from './fiches'

  describe('le dos de la boîte', () => {
    it('affiche le numéro de série, le titre, le sous-titre et le pitch du catalogue', () => {
      render(<DosDeBoite id="TBP-006" />)
      const f = fiche('TBP-006')
      expect(screen.getByText('TBP-006')).toBeTruthy()
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(f.title)
      expect(screen.getByText(f.subtitle)).toBeTruthy()
      expect(screen.getByText(f.blurb)).toBeTruthy()
    })

    it('porte le lien retour et le bouton de son, en haut', () => {
      render(<DosDeBoite id="TBP-006" />)
      expect(screen.getByRole('link', { name: /arcade/i })).toBeTruthy()
      expect(screen.getByRole('button', { name: /son/i })).toBeTruthy()
    })

    it('affiche genre, joueurs et année', () => {
      render(<DosDeBoite id="TBP-005" />)
      const f = fiche('TBP-005')
      expect(screen.getByText(f.genre)).toBeTruthy()
      expect(screen.getByText(f.players)).toBeTruthy()
      expect(screen.getByText(f.year)).toBeTruthy()
    })

    it('laisse le jeu poser ses propres commandes en dessous', () => {
      render(
        <DosDeBoite id="TBP-006">
          <button type="button">CRÉER UNE TABLE</button>
        </DosDeBoite>,
      )
      expect(screen.getByRole('button', { name: 'CRÉER UNE TABLE' })).toBeTruthy()
    })

    it('signe, une fois, à côté du numéro', () => {
      render(<DosDeBoite id="TBP-006" />)
      expect(screen.getByText(/fait par Tomi-Tom/i)).toBeTruthy()
    })

    it('met le numéro dans le titre de l\'onglet', () => {
      render(<DosDeBoite id="TBP-011" />)
      expect(document.title).toContain('TBP-011')
      expect(document.title).toContain('TARTOPOM')
    })
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec.**

- [x] **Étape 3 : l'implémentation**
  `hub/packages/arcade/src/DosDeBoite.tsx` :
  ```tsx
  import { useEffect, type ReactNode } from 'react'
  import { BoutonSon } from './BoutonSon'
  import { LienArcade } from './LienArcade'
  import { fiche } from './fiches'

  /**
   * L'écran d'accueil type : **le dos de la boîte**.
   *
   * Même gabarit que la fiche du hub — bandeau `TBP-0xx` + statut, titre,
   * sous-titre, pitch, puis les commandes du jeu — mais rempli par **la palette
   * du jeu**, pas par celle du hub. On reconnaît le meuble, pas la couleur.
   *
   * Le pitch vient du catalogue et de nulle part ailleurs. C'est la conséquence
   * salutaire du gabarit : le hub cesse de pouvoir mentir sur le jeu, parce
   * qu'il n'y a plus qu'un texte.
   */

  const STATUT: Record<string, string> = {
    live: 'JOUABLE',
    wip: 'EN CHANTIER',
    locked: 'AUCUN DISQUE',
  }

  export interface DosDeBoiteProps {
    id: string
    /** Les commandes du jeu : boutons, réglages, tout ce qui lui appartient. */
    children?: ReactNode
    className?: string
  }

  export function DosDeBoite({ id, children, className = '' }: DosDeBoiteProps) {
    const f = fiche(id)

    // L'identifiant est le fil : il court de la cartouche à l'onglet.
    useEffect(() => {
      document.title = `${f.title} · ${f.id}`
    }, [f.title, f.id])

    return (
      <section className={`arcade-dos ${className}`.trim()}>
        <header className="arcade-dos-barre">
          <LienArcade id={f.id} />
          <BoutonSon />
        </header>

        <div className="arcade-dos-corps">
          <p className="arcade-dos-meta">
            <span className="arcade-dos-id">{f.id}</span>
            <span className={`arcade-dos-statut arcade-dos-statut--${f.status}`}>
              {STATUT[f.status] ?? f.status}
            </span>
          </p>

          <h1 className="arcade-dos-titre">{f.title}</h1>
          <p className="arcade-dos-sous">{f.subtitle}</p>
          <p className="arcade-dos-pitch">{f.blurb}</p>

          <dl className="arcade-dos-specs">
            <div>
              <dt>GENRE</dt>
              <dd>{f.genre}</dd>
            </div>
            <div>
              <dt>JOUEURS</dt>
              <dd>{f.players}</dd>
            </div>
            <div>
              <dt>ANNÉE</dt>
              <dd>{f.year}</dd>
            </div>
          </dl>

          {children && <div className="arcade-dos-commandes">{children}</div>}
        </div>

        {/* Un crédit, pas une commande : il vit à côté du numéro et n'a pas le
            droit de se lire comme un bouton de plus. */}
        <footer className="arcade-dos-pied">
          <span>{f.id}</span>
          <span>
            fait par{' '}
            <a href="https://www.tombp.fr" target="_blank" rel="noopener noreferrer">
              Tomi-Tom
            </a>
          </span>
        </footer>
      </section>
    )
  }
  ```

- [x] **Étape 4 : le CSS**
  Ajouter à `arcade.css` un bloc `.arcade-dos*` : une colonne en
  `grid-template-rows: auto 1fr auto`, `min-height: 100dvh` avec `100%` en repli
  (`docs/mobile.md`, « la hauteur qui change »), les quatre bords écartés par
  `env(safe-area-inset-*)`, le pitch en `max-width: 62ch` et
  `font-size: clamp(1rem, 2.6vw, 1.2rem)` — **jamais masqué, à aucune largeur**,
  c'est le P0 du hub qu'on ne reproduit pas ici. La barre du haut est
  `display: flex; justify-content: space-between` : le lien à gauche, le son à
  droite, et rien entre les deux.

- [x] **Étape 5 : exposer, lancer**
  ```ts
  export { DosDeBoite } from './DosDeBoite'
  export type { DosDeBoiteProps } from './DosDeBoite'
  ```
  Attendu : `Tests 6 passed (6)`.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Donne aux onze jeux le même dos de boîte, rempli par le catalogue

  Le pitch se réécrivait à la main dans chaque jeu, ce qui autorisait le hub à
  mentir sur ce qu'il annonçait. Il n'y a plus qu'un texte, et le gabarit est le
  même que la fiche du rack : on reconnaît le meuble, chaque jeu garde sa
  couleur."
  ```

### Tâche B10 : `<EcranFin verdict chiffre lignes actions />`

**Fichiers :**
- Créer : `hub/packages/arcade/src/EcranFin.tsx`
- Test : `hub/packages/arcade/src/EcranFin.test.tsx`
- Modifier : `arcade.css`, `src/index.ts`

- [x] **Étape 1 : écrire le test qui échoue**
  ```tsx
  import { render, screen } from '@testing-library/react'
  import userEvent from '@testing-library/user-event'
  import { describe, expect, it, vi } from 'vitest'
  import { EcranFin } from './EcranFin'

  describe("l'écran de fin", () => {
    const base = {
      id: 'TBP-006',
      verdict: 'GAGNÉ' as const,
      chiffre: '312',
      lignes: ['14 tours', '3 yams', 'meilleure série : 5'],
    }

    it('donne le verdict en un mot, en tête', () => {
      render(<EcranFin {...base} />)
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('GAGNÉ')
    })

    it('donne le chiffre en gros, et les trois lignes de détail', () => {
      render(<EcranFin {...base} />)
      expect(screen.getByText('312')).toBeTruthy()
      for (const l of base.lignes) expect(screen.getByText(l)).toBeTruthy()
    })

    it('range les trois actions dans le même ordre, toujours', () => {
      render(<EcranFin {...base} surRejouer={() => {}} />)
      const noms = screen
        .getAllByRole('button')
        .concat(screen.getAllByRole('link') as unknown as HTMLElement[])
        .map((e) => e.textContent?.replace(/\s+/g, ' ').trim())
      expect(noms.join(' | ')).toMatch(/REJOUER.*ARCADE.*PARTAGER/s)
    })

    it('annonce le résultat au lecteur d\'écran, sans quoi il est silencieux', () => {
      render(<EcranFin {...base} />)
      expect(screen.getByRole('status')).toHaveTextContent('GAGNÉ')
    })

    it('cache REJOUER quand le jeu ne sait pas rejouer', () => {
      render(<EcranFin {...base} />)
      expect(screen.queryByRole('button', { name: /rejouer/i })).toBeNull()
    })

    it('laisse le jeu ajouter une action, après les trois', async () => {
      const revanche = vi.fn()
      render(
        <EcranFin
          {...base}
          surRejouer={() => {}}
          actions={[{ libelle: 'REVANCHE', surClic: revanche }]}
        />,
      )
      await userEvent.click(screen.getByRole('button', { name: 'REVANCHE' }))
      expect(revanche).toHaveBeenCalledOnce()
    })

    it('partage un texte qui nomme le jeu et le chiffre', async () => {
      const ecrire = vi.fn(() => Promise.resolve())
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: ecrire } })
      render(<EcranFin {...base} />)
      await userEvent.click(screen.getByRole('button', { name: /partager/i }))
      expect(ecrire.mock.calls[0][0]).toContain('312')
      expect(ecrire.mock.calls[0][0]).toContain('YAMSTOM')
    })
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec.**

- [x] **Étape 3 : l'implémentation**
  `hub/packages/arcade/src/EcranFin.tsx` :
  ```tsx
  import { useEffect, useState } from 'react'
  import { LienArcade } from './LienArcade'
  import { bruitages, type Verdict as CouleurVerdict } from './bruitages'
  import { fiche } from './fiches'

  /**
   * L'écran de fin type, le même dans les onze jeux.
   *
   * Le verdict en un mot, le chiffre en gros, trois lignes de détail, puis
   * **trois boutons dans le même ordre, toujours** : `REJOUER · L'ARCADE ·
   * PARTAGER`. C'est là que la collection se boucle sur elle-même — la fin d'un
   * jeu est la porte d'entrée du suivant.
   *
   * L'ordre n'est pas négociable, et c'est le seul point où le paquet impose
   * quelque chose au jeu : trois boutons qui changent de place d'un jeu à
   * l'autre obligent à lire au lieu de viser.
   */

  export interface ActionFin {
    libelle: string
    surClic: () => void
  }

  export interface EcranFinProps {
    id: string
    /** Un mot, en capitales : GAGNÉ, PERDU, SERVICE TERMINÉ. */
    verdict: string
    /** Le chiffre qui résume la partie. Déjà mis en forme par le jeu. */
    chiffre: string
    /** Trois lignes de détail. Trois : ni deux, ni sept. */
    lignes: readonly string[]
    /** La couleur du son de fin. Déduite du verdict si elle n'est pas donnée. */
    couleur?: CouleurVerdict
    /** Absent = le jeu ne sait pas rejouer sur place, et le bouton disparaît. */
    surRejouer?: () => void
    /** Les actions propres au jeu, après les trois. */
    actions?: readonly ActionFin[]
    className?: string
  }

  function deduire(verdict: string): CouleurVerdict {
    const v = verdict.toUpperCase()
    if (v.includes('GAGN') || v.includes('RÉUSSI') || v.includes('BRAVO')) return 'gagne'
    if (v.includes('PERDU') || v.includes('RATÉ') || v.includes('FINI')) return 'perdu'
    return 'neutre'
  }

  export function EcranFin({
    id,
    verdict,
    chiffre,
    lignes,
    couleur,
    surRejouer,
    actions = [],
    className = '',
  }: EcranFinProps) {
    const f = fiche(id)
    const [partage, setPartage] = useState<'prêt' | 'copié'>('prêt')

    useEffect(() => {
      bruitages.verdict(couleur ?? deduire(verdict))
    }, [verdict, couleur])

    const partager = () => {
      const texte = `${f.title} — ${verdict} · ${chiffre}\n${f.url ?? 'https://arcade.tombp.fr'}`
      // `share` d'abord : sur téléphone c'est la vraie feuille de partage. Le
      // presse-papier est le repli, et il n'échoue jamais silencieusement.
      const partageNatif = (navigator as Navigator & { share?: (d: ShareData) => Promise<void> }).share
      if (partageNatif) {
        void partageNatif({ title: f.title, text: texte }).catch(() => {})
        return
      }
      void navigator.clipboard?.writeText(texte).then(() => {
        setPartage('copié')
        window.setTimeout(() => setPartage('prêt'), 2000)
      })
    }

    return (
      <section className={`arcade-fin ${className}`.trim()}>
        {/* Sans région live, la fin de partie est silencieuse pour un lecteur
            d'écran : on entend le bouton REJOUER, jamais le résultat. */}
        <div role="status" className="arcade-fin-annonce">
          {verdict} · {chiffre}
        </div>

        <h1 className="arcade-fin-verdict">{verdict}</h1>
        <p className="arcade-fin-chiffre">{chiffre}</p>

        <ul className="arcade-fin-lignes">
          {lignes.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>

        <nav className="arcade-fin-actions">
          {surRejouer && (
            <button type="button" className="arcade-fin-action est-premiere" onClick={surRejouer}>
              REJOUER
            </button>
          )}
          <LienArcade id={f.id} className="arcade-fin-action" />
          <button type="button" className="arcade-fin-action" onClick={partager}>
            {partage === 'copié' ? 'COPIÉ' : 'PARTAGER'}
          </button>
          {actions.map((a) => (
            <button key={a.libelle} type="button" className="arcade-fin-action" onClick={a.surClic}>
              {a.libelle}
            </button>
          ))}
        </nav>

        <footer className="arcade-fin-pied">
          <span>{f.id}</span>
          <span>
            fait par{' '}
            <a href="https://www.tombp.fr" target="_blank" rel="noopener noreferrer">
              Tomi-Tom
            </a>
          </span>
        </footer>
      </section>
    )
  }
  ```

- [x] **Étape 4 : le CSS**
  Bloc `.arcade-fin*` : colonne centrée, `min-height: 100dvh`, le verdict en
  `clamp(2rem, 9vw, 4rem)`, le chiffre en `clamp(3rem, 14vw, 6rem)` — le rapport
  de MastomMind reproche un « verdict de 9 px et 5 px sans chiffre », c'est ce
  qu'on corrige ici une fois pour tous. `.arcade-fin-action { min-height: 48px }`
  et les actions en `flex-wrap: wrap` avec `gap: 0.6rem` : à 320 px elles passent
  à la ligne au lieu de se couper. `.arcade-fin-annonce` en `sr-only`.

- [x] **Étape 5 : exposer, lancer**
  ```ts
  export { EcranFin } from './EcranFin'
  export type { EcranFinProps, ActionFin } from './EcranFin'
  ```
  Attendu : `Tests 7 passed (7)`.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Donne à la collection une seule fin de partie

  Le verdict en un mot, le chiffre en gros, trois lignes, puis REJOUER ·
  L'ARCADE · PARTAGER dans cet ordre et pas un autre. Trois boutons qui changent
  de place d'un jeu à l'autre obligent à lire au lieu de viser. Et la fin d'un
  jeu redevient la porte d'entrée du suivant."
  ```

### Tâche B11 : le hub consomme son propre paquet

Le paquet n'a de valeur que s'il est éprouvé. Le hub est son premier client.

**Fichiers :**
- Modifier : `hub/package.json`, `hub/src/main.tsx`, `hub/src/audio/moteur.ts`,
  `hub/src/lib/audio.ts`, `hub/src/components/VolumeBar.tsx`

- [x] **Étape 1 : déclarer la dépendance**
  Dans `hub/package.json`, `dependencies` :
  ```json
  "@tombp/arcade": "file:packages/arcade",
  ```
  puis `npm install`. `file:` fonctionne ici et **seulement ici** : le hub et le
  paquet sont dans le même dépôt.

- [x] **Étape 2 : brancher le volume du hub sur la clé unique**
  Dans `hub/src/audio/moteur.ts`, remplacer les lignes 29 à 55
  (`CLE_STOCKAGE`, `lireVolumeStocke`, `ecrireVolumeStocke`) par :
  ```ts
  import { lireVolume, ecrireVolume } from '@tombp/arcade'

  /* Le réglage a déménagé dans le paquet : le hub et les onze jeux se partagent
     désormais `tombp.volume`, et couper le son ici le coupe là-bas. La courbe en
     puissance, elle, reste au hub — c'est un choix de musique, pas de réglage. */
  ```
  et remplacer les appels `lireVolumeStocke()` / `ecrireVolumeStocke(v)` par
  `lireVolume()` / `ecrireVolume(v)`.
  Dans `hub/src/lib/audio.ts`, remplacer `CLE_COUPURE` et `lireCoupure()` par
  `lireVolume() <= 0`, et `setMuted(next)` par `ecrireVolume(next ? 0 : 0.35)`.

- [x] **Étape 3 : importer la feuille de style**
  Dans `hub/src/main.tsx`, avant `import './styles.css'` :
  ```ts
  import '@tombp/arcade/arcade.css'
  ```

- [x] **Étape 4 : lancer et vérifier**
  ```bash
  npm run typecheck && npm test && npm run build
  npm run dev
  ```
  Attendu : typecheck sans erreur, les 31 tests du hub verts, build vert. Au
  navigateur : couper le son au hub, recharger, il est toujours coupé ; ouvrir
  `localStorage` et vérifier qu'il ne reste qu'une clé, `tombp.volume`.

- [x] **Étape 5 : commit**
  ```bash
  git commit -am "Fait du hub le premier client de son propre paquet

  Un paquet que personne n'utilise ne se sait pas cassé. Le hub prend le réglage
  de son du paquet et laisse tomber ses deux clés : c'est un client de moins à
  écrire et un contrat de plus à éprouver avant que les onze jeux ne s'en
  servent."
  ```

### Tâche B12 : la publication — comment un jeu l'installe

**La décision, et pourquoi.** Les onze jeux et le hub vivent dans **douze dépôts
distincts** (`git remote -v` dans chacun le confirme), tous **privés**, et
chacun est construit par Vercel depuis son propre dépôt. Trois conséquences :

| Chemin | Verdict |
|---|---|
| Dépendance `file:../../hub/packages/arcade` | **Impossible.** Elle ne résout que sur la machine de Tom : le build Vercel d'un jeu ne voit que le dépôt de ce jeu. |
| Dépendance git `github:Tomi-Tom/hub-mini-games#…` | **Impossible en l'état.** Le dépôt est privé ; le build Vercel n'a pas de jeton GitHub, donc `npm ci` échoue sur une erreur d'authentification — et il échouera *seulement en production*, ce qui est le pire moment. |
| **Publication npm publique, sous le scope `@tombp`** | **Retenu.** Zéro configuration côté Vercel, versions épinglées par jeu, et un jeu monte de version quand il le décide. Le scope est libre (`npm view @tombp/arcade` → 404). |

Le paquet ne contient aucun secret : ce sont cinq composants d'interface, déjà
publics dans les bundles servis par les onze sous-domaines. Le publier n'expose
rien de neuf.

**Le repli, si Tom ne veut pas d'un compte npm :** un dépôt **public** minuscule
`Tomi-Tom/arcade`, alimenté par `git subtree push --prefix packages/arcade`, et
une dépendance `"@tombp/arcade": "github:Tomi-Tom/arcade#v0.1.0"`. Le `prepare`
du `package.json` construit à l'installation, donc rien à publier à la main. Un
dépôt de plus à tenir, mais pas de compte à créer. **Voir « Questions pour Tom ».**

**Fichiers :**
- Créer : `hub/packages/arcade/README.md`
- Modifier : `GAMES.md`

- [x] **Étape 1 : le README du paquet**
  Écrire `hub/packages/arcade/README.md` avec, dans cet ordre : le contrat en
  une phrase (« le cadre est commun, l'intérieur est libre »), l'installation,
  les quatre variables CSS à redéfinir, un exemple complet d'accueil et un
  d'écran de fin, la configuration de test en trois lignes, et la règle du
  placement (lien en haut à gauche, son en haut à droite, jamais pendant
  l'action). Section d'installation :
  ````markdown
  ## Installer

  ```bash
  npm i @tombp/arcade
  ```

  Puis, une fois, dans le point d'entrée du client :

  ```ts
  import '@tombp/arcade/arcade.css'
  ```

  Et les quatre variables, sur le `:root` du jeu — c'est tout ce que le paquet
  demande, et c'est ce qui fait qu'il porte la couleur du jeu et pas celle du hub :

  ```css
  :root {
    --arcade-encre: var(--ink-mid);
    --arcade-fond: color-mix(in srgb, var(--paper) 80%, transparent);
    --arcade-trait: var(--rule-firm);
    --arcade-accent: var(--crayon);
  }
  ```

  Pour les tests de rendu, `vitest.config.ts` du client :

  ```ts
  import { defineConfig } from 'vitest/config'
  import { configVitestRendu } from '@tombp/arcade/test'

  export default defineConfig(configVitestRendu())
  ```
  ````

- [x] **Étape 2 : construire et vérifier le paquet livré**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub/packages/arcade"
  npm run build
  ls dist
  npm pack --dry-run
  ```
  Attendu : `dist/index.js`, `dist/index.d.ts`, `dist/arcade.css`,
  `dist/test/config.js`, `dist/test/setup.js`, et un paquet de moins de 60 Ko.
  **Vérifier qu'aucun `.test.js` n'est dans `dist/`** — sinon `tsconfig.build.json`
  n'a pas exclu ce qu'il devait.

- [ ] **Étape 3 : publier**
  ```bash
  npm login          # scope @tombp à créer au premier publish
  npm publish --access public
  npm view @tombp/arcade version
  ```
  Attendu : `0.1.0`.
  **Cette étape demande le compte npm de Tom** : si elle bloque, appliquer le
  repli documenté ci-dessus et l'écrire dans le README avant de continuer.

- [x] **Étape 4 : inscrire le paquet dans l'inventaire**
  Dans `GAMES.md`, après la section « Le hub », ajouter :
  ```markdown
  ## Le cadre commun

  | | |
  |---|---|
  | Paquet | `@tombp/arcade` |
  | Source | `hub/packages/arcade/` |
  | Publié sur | npm, public |
  | Ce qu'il porte | `<LienArcade>`, `<BoutonSon>`, `useVolume()`, `<DosDeBoite>`, `<EcranFin>`, `<Rideau>`, quatre bruitages, le catalogue, le socle de test de rendu |

  **Le contrat : le cadre est commun, l'intérieur est libre.** Même gabarit
  d'accueil, même retour, même son, même transition, même fin, même signature —
  et chaque jeu garde sa matière, sa palette et son vocabulaire. Le catalogue des
  onze fiches vit dans le paquet : c'est de là que chaque jeu tire son pitch, et
  c'est pour cela que le hub ne peut plus mentir sur ce qu'il annonce.
  ```

- [ ] **Étape 5 : commit et push**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  git add -A && git commit -m "Publie le cadre commun, et dit comment un jeu l'installe

  Le paquet ne peut pas voyager par file: — les douze dépôts sont distincts — ni
  par git, puisqu'ils sont privés et que le build Vercel n'a pas de jeton. npm
  public est le seul chemin qui ne demande rien à personne au moment du
  déploiement, et le paquet n'expose que ce que les onze bundles exposent déjà."
  git push
  ```

---

## Partie C — le hub

Toutes les tâches se passent dans `hub/`. Le serveur de dev est en
`npm run dev` (port 5180) ; l'audit a mesuré sur `--port 5201`, peu importe.

**Ce qu'il ne faut PAS casser**, recopié du rapport et à relire avant chaque
tâche : l'animation d'insertion (« la meilleure animation de toute la
collection ») ; le pari zéro image ; les dessins de `CoverArt` ; les bruitages
synthétisés ; la robustesse de `rack.json` (« un jeu absent reste affiché »,
neuf cas testés) ; les commentaires qui expliquent la décision et pas le code ;
le vocabulaire (« sélection du disque », « JETON 01 », « MEM 2048K »).

### Tâche C1 : le pitch redevient visible partout — P0

`styles.css:2662-2671` masque `.panel-blurb` sous 1080 px de large, et
`:2705-2707` le remasque sous 700 px de haut. Vérifié à 1100×700, 1024×768,
960×640, 900×620 et 820×1180 : **pitch CACHÉ**. C'est la seule phrase qui dit ce
qu'est le jeu, et c'est la première qu'on supprime.

**Fichiers :**
- Modifier : `hub/src/styles.css:2662-2671` et `:2705-2707`
- Modifier : `hub/src/components/InfoPanel.tsx:27-38`
- Test : `hub/src/components/InfoPanel.test.tsx` (créé ici)

- [x] **Étape 1 : le socle de test du hub**
  Créer `hub/vitest.config.ts` :
  ```ts
  import { defineConfig } from 'vitest/config'
  import react from '@vitejs/plugin-react'
  import { configVitestRendu } from '@tombp/arcade/test'

  export default defineConfig({ plugins: [react()], ...configVitestRendu() })
  ```

- [x] **Étape 2 : écrire le test qui échoue**
  `hub/src/components/InfoPanel.test.tsx` :
  ```tsx
  import { render, screen } from '@testing-library/react'
  import { describe, expect, it } from 'vitest'
  import { GAMES } from '../data/games'
  import { InfoPanel } from './InfoPanel'

  describe('la fiche', () => {
    it('affiche le pitch du jeu sélectionné, et un seul', () => {
      const jeu = GAMES[4]
      render(<InfoPanel game={jeu} onLaunch={() => {}} />)
      const pitch = screen.getByTestId('panel-blurb')
      expect(pitch).toHaveTextContent(jeu.blurb)
    })

    it('ne garde en réserve aucun autre pitch dans le document', () => {
      // Les onze pitchs étaient empilés dans la même case pour en mesurer la
      // hauteur : c'est ce qui donnait 230 px de vide sur les fiches courtes.
      const jeu = GAMES[0]
      render(<InfoPanel game={jeu} onLaunch={() => {}} />)
      expect(screen.getAllByTestId('panel-blurb')).toHaveLength(1)
      expect(screen.queryByText(GAMES[3].blurb)).toBeNull()
    })
  })
  ```

- [x] **Étape 3 : lancer et vérifier l'échec**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  npm test -- InfoPanel
  ```
  Attendu : ÉCHEC — `Unable to find an element by: [data-testid="panel-blurb"]`.

- [x] **Étape 4 : un seul pitch, celui du jeu**
  Dans `hub/src/components/InfoPanel.tsx`, remplacer les lignes 27 à 38 par :
  ```tsx
        {/* Un seul pitch, celui du jeu courant.
            Les onze étaient empilés dans la même case pour que sa hauteur se
            règle sur le plus long — bonne intention, mauvais prix : 230 px de
            vide sous le pitch de Belotom, et dix textes de plus dans le
            document que personne ne lit. La case ne réserve plus rien : c'est
            la plaque qui prend la hauteur qu'il faut, et le rack ce qui reste. */}
        <p className="panel-blurb" data-testid="panel-blurb">
          {game.blurb}
        </p>
  ```

- [x] **Étape 5 : le pitch ne se masque plus**
  Dans `styles.css:2662-2671`, retirer `.panel-blurb` de la règle
  `@media (max-width: 1080px)` — n'y laisser que `.screen-title` :
  ```css
  @media (max-width: 1080px) {
    .panel {
      grid-template-columns: 1fr;
    }

    /* Le titre d'écran peut partir : il dit « sélection du disque », ce que
       l'écran montre déjà. Le pitch, lui, reste — c'est la seule phrase qui
       vend, et c'est la dernière qu'on supprime, pas la première. */
    .screen-title {
      display: none;
    }
  }
  ```
  Dans `styles.css:2705-2707`, supprimer entièrement le bloc
  `.panel-blurb { display: none }` de la requête `@media (max-height: 700px)`,
  et le remplacer par une réduction :
  ```css
    /* Écran bas : le pitch se resserre, il ne disparaît pas. */
    .panel-blurb {
      font-size: 0.95rem;
      line-height: 1.35;
      /* Trois lignes puis des points de suspension : on garde la promesse et on
         rend la place, sans mentir sur le fait qu'il y a une suite. */
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  ```
  Et dans `@media (pointer: coarse) and (max-height: 460px)` (le téléphone
  couché, `styles.css:2724+`), **ne pas** ajouter `.panel-blurb` à la liste des
  masqués : à cette hauteur il passe à `-webkit-line-clamp: 2`.

- [x] **Étape 6 : mettre à jour le CSS de la case**
  `styles.css:1684-1704` : `.panel-blurb` n'est plus une grille d'empilement.
  ```css
  /* 64ch plutôt que 56 : la police est très condensée, et ces quelques signes
     de plus par ligne font tomber le pitch le plus long de six lignes à cinq. */
  .panel-blurb {
    margin: 0.5rem 0 0;
    max-width: 64ch;
    font-size: clamp(1rem, 1.75vw, 1.2rem);
    line-height: 1.45;
    /* 4,07:1 mesuré à l'audit, sous le seuil AA de justesse. Le blanc de
       phosphore de la nouvelle plaque le monte au-dessus. */
    color: var(--phosphore);
  }
  ```
  (`--phosphore` est déclarée à la tâche C3.)

- [x] **Étape 7 : lancer, vérifier**
  ```bash
  npm test -- InfoPanel
  npm run typecheck
  ```
  Attendu : `Tests 2 passed (2)`, typecheck sans erreur.

- [x] **Étape 8 : vérifier à l'œil, aux cinq tailles qui masquaient**
  ```bash
  npm run dev &
  node -e "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();for(const[l,h]of[[1100,700],[1024,768],[960,640],[900,620],[820,1180],[320,640]]){const p=await b.newPage({viewport:{width:l,height:h}});await p.goto('http://localhost:5180');await p.click('.attract-hit');await p.waitForTimeout(2600);const v=await p.locator('[data-testid=panel-blurb]').isVisible();console.log(l+'x'+h,'pitch',v?'VISIBLE':'CACHÉ');await p.close()}await b.close()})()"
  ```
  Attendu : **`VISIBLE` six fois sur six.**

- [x] **Étape 9 : commit**
  ```bash
  git commit -am "Rend le pitch visible partout, y compris à 320 px

  La seule phrase qui dit ce qu'est un jeu était masquée sous 1080 px de large et
  sous 700 px de haut, c'est-à-dire sur tout téléphone, toute tablette et toute
  fenêtre non maximisée. C'est l'inverse de la hiérarchie : le pitch est ce qui
  vend, donc la dernière chose qu'on supprime. Les onze pitchs empilés partent
  avec, et les 230 px de vide sous les fiches courtes aussi."
  ```

### Tâche C2 : la plaque ne recouvre plus le rack — P0

Le panneau recouvre le rack à **7 des 12 tailles testées**, jusqu'à 120 px :
1366×768 (64 px), 1280×800 (36), 1280×720 (107), 1024×768 (38), 960×640 (105),
900×620 (**120**), 1180×820 (17). Sur `30-taille-1366x768.png`, « FICHE
TECHNIQUE » s'écrit **par-dessus la cartouche Wolfenstom** — d'où le contraste
de 2,10:1.

La cause : `.frame` est bien une grille (`styles.css:678-694`,
`grid-template-rows: auto 1fr auto auto`), mais `.stage` est déclarée
`container-type: size` et le rack y est dimensionné en `cqh` — il déborde donc
de sa piste au lieu de la respecter. Le rapport propose la correction à sa
racine : **deux zones franches**, le monde derrière la vitre en haut, la machine
devant en bas.

**Fichiers :**
- Modifier : `hub/src/styles.css:678-694` (`.frame`), `:856-870` (`.stage`),
  `:1574-1590` (`.panel`)

- [x] **Étape 1 : écrire la mesure qui échoue**
  Créer `hub/scripts/mesure-recouvrement.mjs` :
  ```js
  #!/usr/bin/env node
  /**
   * Le panneau recouvre-t-il le rack ? La question se pose à douze tailles, et
   * elle se répond au rectangle — pas à l'œil, qui pardonne dix-sept pixels et
   * pas cent vingt.
   */
  import { chromium } from 'playwright';

  const TAILLES = [
    [1920, 1080], [1440, 900], [1366, 768], [1280, 800], [1280, 720],
    [1180, 820], [1100, 700], [1024, 768], [960, 640], [900, 620],
    [390, 844], [320, 640],
  ];

  const url = process.argv[2] ?? 'http://localhost:5180';
  const nav = await chromium.launch();
  let fautes = 0;

  for (const [l, h] of TAILLES) {
    const page = await nav.newPage({ viewport: { width: l, height: h } });
    await page.goto(url);
    await page.click('.attract-hit');
    await page.waitForTimeout(2600);

    const { rack, panel } = await page.evaluate(() => ({
      rack: document.querySelector('.rack').getBoundingClientRect().toJSON(),
      panel: document.querySelector('.panel').getBoundingClientRect().toJSON(),
    }));

    const chevauche = Math.max(0, Math.round(rack.bottom - panel.top));
    if (chevauche > 0) {
      fautes += 1;
      console.error(`✗ ${l}×${h} — le panneau recouvre le rack de ${chevauche} px`);
    } else {
      console.log(`✓ ${l}×${h} — ${Math.round(panel.top - rack.bottom)} px entre les deux`);
    }
    await page.close();
  }

  await nav.close();
  process.exit(fautes === 0 ? 0 : 1);
  ```

- [x] **Étape 2 : le lancer, constater les sept**
  ```bash
  npm run dev &
  node scripts/mesure-recouvrement.mjs; echo "code = $?"
  ```
  Attendu : **sept lignes `✗`**, dont `✗ 900×620 — le panneau recouvre le rack
  de 120 px`, et `code = 1`.

- [x] **Étape 3 : les deux zones franches**
  Dans `styles.css`, `.frame` (ligne 678) :
  ```css
  .frame {
    /* … inchangé jusqu'à grid-template-rows … */
    /* La barre, le monde, la machine, les raccourcis.
       `minmax(0, 1fr)` sur la scène et `auto` sur la plaque : c'est la scène qui
       cède, jamais la plaque. Une plaque qui cède se met à recouvrir, et c'est
       très exactement le défaut qu'on vient de payer sept fois sur douze. */
    grid-template-rows: auto minmax(0, 1fr) auto auto;
  }
  ```
  `.stage` (ligne 856) — la scène ne déborde plus de sa piste :
  ```css
  .stage {
    position: relative;
    container-type: size;
    display: grid;
    place-items: center;
    min-height: 0;
    /* La scène est une fenêtre, pas un empilement : ce qui dépasse est coupé par
       elle et n'ira pas se poser sur la plaque. Le rack, dimensionné en `cqh`,
       s'y adapte de lui-même. */
    overflow: hidden;
    touch-action: pan-y;
    animation: psxJitter 0.14s steps(2) infinite;
  }
  ```
  `.panel` (ligne 1574) — la plaque devient opaque et vissée :
  ```css
  /* ============================ LA PLAQUE ================================

     « Le monde est derrière la vitre, la machine est devant. »

     La moitié haute est le ciel, le sol en fuite et les cartouches : décor,
     profondeur, mouvement. La moitié basse est une plaque d'acier anodisé
     **opaque** vissée sur le tube. Le contraste vit *entre* les deux zones,
     jamais à l'intérieur d'une zone — c'est la leçon que Tartopom a payée
     (« un accent ne s'emploie pas sur deux fonds ») et que le hub ne s'était
     pas appliquée à lui-même.
     ====================================================================== */

  .panel {
    position: relative;
    z-index: 40;
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: clamp(0.6rem, 1.4vw, 1.1rem);
    align-items: stretch;
    padding: clamp(0.7rem, 1.6vh, 1.1rem) clamp(0.9rem, 1.8vw, 1.4rem);
    /* Opaque, et pas « presque » : c'est ce qui règle d'un coup le contraste, le
       recouvrement et la hiérarchie. Aucune valeur de texte ne peut être juste
       sur un fond qui bouge. */
    background: linear-gradient(180deg, var(--acier) 0%, var(--nuit-tube) 100%);
    border-top: 3px solid var(--liseré, var(--menthe));
    border-radius: 4px 14px 0 0;
    animation: panelIn 0.5s var(--ease-rack) both;
  }

  /* Le verre dépoli de `.glass` n'a plus lieu d'être sur la plaque : elle est
     déjà opaque, et deux couches de verre l'une sur l'autre ne font qu'assombrir
     le texte. Les deux colonnes ne portent plus que leur padding. */
  .panel > .glass {
    border: 0;
    background: none;
    backdrop-filter: none;
    box-shadow: none;
  }
  ```

- [x] **Étape 4 : relancer la mesure**
  ```bash
  node scripts/mesure-recouvrement.mjs; echo "code = $?"
  ```
  Attendu : **douze `✓`**, `code = 0`.

- [x] **Étape 5 : inscrire la mesure dans les vérifications**
  Dans `hub/package.json` :
  ```json
  "check:recouvrement": "node scripts/mesure-recouvrement.mjs",
  "check": "npm run typecheck && npm test && npm run build"
  ```

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Fait de la fiche une plaque, et non plus une vitre sur le rack

  Le panneau recouvrait le rack à sept des douze tailles testées, jusqu'à cent
  vingt pixels, et « FICHE TECHNIQUE » s'écrivait par-dessus une cartouche. Ce
  n'était pas un réglage de couleur : c'était une erreur de matière. Le monde est
  derrière la vitre, la machine est devant — et le contraste vit entre les deux
  zones, jamais à l'intérieur d'une zone."
  ```

### Tâche C3 : le reflet ne passe plus sous le texte — P0

Mesuré deux fois, sur deux cartouches de palettes opposées : **4,02:1 hors
reflet, 1,57:1 sous le reflet, dans la même phrase**. Le coupable est
`.case-mirror` (`styles.css:1308-1340`), dessiné sous la cartouche donc **par
dessus la plaque**.

**Fichiers :**
- Modifier : `hub/src/styles.css:1-45` (la palette), `:1308-1320`
- Test : `hub/scripts/mesure-contraste.mjs`

- [x] **Étape 1 : déclarer la palette de la plaque** *(faite à la tâche C2, dont la plaque en avait besoin)*
  Dans `:root` (`styles.css:8-30`), après `--lime` :
  ```css
    /* La plaque : cinq couleurs, plus la couleur du jeu comme unique tache.
       Elles ne servent qu'à la moitié basse — le ciel garde les siennes. */
    --nuit-tube: #061826;
    --acier: #12303f;
    --menthe: #7fe9c8;
    --ambre: #ffcf4a;
    --phosphore: #f2f7f8;
  ```

- [x] **Étape 2 : écrire la mesure qui échoue**
  `hub/scripts/mesure-contraste.mjs` : pour chacune des onze cartouches, mettre
  la cartouche au centre, capturer le rectangle de `[data-testid=panel-blurb]`,
  et calculer le contraste minimal entre la couleur du texte et **chaque colonne
  de pixels du fond** sous la phrase. Le seuil est 4,5:1.
  ```js
  // Le cœur de la mesure : on ne compare pas le texte au fond « déclaré », on le
  // compare à ce qui est réellement peint dessous, colonne par colonne. C'est la
  // seule façon de voir un reflet qui passe.
  const pire = colonnes.reduce((min, c) => Math.min(min, contraste(encre, c)), Infinity);
  ```

- [x] **Étape 3 : le lancer, constater**
  ```bash
  node scripts/mesure-contraste.mjs
  ```
  Attendu : `✗ TBP-005 — pitch 1,57:1` et `✗ TBP-009 — pitch 1,57:1`.

- [x] **Étape 4 : le reflet s'arrête au bord de la scène**
  Le `overflow: hidden` posé sur `.stage` à la tâche C2 coupe déjà le reflet.
  Ce qui reste est de le rendre inoffensif dans la scène elle-même :
  ```css
  .case-mirror {
    position: absolute;
    top: 100%;
    left: 0;
    width: 100%;
    /* Le reflet ne descend plus que sur 55 % de la hauteur de la cartouche, au
       lieu de 100 %. Il disait « posé sur un sol brillant » ; sur cent pour
       cent il disait aussi « ce texte n'a pas de fond », à 1,57:1. */
    height: 55%;
    transform: scaleY(-1);
    opacity: 0;
    filter: blur(1.6px) saturate(0.8);
    mask-image: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.4) 70%, #000 100%);
    transition: opacity 0.5s ease;
    pointer-events: none;
  }
  ```

- [x] **Étape 5 : relancer, vérifier**
  ```bash
  node scripts/mesure-contraste.mjs; echo "code = $?"
  ```
  Attendu : onze `✓`, tous au-dessus de 4,5:1, `code = 0`.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Retire le reflet de sous le texte de la fiche

  Le pitch tombait de 4,02:1 à 1,57:1 dans la même phrase, à chaque cartouche,
  parce que le reflet de la coque était dessiné par-dessus le panneau. Aucune
  valeur de texte ne peut être juste sur un fond qui bouge : le reflet reste dans
  la scène, et il s'arrête où le sol s'arrête."
  ```

### Tâche C4 : l'état entre dans l'URL — P1

Le défaut d'usage le plus coûteux du hub : **aucun état n'est dans l'URL**, donc
rechargement et retour d'un jeu ramènent à l'attract, au boot et à la cartouche
n° 1, avec **2 182 ms** de cérémonie obligatoire à chaque aller-retour. Et c'est
aussi ce sur quoi `<LienArcade>` compte.

**Fichiers :**
- Créer : `hub/src/lib/hash.ts` + `hash.test.ts`
- Modifier : `hub/src/App.tsx:33-70`

- [x] **Étape 1 : écrire le test qui échoue**
  `hub/src/lib/hash.test.ts` :
  ```ts
  import { describe, expect, it } from 'vitest'
  import { GAMES } from '../data/games'
  import { idDepuisHash, hashDepuisId, indexDepuisHash } from './hash'

  describe("l'état dans l'URL", () => {
    it('lit un identifiant de cartouche', () => {
      expect(idDepuisHash('#TBP-005')).toBe('TBP-005')
      expect(idDepuisHash('#tbp-005')).toBe('TBP-005')
      expect(idDepuisHash('#/TBP-005')).toBe('TBP-005')
    })

    it("rend null sur tout ce qui n'est pas une cartouche", () => {
      for (const h of ['', '#', '#recherche', '#TBP-', '#TBP-9999', '#<script>'])
        expect(idDepuisHash(h), h).toBeNull()
    })

    it("rend l'index de la cartouche dans le rack affiché", () => {
      expect(indexDepuisHash('#TBP-003', GAMES)).toBe(2)
      // Un jeu masqué par rack.json n'est plus dans la liste : on retombe sur
      // la première cartouche plutôt que sur un index négatif.
      expect(indexDepuisHash('#TBP-003', [GAMES[0]])).toBe(0)
      expect(indexDepuisHash('#TBP-999', GAMES)).toBe(0)
    })

    it("écrit un hash qu'un jeu peut fabriquer sans nous lire", () => {
      expect(hashDepuisId('TBP-011')).toBe('#TBP-011')
    })
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec.** `npm test -- hash`.

- [x] **Étape 3 : l'implémentation**
  `hub/src/lib/hash.ts` :
  ```ts
  import type { Game } from '../data/games'

  /**
   * L'état du hub dans l'URL.
   *
   * `arcade.tombp.fr/#TBP-005` ouvre sur Bataillotom, sans cérémonie. C'est
   * partageable, rechargeable, et c'est ce que les onze jeux renvoient dans leur
   * lien retour : le parcours réel de quelqu'un qui essaie la collection est
   * hub → jeu → hub → jeu, et il coûtait 2 182 ms d'attract et de boot à chaque
   * retour, plus l'oubli systématique de la cartouche qu'on regardait.
   *
   * La forme est volontairement minuscule — un identifiant, rien d'autre — pour
   * qu'un jeu puisse la fabriquer sans dépendre de ce fichier.
   */

  const FORME = /^#\/?(TBP-\d{3})$/i

  export function idDepuisHash(hash: string): string | null {
    const m = FORME.exec(hash)
    return m ? m[1].toUpperCase() : null
  }

  export function hashDepuisId(id: string): string {
    return `#${id}`
  }

  /**
   * L'index de la cartouche dans le rack **affiché**, qui n'est pas toujours le
   * catalogue complet : `rack.json` peut en masquer. Un identifiant inconnu ou
   * masqué retombe sur la première, jamais sur -1.
   */
  export function indexDepuisHash(hash: string, rack: readonly Game[]): number {
    const id = idDepuisHash(hash)
    if (id === null) return 0
    const at = rack.findIndex((g) => g.id === id)
    return at >= 0 ? at : 0
  }
  ```

- [x] **Étape 4 : brancher `App.tsx`**
  Dans `hub/src/App.tsx`, remplacer les lignes 34 et 38 (`useState<Phase>` et
  `useState(0)`) par :
  ```tsx
    /*
     * Le rite d'entrée devient un rite de **première visite**.
     *
     * Mesuré : 2 182 ms entre le clic sur START et un rack utilisable, à chaque
     * chargement, alors que les onze jeux ramènent ici par un lien. La cérémonie
     * qui rend la première visite mémorable devenait un péage à chaque
     * aller-retour. On la garde entière la première fois, et une seule.
     *
     * Deux portes la sautent : une adresse qui nomme une cartouche (on revient
     * d'un jeu, ou on suit un lien partagé), et la marque laissée par une visite
     * précédente. Le premier geste, qui débloque le son, se capte aussi bien sur
     * le rack lui-même.
     */
    const [phase, setPhase] = useState<Phase>(() => {
      if (idDepuisHash(window.location.hash) !== null) return 'hub'
      try {
        return localStorage.getItem('tombp.deja-venu') === '1' ? 'hub' : 'attract'
      } catch {
        return 'attract'
      }
    })
    const [index, setIndex] = useState(() => indexDepuisHash(window.location.hash, GAMES))
  ```
  Puis, après l'effet qui charge `rack.json` (ligne 57-65), ajouter :
  ```tsx
    // Le rack affiché n'est pas toujours le catalogue : quand `rack.json`
    // arrive, l'index se recale sur l'identifiant de l'URL et pas sur un rang.
    useEffect(() => {
      setIndex(indexDepuisHash(window.location.hash, rack))
    }, [rack])

    // L'URL suit la cartouche, sans empiler d'entrées dans l'historique : les
    // flèches du rack ne sont pas une navigation, et remplir l'historique de
    // onze crans rendrait le bouton « précédent » inutilisable.
    useEffect(() => {
      if (phase !== 'hub') return
      const jeu = rack[index]
      if (jeu) window.history.replaceState(null, '', hashDepuisId(jeu.id))
    }, [phase, index, rack])

    // Le retour arrière du navigateur, et un lien collé dans la barre d'adresse.
    useEffect(() => {
      const surHash = () => setIndex(indexDepuisHash(window.location.hash, rack))
      window.addEventListener('hashchange', surHash)
      return () => window.removeEventListener('hashchange', surHash)
    }, [rack])

    // La marque de première visite s'écrit à l'arrivée sur le rack, pas au clic
    // sur START : quelqu'un qui recharge pendant le boot n'a rien vu.
    useEffect(() => {
      if (phase !== 'hub') return
      try {
        localStorage.setItem('tombp.deja-venu', '1')
      } catch {
        /* tant pis : il reverra la cérémonie, ce n'est pas une faute grave */
      }
    }, [phase])
  ```

- [x] **Étape 5 : la moitié qui manquait de la transition**
  Toujours dans `App.tsx`, monter le rideau à l'arrivée quand on saute la
  cérémonie — c'est le geste 7 du rapport (« l'arrivée ») :
  ```tsx
  import { Rideau } from '@tombp/arcade'
  // …
  {phase === 'hub' && sauteLaCeremonie && <Rideau sens="ouverture" />}
  ```
  où `sauteLaCeremonie` est mémorisé au premier rendu
  (`useRef(idDepuisHash(window.location.hash) !== null)`).

- [x] **Étape 6 : lancer et mesurer**
  ```bash
  npm test -- hash
  npm run dev &
  node -e "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const t=Date.now();await p.goto('http://localhost:5180/#TBP-005');await p.waitForSelector('.case.is-active');console.log('retour d\'un jeu :',Date.now()-t,'ms');console.log('cartouche :',await p.locator('.case.is-active .cart-title').textContent());await b.close()})()"
  ```
  Attendu : **moins de 600 ms**, et `cartouche : BATAILLOTOM`. Vérifier aussi
  qu'un rechargement (F5) reste sur la même cartouche.

- [x] **Étape 7 : commit**
  ```bash
  git commit -am "Met l'état du rack dans l'URL, et fait du boot un rite de première visite

  Onze jeux ramènent ici par un lien, et chaque retour coûtait 2 182 ms d'attract
  et de boot pour retomber sur la première cartouche. La cérémonie reste entière
  la première fois — c'est elle qui rend la visite mémorable — puis s'efface.
  #TBP-005 ouvre sur Bataillotom : partageable, rechargeable, et c'est ce que les
  jeux renverront."
  ```

### Tâche C5 : la pagination monte sur la plaque — P1

La barre de pagination traverse la cartouche active à **11 des 12 tailles**, et
elle est posée exactement sur le bandeau « ◆ TOMBP · TBP-001 » — le seul endroit
où la cartouche porte son numéro, celui-là même qui est le fil de la collection.
Cause : `.pager` est en `position: absolute; bottom: 0` **dans la scène**
(`styles.css:1527-1545`).

**Fichiers :**
- Modifier : `hub/src/styles.css:1527-1572`, `hub/src/App.tsx:346-363`

- [x] **Étape 1 : sortir la pagination de la scène**
  Dans `App.tsx`, déplacer le bloc `<div className="pager">` (lignes 346-363)
  **hors** de `<main className="stage">`, juste avant `<InfoPanel …>` — donc
  dans la grille de `.frame`, entre la scène et la plaque.

- [x] **Étape 2 : la reposer sur la plaque**
  ```css
  /* La pagination vit sur la plaque, pas sur la marchandise. Elle était posée
     exactement sur le bandeau « TOMBP · TBP-00x » de la coque — le seul endroit
     où la cartouche porte son numéro, qui est le fil de toute la collection. */
  .pager {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.55rem;
    padding: 0.3rem 0.85rem;
    border: 0;
    background: none;
    backdrop-filter: none;
    box-shadow: none;
  }
  ```
  (supprimer `position`, `bottom`, `left`, `translate`, `z-index`,
  `border-radius`.)

- [x] **Étape 3 : mesurer**
  Étendre `scripts/mesure-recouvrement.mjs` d'un second contrôle : le rectangle
  de `.pager` ne croise celui de `.case.is-active` à aucune des douze tailles.
  ```bash
  node scripts/mesure-recouvrement.mjs; echo "code = $?"
  ```
  Attendu : `code = 0`, avec une ligne `✓ … pagination hors cartouche` par
  taille.

- [x] **Étape 4 : commit**
  ```bash
  git commit -am "Fait monter la pagination sur la plaque

  Elle traversait la cartouche active à onze des douze tailles, posée pile sur le
  bandeau qui porte le numéro de série — le seul fil qui dit « même famille »
  avant toute couleur."
  ```

### Tâche C6 : le rack devient audible et le focus cesse de se perdre — P1

Trois défauts d'accessibilité, un seul endroit : `role="listbox"` sans un seul
`role="option"` (0 mesuré) ; **aucune région live** (0 mesurée), donc changer de
cartouche est silencieux ; et le focus perdu au changement d'écran.

**Fichiers :**
- Modifier : `hub/src/App.tsx:325-338`, `:254-263`
- Modifier : `hub/src/components/Cartridge.tsx:38-62`
- Test : `hub/src/App.test.tsx` (créé ici)

- [x] **Étape 1 : écrire le test qui échoue**
  `hub/src/App.test.tsx` :
  ```tsx
  import { render, screen } from '@testing-library/react'
  import userEvent from '@testing-library/user-event'
  import { describe, expect, it } from 'vitest'
  import { App } from './App'

  describe('le rack, pour qui ne le voit pas', () => {
    it('est une vraie liste : chaque cartouche est une option, une seule est choisie', () => {
      window.location.hash = '#TBP-001'
      render(<App />)
      const options = screen.getAllByRole('option')
      expect(options).toHaveLength(11)
      expect(options.filter((o) => o.getAttribute('aria-selected') === 'true')).toHaveLength(1)
    })

    it('annonce la cartouche où l\'on arrive, sans quoi on tourne à l\'aveugle', async () => {
      window.location.hash = '#TBP-001'
      render(<App />)
      const annonce = screen.getByRole('status')
      expect(annonce).toHaveTextContent(/BELOTOM/i)
      await userEvent.keyboard('{ArrowRight}')
      expect(annonce).toHaveTextContent(/WOLFENSTOM/i)
      expect(annonce).toHaveTextContent(/2 sur 11/i)
    })
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec.** Attendu : `Unable to find role
  "option"`.

- [x] **Étape 3 : la liste devient une liste**
  Dans `Cartridge.tsx`, ligne 39-62, remplacer sur le `<button>` :
  ```tsx
        role="option"
        aria-selected={active}
  ```
  et **retirer** `aria-current={active}` — le rapport le dit : « `aria-current`
  sur un bouton n'a pas ce sens ».
  Dans `App.tsx:325`, garder `role="listbox"` : il devient légitime.

- [x] **Étape 4 : la région live**
  Dans `App.tsx`, juste après `<div className="rack" …>…</div>` :
  ```tsx
            {/* Changer de cartouche mettait tout le panneau à jour en silence :
                zéro élément aria-live dans le document, mesuré. Un utilisateur
                non voyant pouvait tourner le rack sans jamais savoir où il
                était arrivé. Une seule phrase, polie, pas assertive : on
                n'interrompt pas quelqu'un qui lit la fiche. */}
            <p className="sr-only" role="status" aria-live="polite">
              {game.title}, {game.subtitle}. Cartouche {index + 1} sur {N}.
            </p>
  ```

- [x] **Étape 5 : le focus se rattrape**
  Dans `App.tsx`, ajouter :
  ```tsx
    // Au clic sur START, l'élément focalisé est démonté et rien ne reprend le
    // focus : le Tab suivant repart au milieu du document. On donne le focus à
    // la cartouche active dès qu'elle existe.
    useEffect(() => {
      if (phase !== 'hub') return
      const active = rackRef.current?.querySelector<HTMLElement>('.case.is-active')
      active?.focus({ preventScroll: true })
    }, [phase])
  ```

- [x] **Étape 6 : la pagination sort de l'ordre de tabulation**
  Seize tabulations pour atteindre « LANCER LE DISQUE », dont onze pastilles de
  13×13 px. Les pastilles restent cliquables à la souris et sortent du chemin du
  clavier, où les flèches font déjà le travail :
  ```tsx
                className={`pip ${i === index ? 'on' : ''}`}
                tabIndex={-1}
  ```
  et ajouter au-dessus du bloc :
  ```tsx
            {/* Les pastilles ne sont pas dans l'ordre de tabulation : les flèches
                font déjà le travail, elles, et onze arrêts sur des cibles de
                treize pixels avant l'action principale est une taxe, pas une
                aide. Elles restent cliquables. */}
  ```

- [x] **Étape 7 : lancer, vérifier**
  ```bash
  npm test -- App
  node scripts/tabcheck.mjs http://localhost:5180
  ```
  Attendu : `Tests 2 passed (2)`, et **5 tabulations** au lieu de 16 pour
  atteindre « LANCER LE DISQUE ».

- [x] **Étape 8 : commit**
  ```bash
  git commit -am "Rend le rack audible, et lui redonne le focus

  role=\"listbox\" sans un seul role=\"option\", zéro région live, et le focus perdu
  au changement d'écran : on pouvait tourner le rack entier sans jamais savoir où
  l'on était arrivé. Les onze pastilles sortent aussi du chemin du clavier — seize
  arrêts avant l'action principale, dont onze sur des cibles de treize pixels."
  ```

### Tâche C7 : 320 px cesse d'être cassé — P1

Constaté sur `32-320x640.png` : « CHERCHER » **coupé en deux** par la pastille
de volume (« CHER|CHER »), la marque sur deux lignes qui bute dessus, « LANCER
LE DISQUE » sur deux lignes, et les colonnes `.nav` de **228 px de haut** posées
sur les cartouches voisines. Même collision en paysage (844×390).

La cause de la coupure : `.volume-bar` est en `position: fixed`
(`volume-bar.css:16-18`, `top: clamp(3.4rem, 8vh, 5.2rem)`), donc hors de la
grille — à 320 px elle atterrit sur le bouton « CHERCHER » de la barre du haut.

**Fichiers :**
- Modifier : `hub/src/components/volume-bar.css:15-35`
- Modifier : `hub/src/styles.css` (`.topbar` ligne 774, `.nav` ligne 2596,
  `.launch`)
- Modifier : `hub/src/App.tsx:252` (`<VolumeBar>` passe en `inline`)

- [x] **Étape 1 : écrire la mesure qui échoue**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games"
  npm run audit:mobile -- http://localhost:5180 --clic ".attract-hit"
  ```
  Attendu : ÉCHEC sur le point 3 (« rien ne se chevauche ») et sur le point 8
  (« aucun rectangle ne sort de l'écran »), avec `.search-open` et `.nav` nommés.

- [x] **Étape 2 : la barre de son rentre dans la barre du haut**
  Dans `App.tsx:252`, remplacer :
  ```tsx
        <VolumeBar masquee={phase === 'attract' || searching || launching} />
  ```
  par un placement dans `<header className="topbar">`, après `.sysinfo` :
  ```tsx
            <VolumeBar inline masquee={phase === 'attract' || searching || launching} />
  ```
  Le mode `inline` existe déjà (`VolumeBarProps.inline`, ligne 31) et retire le
  positionnement fixe — il a été écrit pour ce cas exact et n'était pas employé.

- [x] **Étape 3 : la barre du haut cède au lieu de couper**
  ```css
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem 1rem;
    /* Elle s'enroule au lieu de déborder. Un `shrink-0` ne crée pas de place, il
       choisit seulement qui n'en aura pas — et il faut toujours désigner ce qui
       rétrécit (`docs/mobile.md`, point 8). Ici c'est la marque. */
    flex-wrap: wrap;
    padding-bottom: 0.55rem;
    border-bottom: 1px solid var(--glass-line);
  }

  .brand {
    min-width: 0;
    flex: 1 1 auto;
  }

  .brand-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Ce qui se touche ne rétrécit pas et ne se coupe pas. */
  .search-open,
  .volume-bar {
    flex: 0 0 auto;
  }

  .search-open span:last-child {
    white-space: nowrap;
  }
  ```

- [x] **Étape 4 : les montants de navigation cessent d'être des colonnes**
  À 320 px, `.nav` fait 46 × 228 px et se pose sur les cartouches voisines.
  ```css
  @media (max-width: 420px) {
    /* Le montant garde ses 44 px de large — c'est une cible — mais cesse d'être
       une colonne de 228 px posée sur la marchandise. */
    .nav {
      height: 56px;
      top: auto;
      bottom: 0.4rem;
    }

    /* Deux lignes pour « LANCER LE DISQUE » à 320 px : le libellé se raccourcit
       plutôt que de se plier. Le libellé long part dans le `title`, il ne va pas
       à la poubelle (`docs/mobile.md`, « replier n'est pas supprimer »). */
    .launch-text {
      font-size: 0.9rem;
      letter-spacing: 0.06em;
    }

    .launch-key {
      display: none;
    }
  }
  ```

- [x] **Étape 5 : relancer l'audit mobile**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games"
  npm run audit:mobile -- http://localhost:5180 --clic ".attract-hit"
  ```
  Attendu : les huit points **verts**, aux trois formats (390×844, 360×800,
  820×1180). Puis à 320 px, à la main :
  ```bash
  node -e "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:320,height:640},hasTouch:true,isMobile:true});await p.goto('http://localhost:5180/#TBP-001');await p.waitForTimeout(900);console.log('scrollW',await p.evaluate(()=>document.documentElement.scrollWidth),'innerW',320);await p.screenshot({path:'.shots/320.png',fullPage:true});await b.close()})()"
  ```
  Attendu : `scrollW 320`, et sur la capture : « CHERCHER » entier, la marque sur
  une ligne, le bouton de lancement sur une ligne, aucun montant sur une
  cartouche.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Répare la mise en page à 320 px et en paysage

  « CHERCHER » était coupé en deux par la pastille de volume, la marque passait
  sur deux lignes et butait dessus, le bouton de lancement aussi, et les montants
  de navigation faisaient 228 px de haut posés sur les cartouches voisines. Le
  mode `inline` de la barre de son existait depuis le début et n'avait jamais
  servi : c'est exactement ce cas qu'il attendait."
  ```

### Tâche C8 : les trois cartouches qui mentent sur leur jeu — P1

Six palettes justes, deux approximatives, **trois fausses** (comparaison de
`games.ts` aux variables CSS réelles des onze jeux) :

| Jeu | Cartouche d'aujourd'hui | Le jeu, réellement |
|---|---|---|
| MastomMind | bleu-violet `#2b2f6b` + rose `#ff4d8d` | `--neon: #22e2f5` (**cyan**), `--signal: #ff45a8` |
| Bataillotom | marine `#1f2a5e` + coque rouge `#c0202b` | `--color-felt-500: #1d5734` (**tapis vert**) + `--color-gold: #d9a53c` |
| Rafalotom | violet prune `#4a2472` + jade `#2fe3a8` | `--fond: #000`, `--accent: #41a6f6` (**bleu**) |

**La vraie palette viendra des refontes.** La synthèse fixe déjà les identités
d'arrivée : Bataillotom « le bar de Corte » (zinc `#1A1614` · néon `#E8613C`),
MastomMind « la salle d'écoute, 1974 » (acier `#12151a` · phosphore `#7dff9c`),
Rafalotom « la coulée de nuit » (`#0b0a10` · coulée `#ff8a1e`). Les toucher ici
serait les toucher deux fois.

**Ce qu'on pose donc est une valeur intermédiaire**, tirée des variables CSS que
l'audit a relevées dans chaque jeu — les captures d'audit n'étant pas dans le
dépôt (`.gitignore` exclut `*.png`), c'est ce relevé qui est la source. Chaque
valeur satisfait trois conditions : elle existe vraiment dans le jeu
d'aujourd'hui, elle est distincte des dix voisines dans le rack, et **la coque
est déjà celle de la future identité** — c'est la partie qui ne rebougera pas.

**Fichiers :**
- Modifier : `hub/packages/arcade/src/fiches.ts` (les trois entrées)
- Test : `hub/packages/arcade/src/fiches.test.ts` (une assertion de plus)

- [x] **Étape 1 : le test qui échoue**
  Ajouter dans `fiches.test.ts` :
  ```ts
  it('ne donne pas deux fois la même coque à deux cartouches', () => {
    const coques = FICHES.map((f) => (f.palette.shell ?? f.palette.base).toLowerCase())
    expect(new Set(coques).size).toBe(coques.length)
  })

  it('porte la couleur signature des trois jeux que le rack travestissait', () => {
    // Relevé dans les variables CSS de chaque jeu, à l'audit du 8 septembre.
    expect(fiche('TBP-004').palette.glow.toLowerCase()).toBe('#22e2f5') // --neon
    expect(fiche('TBP-005').palette.base.toLowerCase()).toBe('#1d5734') // --color-felt-500
    expect(fiche('TBP-009').palette.accent.toLowerCase()).toBe('#41a6f6') // --accent
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec.** `npm test -w @tombp/arcade -- fiches`.

- [x] **Étape 3 : les trois palettes**
  Dans `fiches.ts`, remplacer les trois lignes `palette:` et leurs commentaires :
  ```ts
      // MastomMind — le cyan signature était absent de la cartouche : le jeu est
      // bleu-violet dans le rack et cyan à l'arrivée, donc l'arrivée se lit comme
      // un changement de site. Le projecteur reprend `--neon: #22e2f5`, que
      // personne d'autre ne porte, et la coque prend l'acier de la future
      // identité (« la salle d'écoute, 1974 ») — c'est la part qui ne rebougera
      // pas à la refonte.
      palette: { ink: '#eaf1ff', base: '#1b2740', glow: '#22e2f5', accent: '#ff45a8', shell: '#12151a' },
  ```
  ```ts
      // Bataillotom — la cartouche annonçait marine et rouge urgence ; le jeu est
      // un tapis vert et de l'or, `--color-felt-500: #1d5734` et
      // `--color-gold: #d9a53c`. Aucune couleur commune, donc.
      //
      // Le vrai problème qu'on ne règle pas ici : Belotom et Bataillotom se
      // ressemblent trop *dans la réalité* — deux jeux de cartes sur tapis vert
      // et or — et le rack le réglait en travestissant l'un des deux. On les
      // sépare autrement : Belotom garde son vert vif et sa coque bordeaux,
      // Bataillotom prend le vert sombre et le presque-noir de sa future identité
      // (« le bar de Corte », zinc #1A1614). Deux verts, deux profondeurs.
      palette: { ink: '#f6f2e8', base: '#1d5734', glow: '#f3ca70', accent: '#d9a53c', shell: '#08180e' },
  ```
  ```ts
      // Rafalotom — violet prune et jade contre un jeu qui est noir et bleu :
      // `--fond: #000`, `--accent: #41a6f6`. Le commentaire d'origine assumait le
      // choix (« personne n'y porte le violet »), c'est-à-dire que la couleur
      // avait été choisie pour la lisibilité du rack et non pour ressembler au
      // jeu. Le prix était une arrivée qui se lit comme un changement de site.
      //
      // La coque prend `#0b0a10`, la nuit de la future identité (« la coulée de
      // nuit ») : aucune autre cartouche n'est presque noire, donc la vignette
      // reste identifiable sans mentir.
      palette: { ink: '#f4f4f4', base: '#101820', glow: '#8fd0ff', accent: '#41a6f6', shell: '#0b0a10' },
  ```

- [x] **Étape 4 : lancer, vérifier**
  ```bash
  npm test -w @tombp/arcade -- fiches
  npm test
  ```
  Attendu : `Tests 7 passed`, et les tests du hub verts.

- [x] **Étape 5 : vérifier à l'œil que le rack reste lisible**
  ```bash
  npm run dev &
  node -e "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();for(const id of ['TBP-004','TBP-005','TBP-009']){const p=await b.newPage({viewport:{width:1280,height:800}});await p.goto('http://localhost:5180/#'+id);await p.waitForTimeout(1200);await p.screenshot({path:'.shots/rack-'+id+'.png'});await p.close()}await b.close()})()"
  ```
  À regarder : les trois cartouches se distinguent-elles encore de leurs voisines
  en vignette ? MastomMind (`#12151a`) et Rafalotom (`#0b0a10`) sont deux coques
  sombres — vérifier qu'elles ne se confondent pas au centre du rack. Si elles se
  confondent, c'est une **question pour Tom**, pas une décision d'exécutant.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Rend aux trois cartouches menteuses la couleur de leur jeu

  Bataillotom s'annonçait marine et rouge sur un jeu de tapis vert, Rafalotom
  violet et jade sur un jeu noir et bleu, MastomMind sans son cyan. On choisit une
  boîte violette, on arrive sur un jeu noir, et l'arrivée se lit comme un
  changement de site. Les valeurs posées sont celles relevées dans les variables
  CSS de chaque jeu, avec la coque de la future identité — c'est la part qui ne
  rebougera pas à la refonte."
  ```

### Tâche C9 : les contrastes passent le seuil AA — P1

Mesurés au pixel : « FICHE TECHNIQUE » **2,10:1**, sous-titre **3,75:1**, pitch
**4,07:1**. Le 2,10 est causé par la superposition (tâche C2) ; les deux autres
sont des couleurs.

**Fichiers :**
- Modifier : `hub/src/styles.css` (`.stats-caption`, `.panel-sub`, `.spec dt`)

- [x] **Étape 1 : mesurer**
  ```bash
  node scripts/mesure-contraste.mjs --tous
  ```
  Étendre le script de la tâche C3 à quatre sélecteurs :
  `.stats-caption`, `.panel-sub`, `[data-testid=panel-blurb]`, `.spec dt`.
  Attendu : trois `✗`.

- [x] **Étape 2 : les couleurs** — *sans objet à l'exécution : la plaque opaque
  de C2 a suffi, les quatre textes mesurent entre 8,6:1 et 13,8:1 sur les onze
  cartouches. Les couleurs ci-dessous ne sont pas posées.*
  ```css
  /* Sur la plaque opaque, l'encre peut enfin être choisie : elle n'a plus qu'un
     seul fond. `--ink-dim` était réglé pour du verre sur du ciel, où il fallait
     rester discret ; sur de l'acier il est simplement illisible. */
  .stats-caption,
  .spec dt {
    color: var(--ambre);
  }

  .panel-sub {
    color: var(--phosphore);
    opacity: 0.86;
  }
  ```

- [x] **Étape 3 : relancer**
  ```bash
  node scripts/mesure-contraste.mjs --tous; echo "code = $?"
  ```
  Attendu : quatre `✓`, tous ≥ 4,5:1, `code = 0`.

- [x] **Étape 4 : inscrire la mesure dans `check`**
  Dans `hub/package.json` : `"check:contraste": "node scripts/mesure-contraste.mjs --tous"`.

- [x] **Étape 5 : commit**
  ```bash
  git commit -am "Remonte les trois contrastes de la fiche au-dessus du seuil

  2,10:1 pour « FICHE TECHNIQUE », 3,75:1 pour le sous-titre, 4,07:1 pour le
  pitch. Deux d'entre eux se règlent maintenant à la couleur, parce que la plaque
  opaque a rendu possible ce qui ne l'était pas sur du verre : choisir une encre
  qui n'a qu'un seul fond."
  ```

### Tâche C10 : les faits avant la fiche technique

VITESSE 062 · TACTIQUE 094 · CHAOS 071 · **AMITIÉ 018** occupent toute la
colonne droite, sur les onze cartouches — la moitié de la surface d'information
— et survivent sur mobile alors que le pitch, lui, était supprimé. Les faits qui
aident à choisir n'y sont nulle part : combien de temps dure une partie ?
faut-il des amis connectés ? est-ce jouable au doigt ?

**Fichiers :**
- Modifier : `hub/packages/arcade/src/fiches.ts` (le type et les onze entrées)
- Modifier : `hub/src/components/InfoPanel.tsx:56-74`
- Test : `hub/packages/arcade/src/fiches.test.ts`,
  `hub/src/components/InfoPanel.test.tsx`

- [x] **Étape 1 : le test qui échoue**
  Dans `fiches.test.ts` :
  ```ts
  it('dit les trois faits qui aident à choisir', () => {
    for (const f of FICHES) {
      expect(f.faits.duree, f.id).toMatch(/min/)
      expect(f.faits.ensemble, f.id).toBeTruthy()
      expect(['doigt', 'clavier', 'les deux'], f.id).toContain(f.faits.commande)
    }
  })
  ```
  Dans `InfoPanel.test.tsx` :
  ```tsx
  it('montre les trois faits avant les quatre barres', () => {
    render(<InfoPanel game={GAMES[0]} onLaunch={() => {}} />)
    const faits = screen.getByTestId('panel-faits')
    const stats = screen.getByTestId('panel-stats')
    expect(faits.compareDocumentPosition(stats) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  ```

- [x] **Étape 2 : lancer, vérifier l'échec.**

- [x] **Étape 3 : le type et les données**
  Dans `fiches.ts`, ajouter à l'interface `Fiche` :
  ```ts
    /**
     * Les trois faits qui décident, et que les quatre barres ne disaient pas.
     *
     * VITESSE 062 · TACTIQUE 094 · AMITIÉ 018 : c'est drôle une fois, c'est un
     * décor la deuxième, et cela occupait la moitié de la surface
     * d'information. Ce qu'on cherche vraiment avant de cliquer, c'est combien
     * de temps ça prend, s'il faut quelqu'un d'autre, et si ça se joue au doigt.
     */
    faits: {
      /** « 5 min », « 10 à 20 min ». Mesurée, pas devinée. */
      duree: string
      /** « seul », « à 2, avec des robots », « à 4, tous connectés ». */
      ensemble: string
      commande: 'doigt' | 'clavier' | 'les deux'
    }
  ```
  Puis renseigner les onze. Les valeurs de départ, à corriger au fil des
  refontes qui mesureront vraiment (les audits donnent déjà Lutom ≈ 50 min et
  Belotom 92 s de temps machine par donne) :
  ```
  TBP-001 Belotom     { duree: '20 à 30 min', ensemble: 'à 4, tous connectés',        commande: 'les deux' }
  TBP-002 Wolfenstom  { duree: '10 à 30 min', ensemble: 'seul',                        commande: 'clavier'  }
  TBP-003 Lutom       { duree: '15 à 50 min', ensemble: 'à 2 à 4, tous connectés',     commande: 'les deux' }
  TBP-004 MastomMind  { duree: '5 à 10 min',  ensemble: 'à 2, tous connectés',         commande: 'les deux' }
  TBP-005 Bataillotom { duree: '5 à 15 min',  ensemble: 'à 2 à 8, tous connectés',     commande: 'doigt'    }
  TBP-006 Yamstom     { duree: '15 à 25 min', ensemble: 'à 2 à 6, tous connectés',     commande: 'les deux' }
  TBP-007 Motustom    { duree: '5 à 10 min',  ensemble: 'à 2, tous connectés',         commande: 'clavier'  }
  TBP-008 Puzzlotom   { duree: '10 à 40 min', ensemble: 'seul ou à 6, tous connectés', commande: 'les deux' }
  TBP-009 Rafalotom   { duree: '3 à 5 min',   ensemble: 'seul',                        commande: 'clavier'  }
  TBP-010 Rythmotom   { duree: '3 min',       ensemble: 'seul',                        commande: 'les deux' }
  TBP-011 Tartopom    { duree: '5 min',       ensemble: 'seul',                        commande: 'les deux' }
  ```
  **Ces onze durées sont des estimations de lecture de code**, pas des mesures.
  Chaque plan de refonte mesure la sienne par simulation et corrige la ligne :
  c'est écrit dans « Ce que ce plan ne fait pas ».

- [x] **Étape 4 : la fiche les montre en premier**
  Dans `InfoPanel.tsx`, avant `<p className="stats-caption">` :
  ```tsx
        {/* Trois faits d'abord : durée d'une partie, seul ou à plusieurs, au
            doigt ou au clavier. Les quatre barres viennent après, et
            redeviennent ce qu'elles sont — une plaisanterie de fiche de
            bagnole, à leur place et pas au centre. */}
        <ul className="panel-faits" data-testid="panel-faits">
          <li>
            <span className="fait-cle">DURÉE</span>
            <span className="fait-val">{game.faits.duree}</span>
          </li>
          <li>
            <span className="fait-cle">AVEC</span>
            <span className="fait-val">{game.faits.ensemble}</span>
          </li>
          <li>
            <span className="fait-cle">AU</span>
            <span className="fait-val">{game.faits.commande}</span>
          </li>
        </ul>
  ```
  et ajouter `data-testid="panel-stats"` sur `<ul className="stats">`.
  Dans `styles.css`, `.panel-faits` en `display: grid; gap: 0.25rem`, les clés en
  `--ambre` et `var(--font-mono)`, les valeurs en `--phosphore` ; et les quatre
  barres passent à `opacity: 0.72` avec `font-size: 0.62rem` sur les libellés.

- [x] **Étape 5 : lancer, vérifier.** `npm test` → tout vert.

- [x] **Étape 6 : commit**
  ```bash
  git commit -am "Met les faits avant la plaisanterie sur la fiche

  VITESSE 062 · TACTIQUE 094 · AMITIÉ 018 occupaient la moitié de la surface
  d'information sur les onze cartouches, et survivaient sur mobile là où le pitch
  était supprimé. Combien de temps dure une partie, faut-il quelqu'un d'autre,
  est-ce jouable au doigt : voilà ce qu'on cherche avant de cliquer. Les barres
  restent, plus petites, à leur place."
  ```

### Tâche C11 : le rack montre sept cartouches, et une bande sur mobile

Mesuré : **5 cartouches visibles sur 11** (`opacity !== 0`), soit six jeux — la
majorité du catalogue — qui n'existent pas à l'écran. Et sur mobile les
pastilles disparaissent (`pointer: coarse`, choix assumé et documenté), donc il
ne reste que le compteur : on ne sait plus combien il y en a devant, ni derrière.

**Fichiers :**
- Modifier : `hub/src/components/Cartridge.tsx:50`
- Créer : `hub/src/lib/anneau.ts` + `anneau.test.ts`
- Modifier : `hub/src/App.tsx:24-29, 327`
- Modifier : `hub/src/styles.css` (`.pager` sous `pointer: coarse`)

- [x] **Étape 1 : sortir `ringOffset` et le tester**
  `ringOffset` est le cœur géométrique du carrousel — il décide quelle cartouche
  est à quelle distance sur l'anneau — il vit dans `App.tsx:25`, n'est appelé
  qu'une fois, et n'est couvert par **aucun test** (P2 du rapport).
  Créer `hub/src/lib/anneau.test.ts` :
  ```ts
  import { describe, expect, it } from 'vitest'
  import { ecartAnneau, VISIBLES } from './anneau'

  describe("l'anneau", () => {
    it('rend zéro pour la cartouche choisie', () => {
      expect(ecartAnneau(3, 3, 11)).toBe(0)
    })

    it('prend toujours le plus court des deux chemins', () => {
      expect(ecartAnneau(10, 0, 11)).toBe(-1)
      expect(ecartAnneau(1, 0, 11)).toBe(1)
      expect(ecartAnneau(6, 0, 11)).toBe(-5)
      expect(ecartAnneau(5, 0, 11)).toBe(5)
    })

    it('tient sur un rack de un, de deux et de trois', () => {
      expect(ecartAnneau(0, 0, 1)).toBe(0)
      expect(ecartAnneau(1, 0, 2)).toBe(-1)
      expect(ecartAnneau(2, 0, 3)).toBe(-1)
    })

    it('montre sept cartouches et pas cinq', () => {
      expect(VISIBLES).toBe(3.4)
    })
  })
  ```
  Créer `hub/src/lib/anneau.ts` :
  ```ts
  /** Distance signée la plus courte entre deux index sur un anneau de `n`. */
  export function ecartAnneau(i: number, index: number, n: number): number {
    let d = (((i - index) % n) + n) % n
    if (d > n / 2) d -= n
    return d
  }

  /**
   * Jusqu'où le rack montre sa marchandise.
   *
   * 2,6 donnait cinq cartouches sur onze : six jeux, la majorité du catalogue,
   * n'existaient pas à l'écran. Un rack qui cache 55 % de ce qu'il vend n'est pas
   * un rack, c'est une vitrine à un article. 3,4 en montre sept — la septième
   * n'est qu'une tranche, et c'est exactement ce qu'il faut : elle dit « il y en
   * a d'autres » sans réclamer d'être lue.
   */
  export const VISIBLES = 3.4
  ```
  Dans `App.tsx`, supprimer `ringOffset` (lignes 24-29) et importer
  `ecartAnneau` ; dans `Cartridge.tsx:50`, remplacer `dist > 2.6 ? 0 : 1` par :
  ```tsx
          opacity: dist > VISIBLES ? 0 : Math.max(0.25, 1 - Math.max(0, dist - 2) * 0.5),
  ```

- [x] **Étape 2 : la bande de progression sur mobile**
  Dans `styles.css`, sous `@media (pointer: coarse)` (ligne ~2650), remplacer
  la disparition des pastilles par une bande :
  ```css
    /* Les pastilles font 13 px : elles ne sont pas des cibles, et elles
       disparaissaient donc au doigt. Mais il ne restait que le compteur, et l'on
       ne savait plus combien il y en a devant ni derrière. Une bande le dit sans
       rien demander à personne. */
    .pip {
      width: 100%;
      height: 3px;
      transform: none;
      border: 0;
      border-radius: 0;
      background: rgba(255, 255, 255, 0.14);
    }

    .pager {
      gap: 3px;
      padding: 0.5rem 1rem;
    }
  ```

- [x] **Étape 3 : lancer, compter**
  ```bash
  npm test -- anneau
  node -e "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});await p.goto('http://localhost:5180/#TBP-006');await p.waitForTimeout(1400);console.log('visibles :',await p.evaluate(()=>[...document.querySelectorAll('.case')].filter(e=>getComputedStyle(e).opacity!=='0').length),'/ 11');await b.close()})()"
  ```
  Attendu : `Tests 4 passed`, et `visibles : 7 / 11`.

- [x] **Étape 4 : commit**
  ```bash
  git commit -am "Montre sept cartouches au lieu de cinq, et une bande au doigt

  Six jeux sur onze — la majorité du catalogue — n'existaient tout simplement pas
  à l'écran. Un rack qui cache 55 % de sa marchandise n'est pas un rack, c'est une
  vitrine à un article. Au passage, la géométrie de l'anneau sort d'App.tsx et
  reçoit enfin les tests qu'elle n'avait jamais eus."
  ```

---

## Partie D — la vérification finale

### Tâche D1 : tout est vert, à la racine comme dans le paquet

- [x] **Étape 1 : le hub, entièrement**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  npm run typecheck
  npm test
  npm run build
  ```
  Attendu : `0 erreur`, **au moins 31 + 42 tests verts** (les 31 d'origine, plus
  ceux du paquet et les tests de rendu), build en moins de 3 s.

- [x] **Étape 2 : vérifier que `npm test` lance bien tous les espaces de travail**
  Plusieurs audits ont trouvé des paquets oubliés par le `test` de la racine.
  ```bash
  npm test 2>&1 | grep -c "Test Files"
  npm test -w @tombp/arcade 2>&1 | tail -3
  ```
  Si `npm test` à la racine du hub ne lance pas le paquet, corriger :
  ```json
  "test": "vitest run && npm run test -w @tombp/arcade",
  "check": "npm run typecheck && npm run test && npm run build && npm run check:recouvrement && npm run check:contraste"
  ```
  et relancer `npm run check`. Attendu : vert de bout en bout.

- [x] **Étape 3 : Rythmotom**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/Rythmotom"
  npm run check
  node scripts/verifier-purete-depot.mjs; echo "code = $?"
  ```
  Attendu : `code = 0` **si la tâche A2 a été lancée par Tom**, sinon `code = 1`
  avec la seule ligne d'historique — ce qui est l'état attendu tant qu'il ne
  l'a pas lancée.

- [x] **Étape 4 : commit s'il reste quelque chose**
  ```bash
  git commit -am "Fait passer le check racine par tous les espaces de travail"
  ```

**Mesuré le 13 septembre 2026.** `npm run check` est vert de bout en bout :
`0 erreur` au typecheck, **96 tests verts — 44 en 7 fichiers à la racine, 52 en
9 fichiers dans le paquet** — bien au-delà des 31 + 42 attendus, et un build en
2,67 s. L'étape 2 n'a rien trouvé à corriger : `npm test` à la racine
imprime déjà deux « Test Files », donc il passe bien par l'espace de travail.
Le `check` n'appelle pas `check:recouvrement` ni `check:contraste`, et c'est
voulu : ces deux mesures demandent un serveur de dev vivant, elles se lancent à
la main. Relancées ici contre `npm run dev`, elles sortent en `0` : douze
tailles sans recouvrement (19 px au plus serré, à 1280×720) et quarante-quatre
contrastes entre 9,0:1 et 14,1:1. Rythmotom sort en
`code = 1` sur la **seule** ligne d'historique — « l'historique nomme encore
858 chemin(s) interdits » —, les trois dossiers suivis étant propres : c'est
l'état attendu tant que Tom n'a pas lancé la tâche A2. Rien ne restait à
corriger, l'étape 4 n'a donc pas de commit de correction.

### Tâche D2 : l'audit mobile, avec l'état semé

La leçon de Tartopom, écrite dans `GAMES.md` : « **semer un état avant de
mesurer**, sinon le rapport parle d'un écran qu'on n'a pas demandé. » Pour le
hub, l'état à semer est double : la cartouche (par le hash) et le fait d'avoir
déjà visité (pour sauter l'attract).

- [x] **Étape 1 : l'accueil, cérémonie comprise**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games"
  npm run audit:mobile -- http://localhost:5180 --clic ".attract-hit"
  ```
  Attendu : les huit points verts aux trois formats.

- [x] **Étape 2 : le rack au retour d'un jeu, sans cérémonie**
  C'est l'écran que l'outil ne voyait pas, et c'est celui où l'on passe du temps.
  ```bash
  npm run audit:mobile -- "http://localhost:5180/#TBP-005"
  ```
  Attendu : les huit points verts, **sans `--clic`** — l'absence de clic est
  elle-même la vérification que l'URL suffit à ouvrir le rack.

- [x] **Étape 3 : la recherche ouverte**
  ```bash
  npm run audit:mobile -- "http://localhost:5180/#TBP-005" --clic ".search-open"
  ```
  Attendu : les huit points verts. Le voile de recherche est un écran à part
  entière et il n'avait jamais été mesuré.
  *(Le plan écrivait `--clic "Rechercher un jeu"` : c'est l'`aria-label` du
  bouton, et l'outil cherche un texte à l'écran, où l'on lit « CHERCHER ». Le
  clic ne trouvait rien, l'outil le disait en gris, et les trois formats
  passaient au vert sur un voile jamais ouvert. Le sélecteur `.search-open`, que
  l'outil accepte aussi, ne peut pas rater.)*

- [x] **Étape 4 : si un point tombe**
  Relire l'avertissement de `docs/mobile.md` : « l'outil n'a pas d'autorité sur
  le document ». Un carrousel dont les voisines dépassent est une mise en page ;
  une couche d'attraction plein écran est faite pour passer devant. **Quand la
  mesure et la règle divergent, c'est la mesure qu'on répare** — mais seulement
  après avoir regardé la capture.

**Mesuré le 13 septembre 2026.** Étapes 1 et 2 : les quinze points verts aux
trois formats du premier coup, et l'étape 2 sans un seul clic — le hash ouvre
bien le rack sur BATAILLOTOM, sans attract. L'étape 3, une fois son clic
réparé, a sorti trois écrans rouges et deux défauts bien réels :

- **le champ de recherche mesurait 36 px de haut**, sous le pouce aux trois
  formats. Plancher de 44 px posé sur `.search-input` ; le point 2 repasse au
  vert sans que le dessin bouge d'un pixel.
- **douze cibles recouvertes** : CHERCHER, les deux flèches, la cartouche
  active et LANCER, tous sous le voile. Le recouvrement, lui, est voulu — c'est
  ce que fait un voile — mais l'outil venait de mettre le doigt sur autre chose :
  le dialogue se disait `aria-modal` et ne l'était pas. La tabulation sortait du
  panneau et allait presser ces boutons-là. `inert` sur `.frame` pendant la
  recherche ; vingt tabulations d'affilée restent maintenant dans le voile, et
  un test de rendu le garde.

Le point 3 reste en échec après correction, et c'est le cas prévu à l'étape 4 :
l'outil compte les rectangles, il n'a pas de notion de modalité, et un voile
qui ne recouvrirait rien ne serait pas un voile. La capture le confirme. Le
point 6 sort en note, jamais en verdict : la commande qu'il signale est le
bouton de fermeture plein écran, pas une barre posée au bas de l'écran.

### Tâche D3 : une traversée jouée, et une capture par écran aux trois formats

- [x] **Étape 1 : l'automate qui traverse le hub**
  Créer `hub/scripts/traversee.mjs` : première visite complète (attract → boot →
  rack), choix d'une cartouche aux flèches, ouverture de la recherche, choix par
  la recherche, lancement, puis retour simulé par `goto('/#TBP-00x')` et
  vérification que le rack rouvre **sur la bonne cartouche, sans attract**.
  Le script mesure et affiche :
  ```
  première visite  : START → rack utilisable = ____ ms   (référence : 2 182 ms)
  retour d'un jeu  : goto → rack utilisable  = ____ ms   (cible : < 600 ms)
  cartouche rouverte : TBP-005                            (attendu : celle du hash)
  ```

- [x] **Étape 2 : le lancer**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  npm run dev &
  node scripts/traversee.mjs
  ```
  Attendu : `retour d'un jeu` **sous 600 ms**, et la bonne cartouche.

- [x] **Étape 3 : une capture par écran, aux trois formats**
  Cinq écrans (attract, boot, rack, recherche, lancement) × trois formats
  (1280×800, 390×844, 820×1180), plus 320×640 et 844×390 pour le rack :
  ```bash
  node scripts/captures.mjs
  ls docs/refonte/captures/
  ```
  Attendu : dix-sept fichiers. *(En JPEG et dans `docs/refonte/captures/`, et
  non en PNG dans `.shots/` : le fond grainé plein écran fait peser les
  dix-sept PNG 9,3 Mo, contre 1,4 Mo à qualité 82, et une preuve qu'on ne peut
  pas commiter n'en est pas une.)* **Les regarder**, pas seulement les compter. Ce
  qu'on cherche, écran par écran :
  - le pitch est là aux dix-sept ;
  - la plaque ne touche aucune cartouche ;
  - la pagination est sur la plaque ;
  - « CHERCHER » n'est coupé nulle part ;
  - aucun montant de navigation posé sur une cartouche.

- [x] **Étape 4 : commit**
  ```bash
  git add scripts/ && git commit -m "Ajoute la traversée et les captures aux trois formats

  Le retour d'un jeu est le parcours le plus fréquent de la collection et n'avait
  jamais été mesuré : 2 182 ms de cérémonie et la cartouche oubliée. Le chiffre
  est maintenant dans un script, donc il ne peut plus dériver sans qu'on le
  sache."
  ```

**Mesuré le 13 septembre 2026**, contre `npm run dev` puis contre le build
servi par `vite preview` — c'est ce dernier chiffre qui compte, le serveur de
dev ne minifiant rien :

```
première visite  : START → rack utilisable = 2871 ms   (référence : 2182 ms)
retour d'un jeu  : goto → rack utilisable  =  236 ms   (cible : < 600 ms)
cartouche rouverte : BATAILLOTOM                       (attendu : celle du hash)
```

Ce que ce palier visait est atteint : **le retour d'un jeu est passé de 2 182 ms
de cérémonie à 236 ms**, et le rack rouvre sur la cartouche de l'adresse. Les
2 871 ms de la première visite sont l'attract et le boot, inchangés — ils ne
sont plus un péage puisqu'ils ne se paient qu'une fois. La traversée vérifie
aussi, au passage, que la flèche tourne le rack, que la recherche mène à la
cartouche sans lancer le jeu, et que l'adresse porte bien `#TBP-005` au moment
du lancement.

Les dix-sept captures, regardées une à une :

- **le pitch est là** sur les cinq captures du rack et les trois du voile ; il
  se coupe à deux lignes à 320 px et en paysage, ce que la feuille demande
  explicitement — c'est la phrase qui décide, pas le paragraphe. Les écrans
  attract, boot et lancement n'ont pas de pitch à montrer : ils ne montrent pas
  de fiche.
- **la plaque ne touche aucune cartouche** aux dix-sept ; `check:recouvrement`
  le mesure à douze tailles, 19 px au plus serré.
- **la pagination est sur la plaque** partout où elle existe. Elle disparaît
  en paysage de téléphone, avec la fiche technique et les crédits : la règle
  `(pointer: coarse) and (max-height: 460px)` le dit et l'explique.
- **« CHERCHER » n'est coupé nulle part**, y compris à 320 px où il tenait la
  place de la barre de son avant la tâche C7.
- **les montants de navigation, eux, sont bien posés sur une cartouche** — et ce
  point-là n'est pas tenu à la lettre. Mesuré : le montant chevauche la
  cartouche extrême de 24 à 37 % de sa surface à 1280×800, de 62 % à 820×1180,
  de 79 % à 390×844. Mais aucune cartouche n'y perd son tap : le point 3 de
  l'audit mobile compte zéro cible recouverte sur l'écran du rack aux trois
  formats, parce que le chevauchement ne mord que sur les fantômes des
  extrémités, à trois crans de la cartouche choisie. Le vrai défaut de l'audit
  — la pagination posée sur une cartouche — est corrigé et gardé par
  `check:recouvrement`. On laisse donc les montants où la tâche C11 les a mis :
  les déplacer serait une décision de dessin sans mesure pour la porter.

### Tâche D4 : pousser, et vérifier en ligne

- [ ] **Étape 1 : pousser le hub**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games/hub"
  npm run check && git push
  ```
  Attendu : `check` vert **avant** le push, jamais l'inverse.

- [ ] **Étape 2 : pousser l'inventaire**
  ```bash
  cd "/Users/tombariteaupeter/Desktop/Perso/Mini games"
  git push
  ```

- [ ] **Étape 3 : attendre Vercel, puis vérifier que la prod est bien la nouvelle**
  ```bash
  curl -s https://arcade.tombp.fr/ | grep -o 'index-[A-Za-z0-9_-]*\.js'
  ls hub/dist/assets/index-*.js
  ```
  Attendu : **le même hachage** des deux côtés. C'est ce contrôle qui a permis à
  l'audit d'affirmer que la prod était à jour ; il vaut d'être refait.

- [ ] **Étape 4 : une seule capture de l'adresse publique**
  ```bash
  node -e "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});await p.goto('https://arcade.tombp.fr/#TBP-005');await p.waitForTimeout(2000);await p.screenshot({path:'.shots/prod-TBP-005.png'});console.log('titre :',await p.title());console.log('cartouche :',await p.locator('.case.is-active .cart-title').textContent());await b.close()})()"
  ```
  Attendu : `cartouche : BATAILLOTOM`, et sur la capture le rack ouvert
  directement, sans attract ni boot. **La leçon `verifier-en-ligne` : deux jeux
  étaient noirs en production sans que rien ne le dise.** Une capture locale ne
  vaut pas une capture de l'adresse publique.

- [x] **Étape 5 : vérifier les onze jeux depuis le hub en ligne**
  ```bash
  for u in belotom wolfenstom ludotom mastommind bataillotom yamstom motustom puzzlotom rafalotom rythmotom tartopom; do
    printf "%-14s " "$u"; curl -sI -o /dev/null -w "%{http_code}\n" "https://$u.tombp.fr/"
  done
  ```
  Attendu : `200` onze fois. Un `404` ou un `500` ici veut dire qu'un jeu est
  tombé pendant ce palier — le plus probable étant Rythmotom, si la tâche A2 a
  été lancée.

  **Mesuré le 14 septembre au soir : `200` onze fois**, Rythmotom compris.
  `tartotom.tombp.fr` ne répond toujours pas (`000`, pas de DNS) ; c'est
  `tartopom.tombp.fr` qui est interrogé, comme la fiche l'indique.

  L'étape a été poussée plus loin que le `curl`, parce qu'un `200` ne dit pas
  qu'une cartouche mène au bon endroit. Pour chacun des onze, avec un vrai
  navigateur : l'accueil du jeu a été capturé, le lien de retour lu, **suivi**,
  et la cartouche rouverte relevée.

  - **Dix sur onze renvoient au hub avec leur numéro** et rouvrent le rack sur
    leur propre cartouche, sans cérémonie.
  - **Tartotom (TBP-011) non** : l'adresse provisoire sert la v1, d'avant le
    cadre commun ; son lien est `arcade.tombp.fr` nu, donc le retour repasse par
    le boot complet et retombe sur Belotom. Rien à corriger ici : cela disparaît
    avec le CNAME et le déploiement de la v2.
  - **Les palettes** ont été comparées cartouche contre accueil, capture contre
    capture. Neuf sur onze disent la vérité. **Lutom ment** — cartouche bois et
    or, accueil vert : la faute exacte corrigée sur trois autres cartouches par
    `4e6dc50`, dont Lutom n'était pas. C'est un choix de couleur, donc une
    **question pour Tom**, pas une décision d'exécutant. Belotom est tiède, dans
    l'autre sens : son vert de cartouche est bien plus clair que son jeu.
  - Trois défauts appartenant aux jeux ont été notés pour leurs agents :
    Rafalotom pose son lien de retour en bas à gauche, Belotom en haut à droite
    (la règle du paquet dit en haut à gauche) ; Rythmotom n'affiche aucun lien
    de retour visible sur son accueil à 1280×800 et tombe sur un `404`
    `/cartes-locales/index.json`.

  Captures et relevés : `scratchpad/verif/hub-mini-games/`.

---

## Ce que ce plan ne fait pas

- **Il n'adopte le paquet dans aucun jeu.** Les onze adoptions appartiennent aux
  onze plans de refonte (paliers 2 et 3), qui ont chacun leur écran d'accueil, leur
  écran de fin et leur palette à brancher. Ce plan livre le paquet, son README et
  son premier client — le hub — et rien d'autre.
- **Il ne mesure la durée d'aucune partie.** Les onze `faits.duree` posés en C10
  sont des estimations lues dans le code, pas des mesures. Chaque plan de refonte
  mesure la sienne par simulation et corrige la ligne du catalogue ; c'est écrit
  dans le commentaire du champ.
- **Il ne touche pas aux huit gestes signature du hub** (le cran, les compteurs
  qui roulent, le liséré qui prend la couleur, la cartouche qui respire, la
  voisine qui réagit, la recherche qui fait fuir le rack). Le rapport les classe
  après les P0 et les P1, et ce palier doit rester petit — il en débloque onze
  autres. Seul le geste 7, « l'arrivée », entre ici, parce qu'il est la moitié
  manquante de l'insertion et que `<Rideau>` en a besoin.
- **Il ne découpe pas `styles.css`** (3 020 lignes, 45 % du dépôt, dont
  l'exactitude dépend de l'ordre d'écriture de 19 requêtes média). C'est un P2,
  c'est une refonte à part entière, et le faire au milieu de six corrections de
  mise en page rendrait chacune impossible à relire.
- **Il ne retire pas les quatre motifs morts de `CoverArt.tsx`** (`grid`, `orb`,
  `bolt`, `none`) ni les polices non restreintes ni le `no-cache` de `rack.json`.
  Trois P3, trois lignes chacun, à faire ensemble un jour de ménage.
- **Il ne corrige pas la recherche en sous-chaîne** (`des` remonte 6 jeux sur 11,
  dont quatre par hasard). P2, et le classement sauve l'usage.
- **Il ne supprime pas le dépôt distant de Rythmotom pour effacer les objets
  orphelins.** La tâche A2 pose la question ; elle ne la tranche pas.

## Questions pour Tom

1. **Le `.gitignore` de Rythmotom disait la vérité, et on le renverse.** Ses
   lignes 17-30 portent une justification écrite et défendable : une carte n'est
   pas un enregistrement, le dépôt est privé, et versionner évite de reperdre des
   heures d'analyse. L'argument contraire est que `_local/index.json` **nomme** les
   morceaux un par un, avec album et chemin — c'est un catalogue de bandes
   commerciales, pas de la musique — et que trois autres documents affirment le
   contraire depuis le premier jour. La synthèse tranche pour la sortie de
   l'historique ; **la tâche A2 est destructive et t'appartient.** Confirmes-tu ?
2. **Faut-il recréer le dépôt distant de Rythmotom après le `push --force` ?**
   Un push forcé laisse les objets orphelins atteignables par empreinte pendant un
   temps indéterminé. Le dépôt étant privé, la fenêtre d'exposition est nulle et
   un `gc` suffit. Supprimer et recréer le dépôt est plus radical, mais perd les
   tickets et les réglages Vercel. Étape 8 de A2.
3. **npm public, ou dépôt public miroir ?** `@tombp/arcade` ne peut voyager ni en
   `file:` (douze dépôts distincts) ni en git privé (le build Vercel n'a pas de
   jeton). Le plan retient **npm public** : zéro configuration, versions épinglées
   par jeu. Cela demande un compte npm et la création du scope `@tombp` (libre —
   vérifié). Le repli est un dépôt public `Tomi-Tom/arcade` alimenté par
   `git subtree push`. **Lequel ?**
4. **Une seule clé de son, donc un seul réglage.** Aujourd'hui le hub sépare le
   volume de la musique (`tombp.arcade.volume`) de la coupure des bruitages
   (`tombp.arcade.coupure`) : on peut couper la musique et garder les bips. La
   clé unique `tombp.volume` perd cette nuance — couper coupe tout. C'est ce que
   demande la synthèse, et c'est plus simple à expliquer sur onze jeux, mais tu
   perds un réglage qui existait. **On confirme ?**
5. **Le pitch du dos de boîte remplace celui que chaque jeu avait écrit.**
   `<DosDeBoite>` affiche le `blurb` du catalogue, pas la phrase d'accueil du jeu
   (Tartopom, par exemple, ouvre sur une ligne à lui). C'est la condition pour que
   le hub cesse de pouvoir mentir. Si tu veux garder les deux textes, il faut un
   champ `accroche` de plus dans la fiche — **une ligne par jeu, à écrire.**
6. **MastomMind et Rafalotom auront deux coques presque noires** (`#12151a` et
   `#0b0a10`) après la tâche C8, parce que ce sont les nuits de leurs futures
   identités. L'étape 5 de C8 demande de regarder si elles se distinguent encore
   en vignette. Si elles se confondent, il faut choisir laquelle s'éloigne — et
   ce choix est une décision d'identité, pas d'exécution.
7. **Belotom et Bataillotom se ressemblent trop dans la réalité.** Le rapport le
   dit : deux jeux de cartes sur tapis vert et or, et le hub réglait le problème
   en travestissant l'un des deux au lieu de le régler à la source. La tâche C8 les
   sépare par la profondeur (vert vif + bordeaux contre vert sombre + presque
   noir), ce qui est un pansement. **La vraie séparation viendra de la refonte de
   Bataillotom** (« le bar de Corte », zinc et néon orange). C'est noté, pas fait.
