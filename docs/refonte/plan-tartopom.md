# Tartopom — plan de refonte (v2, reconstruction)

> **Pour les exécutants :** exécuter tâche par tâche avec
> superpowers:subagent-driven-development ou superpowers:executing-plans.
> Les étapes sont des cases à cocher (`- [ ]`).

**Objectif :** reconstruire Tartopom pour qu'un enfant de huit ans comprenne la
boucle en dix secondes et joue vraiment à Tartopom dès la première minute.

**Architecture :** le moteur pur de v1 est gardé et amputé — cinq postes au lieu
de sept, une fenêtre de réaction sur le moule, des paliers réécrits. Entre le
moteur et l'écran s'intercale un module **`vue.ts`**, pur et sans navigateur,
qui traduit l'état en ce que le joueur voit (cartes de commande, groupes de
boutons, verdict) et qui se teste comme le moteur. Le DOM rend la file et le
pupitre depuis cette vue ; le canvas ne dessine plus que ce qui bouge (tapis,
moules, four, vitrine, particules), éclaté en cinq modules.

**Stack :** TypeScript strict (`noUncheckedIndexedAccess`), Vite 6, React 19,
canvas 2D, `AudioContext`, Vitest (+ jsdom et `@testing-library/react`, ajoutés
par ce plan), Playwright pour l'automate et les captures.

**Durée cible d'une partie :** **un service entre 1 min 30 et 3 min**, mesurée
par simulation à la tâche 1.10 et vérifiée par l'automate à la tâche 8.2.

---

## Comment ce plan est organisé, et pourquoi il ne suit pas le format habituel

Tartopom v2 est la seule reconstruction « à zéro » de la refonte : la conception
qui fait autorité est
[`docs/refonte/01-tartopom-v2-conception.md`](../01-tartopom-v2-conception.md),
lue avec l'audit
[`docs/refonte/audits/tartopom.md`](../audits/tartopom.md) et la référence
[`docs/refonte/audits/reference-purble-place.md`](../audits/reference-purble-place.md).

Le format « corrections d'abord » des autres plans ne s'applique pas ici : les
P0 de l'audit (`simultanes: 1`, la forme scellée à `x = 0`, la carte qui voyage)
ne sont pas des bogues à corriger, ce sont des morceaux d'une boucle qu'on
remplace. Le plan va donc du moteur vers l'écran, en huit parties.

**Règle de branche.** Tout ce plan se fait sur une branche `v2`, créée à la
tâche 1.1 et fusionnée dans `main` à la tâche 8.6. La raison : la partie 1 casse
le client, qui n'est rebâti qu'à la partie 3. Chaque tâche reste committée
séparément, avec un message qui dit le pourquoi ; c'est la branche, et non la
tâche, qui est l'unité poussable.

```
git switch -c v2
```

---

## Ce qui est gardé, et qu'il est interdit de toucher

La conception (§ « Ce qu'on garde de v1 ») et l'audit (§ « Ce qu'il ne faut PAS
casser ») nomment ceci. **Aucune tâche de ce plan n'ouvre ces fichiers**, sauf
l'unique exception nommée en face.

| Fichier | Pourquoi | Exception permise |
|---|---|---|
| `packages/engine/src/formes.ts` | « Des gâteaux vraiment beaux, construits par équations » (audit, § Ce qu'il ne faut PAS casser, point 2) | aucune |
| `packages/client/src/rendu/gateau.ts` | idem — 1 130 lignes, le meilleur travail du projet | aucune |
| `packages/client/src/rendu/visage.ts` | dix mille têtes tirées d'un entier | aucune |
| `packages/client/src/rendu/particules.ts` | `Nuee` et `Secousse`, déjà justes | aucune |
| `packages/client/src/rendu/echelle.ts` | `ajuster`, densité d'écran | aucune |
| `packages/engine/src/clientele.ts` | prénoms, graines, répliques | aucune |
| `packages/engine/src/alea.ts` | Mulberry32, `check:purete` tient la porte | aucune |
| `packages/client/src/audio/moteur.ts` | contexte, bus, premier geste | aucune |
| `packages/client/src/audio/musique.ts` | seize mesures écrites à la main | aucune |
| `packages/client/src/audio/bruitages.ts` | le modèle de synthèse de la collection | **ajouts seulement** (tâche 5.9) : aucune fonction existante n'est modifiée ni supprimée |
| `packages/engine/src/carnet.ts` | le carnet, les badges, les étoiles par service | **une ligne** (tâche 1.11) : la clé de stockage passe en `v2` |
| `packages/engine/src/nom.ts` | la grammaire française, accords compris | **deux clauses** (tâche 1.4) : `nomGarniture` et `nomFinition` disparaissent avec leurs champs. La grammaire, l'élision, l'accord du participe et `enumerer` ne bougent pas |
| `packages/engine/src/code.ts` | huit caractères, alphabet de Crockford, somme de contrôle | **la table `CHAMPS` seule** (tâche 1.6). `ALPHABET`, `INDULGENCE`, `controle`, `coder`, `decoder`, `codeValide` ne changent pas d'une ligne, et le test de marge reste |
| `Tartopom/scripts/check-purete.mjs` | la pureté du moteur | aucune |
| `Tartopom/scripts/check-catalogue.mjs` | ce que le paquet livré promet | aucune |
| `Tartopom/scripts/check-cibles.mjs` | 44 px sans exemption | **la liste `CIBLES`** (tâche 3.8) : les sélecteurs suivent les noms de classe, jamais l'inverse |
| `packages/client/src/composants/Fin.tsx` | « la meilleure page du jeu » (audit, § Fin de partie) | **rhabillage** (tâche 6.2) : classes et palette, pas la structure |
| `packages/client/src/composants/Atelier.tsx`, `CarnetEcran.tsx` | l'atelier et le carnet sont une réussite | **amputation** (tâche 1.12) des deux pupitres supprimés, puis rhabillage (tâche 6.2) |
| `packages/client/src/stockage.ts`, `ecrans.ts` | l'adresse porte l'écran | ajouts d'écrans seulement |

Trois disciplines valent pour tout le plan et ne se négocient pas :

1. **Le moteur reste pur.** `check:purete` interdit `window`, `Math.random`,
   `Date.now`. Le nouveau module `simulation.ts` (tâche 1.10) vit dans le
   moteur : il prend donc son hasard par une graine et son temps par `dt`.
2. **44 px, sans exemption.** `docs/mobile.md`, loi 2. Toute classe de commande
   nouvelle entre dans `check-cibles.mjs` **le jour où elle entre dans le JSX**.
3. **Aucun octet chargé.** Ni image, ni son, ni requête. `check:catalogue` le
   vérifie sur `dist/`.

---

## Plan des fichiers

### Moteur — modifiés

| Fichier | Responsabilité après la refonte |
|---|---|
| `packages/engine/src/gateau.ts` | Le gâteau à **cinq** champs : forme, couches, cuisson, glaçage, décors. `GARNITURES`, `FINITIONS` et leurs types disparaissent |
| `packages/engine/src/criteres.ts` | Quatre critères : `forme`, `etages`, `glacage`, `decor` |
| `packages/engine/src/postes.ts` | Cinq postes, positions et rayons refaits, et `zoneDuPoste` qui rend la **vraie** largeur peinte |
| `packages/engine/src/chaine.ts` | Deux molettes (moule, glaçage), le moule suit la molette puis se verrouille au franchissement, `memoire` et `carteVisible` supprimés |
| `packages/engine/src/paliers.ts` | Réécrit selon la table de la conception |
| `packages/engine/src/code.ts` | 28 bits au lieu de 33, sept bits de marge |
| `packages/engine/src/note.ts` | Quatre critères ; `resume` inchangé dans son principe |
| `packages/engine/src/bilan.ts` | `desaccords` sur deux postes ; le moule redevient remédiables puisqu'il a une fenêtre |
| `packages/engine/src/nom.ts` | Deux clauses de moins |
| `packages/engine/src/palette.ts` | `GARNITURE_TEINTES` retiré |
| `packages/engine/src/recettes.ts` | Les douze recettes, réécrites dans le catalogue du service 10 |
| `packages/engine/src/services.ts` | `EXIGENCES` réglées par la simulation |
| `packages/engine/src/index.ts` | Exports mis à jour, `simulation` ajouté |

### Moteur — créés

| Fichier | Responsabilité |
|---|---|
| `packages/engine/src/simulation.ts` | L'automate à information parfaite : joue un service entier sans navigateur et rend sa durée, ses étoiles, son verdict |
| `packages/engine/src/simulation.test.ts` | La cible de rythme, tenue par un test |

### Client — créés

| Fichier | Responsabilité |
|---|---|
| `packages/client/src/vue.ts` | **La vue pure.** `vue(etat) → { file, pupitre, verdict, vitrine, conseille }`. Aucun import de navigateur, aucun React |
| `packages/client/src/vue.test.ts` | Les assertions du type « au tick 312, le bouton chocolat est vivant et porte l'échéance 1,4 s » |
| `packages/client/src/composants/File.tsx` | La bande fixe du haut : une carte par client, une ligne par critère, fil de couleur, patience |
| `packages/client/src/composants/Pupitre.tsx` | La bande basse : molettes crantées, boutons d'action avec échéance, mode téléphone à un groupe |
| `packages/client/src/composants/VerdictLivraison.tsx` | Le commandé et le livré côte à côte, la ligne ratée en toutes lettres |
| `packages/client/src/composants/Service.tsx` | L'écran de jeu : la boucle, les entrées, l'assemblage des trois bandes. Remplace `Jeu.tsx` |
| `packages/client/src/composants/Repetition.tsx` | La répétition de trente secondes |
| `packages/client/src/composants/CarteDesServices.tsx` | Les dix vignettes sur le trottoir. Remplace `Services.tsx` |
| `packages/client/src/rendu/plan.ts` | La composition : trois bandes, où tombe chaque chose |
| `packages/client/src/rendu/tapis.ts` | Le tapis, les galets, les zones peintes à leur vraie largeur |
| `packages/client/src/rendu/moules.ts` | Les moules, leur fil de couleur, l'anneau de poubelle |
| `packages/client/src/rendu/four.ts` | La bande dorée et l'arc porté par le gâteau |
| `packages/client/src/rendu/vitrine.ts` | L'étagère qui se remplit, à droite, tout le service |
| `packages/client/src/test/preparer.ts` | Le socle jsdom (nettoyage entre tests, `matchMedia`, `ResizeObserver`) |
| `packages/client/src/test/fixtures.ts` | Les états de fixture partagés par les tests d'écran |
| `packages/client/vitest.config.ts` | Deux environnements : `node` pour `vue.ts`, `jsdom` pour les `.test.tsx` |

### Client — supprimés

| Fichier | Pourquoi |
|---|---|
| `packages/client/src/composants/Jeu.tsx` (802 l.) | Éclaté en `Service.tsx` + `vue.ts` + les modules de rendu |
| `packages/client/src/composants/Pupitres.tsx` (520 l.) | Remplacé par `Pupitre.tsx`, qui lit la vue au lieu de recalculer |
| `packages/client/src/composants/Hud.tsx` (131 l.) | Le score, les bougies et la poubelle rejoignent la bande de file |
| `packages/client/src/composants/Services.tsx` (197 l.) | Remplacé par `CarteDesServices.tsx` |
| `packages/client/src/composants/Regles.tsx` (236 l.) | 1 122 mots sans une image ; la répétition les remplace, une page courte reste (tâche 7.3) |
| `packages/client/src/lecons.ts` + `Regles` | Les bulles conditionnelles cèdent la place à la répétition |
| `packages/client/src/rendu/scene.ts` (1 326 l.) | Éclaté en `plan.ts`, `tapis.ts`, `moules.ts`, `four.ts`, `vitrine.ts` |

---

## Partie 1 — le moteur v2

Douze tâches. À la fin, `npm run test -w @tartopom/engine` est vert, le moteur
n'a plus que cinq postes, et la simulation prouve la cible de rythme.

### Tâche 1.1 : la branche et l'état de départ

**Fichiers :** aucun.

- [ ] **Étape 1 : vérifier que le dépôt est propre et vert**
  Commande : `cd Tartopom && git status --short && npm run check`
  Attendu : aucune ligne de `git status` ; `npm run check` finit sur
  `Paquet livré : … aucune image, aucun son, aucune requête extérieure.`
  Si `npm run check` échoue avant la moindre modification, **arrêter** et le
  signaler : ce plan suppose un point de départ vert (370 tests).
- [ ] **Étape 2 : créer la branche**
  Commande : `cd Tartopom && git switch -c v2`
  Attendu : `Switched to a new branch 'v2'`
- [ ] **Étape 3 : noter le point de départ**
  Commande : `cd Tartopom && npm run test 2>&1 | tail -5`
  Attendu : `Tests  299 passed` pour le moteur et `71 passed` pour le client.
  Recopier ces deux nombres ici : moteur ____ / client ____.

### Tâche 1.2 : le gâteau perd la garniture et la finition

La loi 2 de la conception : « Un poste dont le résultat ne se voit pas sur le
gâteau fini n'existe pas. » La garniture est cachée entre les étages, la
finition est invisible à cent pixels — les deux disparaissent.

**Fichiers :**
- Modifier : `packages/engine/src/gateau.ts:52-60`, `:81-93`, `:114-175`
- Test : `packages/engine/src/gateau.test.ts`

- [ ] **Étape 1 : écrire le test qui échoue**
  Remplacer entièrement `packages/engine/src/gateau.test.ts` par :

```ts
import { describe, expect, it } from 'vitest';
import {
  DECORS,
  ETAGES_MAX,
  FORMES,
  PARFUMS,
  canoniser,
  gateauNu,
  memeGateau,
  memeRecette,
  rangerDecors,
  richesse,
} from './gateau';
import type { Gateau } from './gateau';

const NU: Gateau = gateauNu('rond');

describe('le gâteau v2', () => {
  it('n’a que cinq champs : ce qui ne se voit pas n’existe pas', () => {
    expect(Object.keys(NU).sort()).toEqual(
      ['couches', 'cuisson', 'decors', 'forme', 'glacage'].sort(),
    );
  });

  it('sort du moule vide, cru, sans glaçage ni décor', () => {
    expect(NU.couches).toEqual([]);
    expect(NU.cuisson).toBe('cru');
    expect(NU.glacage).toBe('aucun');
    expect(NU.decors).toEqual([]);
  });

  it('garde huit formes, huit parfums et huit décors au catalogue', () => {
    expect(FORMES).toHaveLength(8);
    expect(PARFUMS).toHaveLength(8);
    expect(DECORS).toHaveLength(8);
  });
});

describe('canoniser', () => {
  it('coupe au-delà de trois étages', () => {
    const trop = canoniser({ ...NU, couches: ['vanille', 'vanille', 'vanille', 'vanille'] });
    expect(trop.couches).toHaveLength(ETAGES_MAX);
  });

  it('range les décors dans l’ordre du catalogue et les dédoublonne', () => {
    const melange = canoniser({ ...NU, decors: ['cerise', 'vermicelles', 'cerise'] });
    expect(melange.decors).toEqual(['vermicelles', 'cerise']);
  });

  it('n’efface plus rien d’autre : il n’y a plus de champ invisible à effacer', () => {
    const g: Gateau = {
      forme: 'coeur',
      couches: ['fraise'],
      cuisson: 'dore',
      glacage: 'chocolat',
      decors: ['perles'],
    };
    expect(canoniser(g)).toEqual(g);
  });
});

describe('rangerDecors', () => {
  it('suit l’ordre du catalogue quel que soit l’ordre de pose', () => {
    expect(rangerDecors(['bougie', 'cerise', 'pepites'])).toEqual([
      'pepites',
      'cerise',
      'bougie',
    ]);
  });
});

describe('memeGateau et memeRecette', () => {
  it('distinguent deux gâteaux qui ne diffèrent que par un décor', () => {
    const a = { ...NU, couches: ['vanille' as const], decors: ['cerise' as const] };
    const b = { ...NU, couches: ['vanille' as const], decors: [] };
    expect(memeGateau(a, b)).toBe(false);
  });

  it('confondent deux cuissons quand on parle de recette', () => {
    const cru = { ...NU, couches: ['vanille' as const], cuisson: 'cru' as const };
    const dore = { ...NU, couches: ['vanille' as const], cuisson: 'dore' as const };
    expect(memeGateau(cru, dore)).toBe(false);
    expect(memeRecette(cru, dore)).toBe(true);
  });
});

describe('richesse', () => {
  it('compte le moule, les étages, le glaçage et les décors', () => {
    // 1 (moule) + 2 (étages) + 2 (glaçage) + 1 (décor) = 6
    expect(
      richesse({
        forme: 'rond',
        couches: ['vanille', 'chocolat'],
        cuisson: 'dore',
        glacage: 'fraise',
        decors: ['cerise'],
      }),
    ).toBe(6);
  });

  it('ne donne qu’un point à un moule nu', () => {
    expect(richesse(NU)).toBe(1);
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- gateau`
  Attendu : ÉCHEC — « expected [ 'couches', 'cuisson', 'decors', 'forme',
  'garniture', 'glacage' ] to deeply equal … » (six clés au lieu de cinq).
- [ ] **Étape 3 : l'implémentation minimale**
  Dans `packages/engine/src/gateau.ts` :
  - supprimer les lignes 52-53 (`GARNITURES` / `Garniture`) et 59-60
    (`FINITIONS` / `Finition`) ;
  - dans `interface Gateau`, supprimer les champs `garniture` et `finition`
    avec leurs commentaires ;
  - dans `gateauNu`, supprimer `garniture: 'aucune',` et `finition: 'lisse',` ;
  - remplacer `canoniser` par :

```ts
export function canoniser(gateau: Gateau): Gateau {
  return {
    forme: gateau.forme,
    couches: gateau.couches.slice(0, ETAGES_MAX),
    cuisson: gateau.cuisson,
    glacage: gateau.glacage,
    decors: rangerDecors(gateau.decors),
  };
}
```

  - dans `memeGateau`, supprimer les deux lignes `x.garniture === y.garniture &&`
    et `x.finition === y.finition &&` ;
  - remplacer `richesse` par :

```ts
export function richesse(gateau: Gateau): number {
  const g = canoniser(gateau);
  let points = 1; // le moule
  points += g.couches.length;
  if (g.glacage !== 'aucun') points += 2;
  points += g.decors.length;
  return points;
}
```

  Mettre à jour le commentaire de tête du fichier : « six champs » devient
  « cinq champs », et ajouter une phrase qui dit pourquoi deux ont disparu —
  « un critère qu'on ne voit pas sur le gâteau fini ne se joue pas ».
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- gateau`
  Attendu : `Tests  10 passed`. Les autres fichiers du moteur échouent encore
  (ils importent `Garniture`) : c'est normal, la tâche 1.3 les suit.
- [ ] **Étape 5 : commit**
  `git commit -am "Retire du gâteau les deux champs qu'on ne voit pas dessus"`

### Tâche 1.3 : quatre critères, cinq postes

**Fichiers :**
- Modifier : `packages/engine/src/criteres.ts` (entier)
- Modifier : `packages/engine/src/postes.ts` (entier)
- Test : `packages/engine/src/paliers.test.ts:113-181` (le bloc `REPERES`)

Les positions viennent de la conception (§ La boucle) et corrigent le P1 de
l'audit : « les plaques de poste sont réparties régulièrement alors que les
postes ne le sont pas ». Chaque poste rend désormais la **vraie** largeur de sa
zone, et c'est elle que le canvas peindra.

| poste | genre | position | rayon | zone peinte |
|---|---|---|---|---|
| `moule` | réglage | 0,12 | 0,12 | 0,00 → 0,12 |
| `pate` | action | 0,30 | 0,09 | 0,21 → 0,39 |
| `four` | action | 0,55 | 0,13 | 0,42 → 0,68 |
| `glacage` | réglage | 0,80 | 0,10 | 0,70 → 0,80 |
| `decor` | action | 0,91 | 0,07 | 0,84 → 0,98 |

Pour un poste de **réglage**, la zone est l'**approche** : `[position - rayon,
position]`. Le prélèvement a lieu à `position`, et le rayon dit combien de tapis
on a eu pour tourner la molette. Pour un poste d'**action**, la zone est
symétrique. C'est cette distinction que `zoneDuPoste` porte, et sans elle la
zone du moule serait peinte à cheval sur l'endroit où elle se ferme.

- [ ] **Étape 1 : écrire le test qui échoue**
  Remplacer le bloc `describe('REPERES', …)` et le bloc
  `describe('dansLaZone et avancementDansLaZone', …)` de
  `packages/engine/src/paliers.test.ts` par :

```ts
describe('REPERES', () => {
  it('décrivent les cinq postes, une fois chacun', () => {
    expect(REPERES).toHaveLength(5);
    expect(REPERES.map((r) => r.poste)).toEqual([...POSTES]);
  });

  it('sont rangés dans l’ordre du tapis', () => {
    const positions = REPERES.map((r) => r.position);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('tiennent tous entre l’entrée et la vitrine', () => {
    for (const r of REPERES) {
      const z = zoneDuPoste(r.poste);
      expect(z.debut, r.poste).toBeGreaterThanOrEqual(0);
      expect(z.fin, r.poste).toBeLessThanOrEqual(1);
    }
  });

  it('ne font se chevaucher aucune zone, réglages compris', () => {
    for (let i = 1; i < REPERES.length; i += 1) {
      const avant = zoneDuPoste((REPERES[i - 1] as { poste: Poste }).poste);
      const apres = zoneDuPoste((REPERES[i] as { poste: Poste }).poste);
      expect(avant.fin, `${i}`).toBeLessThanOrEqual(apres.debut);
    }
  });

  it('ouvrent la zone du moule dès l’entrée du tapis : il y a une fenêtre', () => {
    const z = zoneDuPoste('moule');
    expect(z.debut).toBe(0);
    expect(z.fin).toBeGreaterThan(0.05);
  });

  it('donnent au four la plus large zone : on y vise un instant', () => {
    const four = repereDe('four');
    for (const r of REPERES) {
      if (r.poste !== 'four') expect(four.rayon).toBeGreaterThanOrEqual(r.rayon);
    }
  });

  it('donnent une aide à chaque poste', () => {
    for (const r of REPERES) {
      expect(r.aide.length, r.poste).toBeGreaterThan(20);
      expect(r.court.length, r.poste).toBeLessThanOrEqual(8);
    }
  });
});

describe('zoneDuPoste', () => {
  it('rend l’approche pour un réglage : la zone se ferme là où il prélève', () => {
    expect(zoneDuPoste('glacage')).toEqual({ debut: 0.7, fin: 0.8 });
  });

  it('rend une zone symétrique pour une action', () => {
    const z = zoneDuPoste('pate');
    expect(z.debut).toBeCloseTo(0.21, 6);
    expect(z.fin).toBeCloseTo(0.39, 6);
  });

  it('s’accorde avec dansLaZone sur toute la longueur du tapis', () => {
    for (const r of REPERES) {
      const z = zoneDuPoste(r.poste);
      for (let x = 0; x <= 1; x += 0.005) {
        expect(dansLaZone(r.poste, x), `${r.poste} @ ${x.toFixed(3)}`).toBe(
          x >= z.debut - 1e-9 && x <= z.fin + 1e-9,
        );
      }
    }
  });
});

describe('avancementDansLaZone', () => {
  it('mesure l’avancement de zéro à un', () => {
    const z = zoneDuPoste('four');
    expect(avancementDansLaZone('four', z.debut)).toBeCloseTo(0, 6);
    expect(avancementDansLaZone('four', z.fin)).toBeCloseTo(1, 6);
  });

  it('borne au lieu de sortir de l’échelle', () => {
    expect(avancementDansLaZone('four', 0)).toBe(0);
    expect(avancementDansLaZone('four', 1)).toBe(1);
  });

  it('refuse un poste inconnu au lieu de rendre une valeur inventée', () => {
    expect(() => repereDe('garniture' as never)).toThrow();
  });
});
```

  Ajouter en tête du fichier de test l'import de `zoneDuPoste` et du type
  `Poste` depuis `./postes`.

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- paliers`
  Attendu : ÉCHEC — `zoneDuPoste is not a function` puis
  « expected length 7 to be 5 ».
- [ ] **Étape 3 : l'implémentation minimale**
  Remplacer `packages/engine/src/criteres.ts` par :

```ts
/**
 * Ce sur quoi une commande peut être jugée.
 *
 * Quatre critères, un par poste qui laisse une trace visible sur le gâteau
 * fini. La garniture et la finition en faisaient partie ; elles n'y sont plus,
 * parce qu'un critère qu'on ne voit pas ne se joue pas — on le subit.
 *
 * Un critère n'existe que si le poste correspondant est ouvert. Reprocher un
 * glaçage manquant au premier service, alors que la molette n'est pas encore à
 * l'écran, serait une faute de conception déguisée en difficulté.
 *
 * La cuisson est à part et n'est jamais dans cette liste : personne ne commande
 * un gâteau brûlé. Elle pèse comme une qualité de fabrication, et le verdict la
 * nomme quand elle rate.
 */

import type { Palier } from './paliers';

export const CRITERES = ['forme', 'etages', 'glacage', 'decor'] as const;
export type Critere = (typeof CRITERES)[number];

export const LIBELLE_CRITERE: Record<Critere, string> = {
  forme: 'Forme',
  etages: 'Étages',
  glacage: 'Glaçage',
  decor: 'Décor',
};

/** Les critères que ce palier fait porter, dans l'ordre du tapis. */
export function criteresDuPalier(p: Palier): Critere[] {
  const ouverts = new Set(p.postes);
  const liste: Critere[] = [];
  if (ouverts.has('moule')) liste.push('forme');
  if (ouverts.has('pate')) liste.push('etages');
  if (ouverts.has('glacage')) liste.push('glacage');
  if (ouverts.has('decor')) liste.push('decor');
  return liste;
}
```

  Remplacer `packages/engine/src/postes.ts` par :

```ts
/**
 * Les cinq postes de la chaîne, et la distinction qui fait le jeu.
 *
 * Un poste de **réglage** se pré-règle : la molette garde sa position, et
 * chaque moule qui passe emporte celle qu'elle avait à cet instant-là. Dès
 * qu'il y en a deux qui demandent des choses différentes, la molette devient un
 * objet qu'on se dispute, et c'est là que le jeu commence.
 *
 * Un poste d'**action** ne se pré-règle pas : il faut être là quand le moule
 * passe. Verser la pâte, défourner, poser les décors. Ces trois-là donnent son
 * tempo à la chaîne.
 *
 * Les positions ne sont pas régulières, et c'est exactement pour cela que
 * `zoneDuPoste` existe : l'écran peint la zone **à sa vraie largeur**, à
 * l'aplomb du poste. Une étiquette qui n'est pas au-dessus de la chose qu'elle
 * nomme est pire que pas d'étiquette — l'audit de v1 a mesuré 426 px d'écart
 * sur 1 280 entre la plaque « FOUR » et le four.
 */

export const POSTES = ['moule', 'pate', 'four', 'glacage', 'decor'] as const;
export type Poste = (typeof POSTES)[number];

export type GenrePoste = 'reglage' | 'action';

export interface Repere {
  poste: Poste;
  /** Ce qu'on lit sur la pancarte au-dessus. */
  titre: string;
  /** La version courte, pour la plaque peinte sous le tapis. Huit signes au plus. */
  court: string;
  /** Une ligne de mode d'emploi, dite par la répétition. */
  aide: string;
  genre: GenrePoste;
  /**
   * Pour un réglage, l'instant du prélèvement. Pour une action, le centre de la
   * zone.
   */
  position: number;
  /**
   * La longueur de tapis pendant laquelle le poste est atteignable. Pour un
   * réglage, elle s'étend **avant** la position : c'est le temps qu'on a pour
   * tourner la molette. Pour une action, elle est symétrique.
   */
  rayon: number;
}

export const REPERES: readonly Repere[] = [
  {
    poste: 'moule',
    titre: 'Moule',
    court: 'Moule',
    aide: 'Tournez la molette sur la forme demandée avant que le moule ne quitte le distributeur.',
    genre: 'reglage',
    position: 0.12,
    rayon: 0.12,
  },
  {
    poste: 'pate',
    titre: 'Pâte',
    court: 'Pâte',
    aide: 'Un appui, un étage. Trois au maximum, du bas vers le haut.',
    genre: 'action',
    position: 0.3,
    rayon: 0.09,
  },
  {
    poste: 'four',
    titre: 'Four',
    court: 'Four',
    aide: 'La bande dorée est peinte sur le tapis. Défournez quand le gâteau y est.',
    genre: 'action',
    position: 0.55,
    rayon: 0.13,
  },
  {
    poste: 'glacage',
    titre: 'Glaçage',
    court: 'Glaçage',
    aide: 'La couleur du dessus. « Sans » est une réponse comme une autre.',
    genre: 'reglage',
    position: 0.8,
    rayon: 0.1,
  },
  {
    poste: 'decor',
    titre: 'Décor',
    court: 'Décor',
    aide: 'Chaque appui pose ou retire. La commande dit lesquels, et seulement ceux-là.',
    genre: 'action',
    position: 0.91,
    rayon: 0.07,
  },
];

const PAR_POSTE = new Map(REPERES.map((r) => [r.poste, r]));

export function repereDe(poste: Poste): Repere {
  const trouve = PAR_POSTE.get(poste);
  if (!trouve) throw new Error(`poste inconnu : ${poste}`);
  return trouve;
}

export interface Zone {
  debut: number;
  fin: number;
}

/**
 * L'étendue du tapis où ce poste vit — celle qu'on peint, celle qu'on mesure.
 *
 * Un réglage se ferme à sa position : sa zone est donc l'approche. Peindre une
 * bande centrée sur le prélèvement laisserait croire qu'on peut encore tourner
 * la molette après le trait, ce qui est exactement le contraire de la règle.
 */
export function zoneDuPoste(poste: Poste): Zone {
  const r = repereDe(poste);
  return r.genre === 'reglage'
    ? { debut: r.position - r.rayon, fin: r.position }
    : { debut: r.position - r.rayon, fin: r.position + r.rayon };
}

/** La pièce est-elle dans la zone où ce poste accepte une action ? */
export function dansLaZone(poste: Poste, x: number): boolean {
  const z = zoneDuPoste(poste);
  return x >= z.debut && x <= z.fin;
}

/** Où en est la pièce dans la zone du poste, de 0 (elle entre) à 1 (elle sort). */
export function avancementDansLaZone(poste: Poste, x: number): number {
  const z = zoneDuPoste(poste);
  return Math.min(1, Math.max(0, (x - z.debut) / (z.fin - z.debut)));
}
```

- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- paliers`
  Attendu : les blocs `REPERES`, `zoneDuPoste` et `avancementDansLaZone`
  passent. Les blocs `PALIERS` et `criteresDuPalier` échouent encore : la
  tâche 1.5 réécrit `paliers.ts`.
- [ ] **Étape 5 : commit**
  `git commit -am "Ramène la chaîne à cinq postes, et rend à chacun sa vraie zone"`

### Tâche 1.4 : `nom.ts` et `palette.ts` perdent leurs deux clauses

**Fichiers :**
- Modifier : `packages/engine/src/nom.ts:45-58` (`GARNITURE_MOT`, `FINITION_MOT`),
  `:114-121` (`nomGarniture`, `nomFinition`), `:137-194` (`petitNom`, `nommer`)
- Modifier : `packages/engine/src/palette.ts:39-54` (`GARNITURE_TEINTES`)
- Test : `packages/engine/src/nom.test.ts`, `packages/engine/src/palette.test.ts`

C'est l'unique exception permise sur `nom.ts` : la **grammaire** ne bouge pas
(genre de la forme, élision, accord du participe, `enumerer`), seules les deux
clauses qui parlent de champs disparus s'en vont.

- [ ] **Étape 1 : écrire le test qui échoue**
  Dans `packages/engine/src/nom.test.ts`, remplacer tout appel à
  `nomGarniture` / `nomFinition` et ajouter :

```ts
describe('nommer, sans garniture ni finition', () => {
  it('nomme un gâteau glacé avec l’accord juste', () => {
    expect(
      nommer({
        forme: 'etoile',
        couches: ['vanille', 'chocolat'],
        cuisson: 'dore',
        glacage: 'fraise',
        decors: [],
      }),
    ).toBe('L’étoile à deux étages vanille-chocolat, glacée fraise');
  });

  it('nomme un gâteau nu sans traîner de virgule', () => {
    const nom = nommer({
      forme: 'rond',
      couches: ['vanille'],
      cuisson: 'dore',
      glacage: 'aucun',
      decors: [],
    });
    expect(nom).not.toMatch(/,\s*$/);
    expect(nom).not.toMatch(/garniture|finition|lisse|vagues|gouttes/i);
  });

  it('énumère les décors à la fin, avec « et »', () => {
    expect(
      nommer({
        forme: 'coeur',
        couches: ['chocolat'],
        cuisson: 'dore',
        glacage: 'chocolat',
        decors: ['pepites', 'cerise'],
      }),
    ).toMatch(/des pépites et une cerise$/);
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- nom`
  Attendu : ÉCHEC de compilation — « Property 'garniture' is missing » sur les
  littéraux de gâteau du test.
- [ ] **Étape 3 : l'implémentation minimale**
  Dans `nom.ts` : supprimer `GARNITURE_MOT`, `FINITION_MOT`, `nomGarniture`,
  `nomFinition` et les imports de `Garniture` / `Finition` ; dans `petitNom` et
  `nommer`, retirer les morceaux qui les utilisaient. Vérifier que la ponctuation
  ne laisse pas de virgule orpheline quand le glaçage vaut `aucun` — c'est ce
  que le deuxième test garde.
  Dans `palette.ts` : supprimer `GARNITURE_TEINTES` et l'import de `Garniture` ;
  dans `palette.test.ts`, supprimer le bloc qui la mesure.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- "nom|palette"`
  Attendu : deux fichiers verts.
- [ ] **Étape 5 : commit**
  `git commit -am "Retire de la grammaire et de la palette les deux mots qui n'ont plus d'objet"`

### Tâche 1.5 : `paliers.ts` réécrit selon la table de la conception

C'est la correction du P0 le plus grave de l'audit : « la règle centrale du jeu
est inerte pendant six services ». **Deux moules dès le premier service**, et un
seul levier de difficulté à la fois.

**Fichiers :**
- Modifier : `packages/engine/src/paliers.ts` (entier)
- Test : `packages/engine/src/paliers.test.ts` (bloc `PALIERS`)

La table de la conception, traduite en nombres. `vitesse` n'est pas un champ :
c'est `30 / traversee`, et la colonne est là pour se relire.

| S | formes | parfums | étages | glaçages | décors (catalogue) | décorsMax | simultanés | écart | traversée | vitesse |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 1 | 1 (`aucun`) | 0 | 0 | 2 | 0,50 | 30 | 1,0 |
| 2 | 2 | 2 | 1-2 | 1 | 0 | 0 | 2 | 0,50 | 30 | 1,0 |
| 3 | 2 | 2 | 1-2 | 2 | 0 | 0 | 2 | 0,50 | 30 | 1,0 |
| 4 | 3 | 3 | 1-2 | 2 | 0 | 0 | 2 | 0,50 | 27 | 1,1 |
| 5 | 3 | 3 | 1-2 | 2 | 2 | 1 | 2 | 0,50 | 27 | 1,1 |
| 6 | 3 | 3 | 1-3 | 3 | 2 | 1 | **3** | 0,33 | 27 | 1,1 |
| 7 | 3 | 4 | 1-3 | 3 | 3 | 2 | 3 | 0,33 | 25 | 1,2 |
| 8 | 4 | 4 | 1-3 | 4 | 3 | 2 | 3 | 0,33 | 23 | 1,3 |
| 9 | 4 | 4 | 1-3 | 4 | 4 | 2 | 3 | 0,33 | 21,5 | 1,4 |
| 10 | 4 | 4 | 1-3 | 4 | 4 | 2 | 3 | 0,33 | 20 | 1,5 |

**Les deux premières formes sont `rond` et `coeur`, jamais `rond` et `carre`.**
L'audit (P3) a mesuré que rond et carré ne se distinguent que par 16 % de rayon
aux flancs, aplatis à 0,42 en perspective : c'est la paire la plus coûteuse du
catalogue, et la donner en premier serait choisir le pire départ possible. Le
carré arrive au service 4, l'étoile au service 8.

Même raisonnement pour les parfums : `vanille` (77 % de luminance) et `chocolat`
(9 %) d'abord — les deux extrêmes —, `fraise` au 4, `pistache` au 7.

Le catalogue de glaçages compte `aucun` comme un choix, parce que c'en est un :
« Sans glaçage est une commande, pas un oubli ». Au service 3 il n'y a donc que
deux boutons, `aucun` et `fraise` — et `fraise` n'est pas encore un parfum de
pâte, ce qui rend le glaçage lisible sans ambiguïté le jour où il ouvre.

`memoire` disparaît : la carte ne se retourne plus, puisqu'elle ne bouge plus.
La colonne « ce qui est nouveau » du service 10 dit « vitesse, quota », pas
« mémoire ».

- [ ] **Étape 1 : écrire le test qui échoue**
  Remplacer le bloc `describe('PALIERS', …)` de `paliers.test.ts` par :

```ts
describe('PALIERS', () => {
  it('sont dix, numérotés dans l’ordre, sans trou', () => {
    expect(PALIERS).toHaveLength(10);
    PALIERS.forEach((p, i) => expect(p.numero).toBe(i + 1));
  });

  it('ouvrent toujours le moule, la pâte et le four', () => {
    for (const p of PALIERS) {
      expect(p.postes, `palier ${p.numero}`).toContain('moule');
      expect(p.postes).toContain('pate');
      expect(p.postes).toContain('four');
    }
  });

  it('n’ouvrent que des postes qui existent, et n’en retirent jamais', () => {
    let ouverts = new Set<string>();
    for (const p of PALIERS) {
      for (const poste of p.postes) expect(POSTES).toContain(poste);
      for (const deja of ouverts) {
        expect(p.postes, `palier ${p.numero} a perdu ${deja}`).toContain(deja);
      }
      ouverts = new Set([...ouverts, ...p.postes]);
    }
  });

  it('mettent deux moules sur le tapis dès le premier service', () => {
    // Le P0 de l’audit : `simultanes: 1` rendait la règle du jeu inerte
    // pendant six services, soit dix-huit minutes avant que Tartopom
    // commence. Deux moules dès la première minute, ou ce n’est pas Tartopom.
    expect((PALIERS[0] as { simultanes: number }).simultanes).toBe(2);
  });

  it('ne ralentissent jamais le tapis et ne le désencombrent jamais', () => {
    for (let i = 1; i < PALIERS.length; i += 1) {
      const avant = PALIERS[i - 1];
      const apres = PALIERS[i];
      if (!avant || !apres) continue;
      expect(apres.traversee, `palier ${apres.numero}`).toBeLessThanOrEqual(avant.traversee);
      expect(apres.simultanes).toBeGreaterThanOrEqual(avant.simultanes);
    }
  });

  it('n’ajoutent jamais plus de deux nouveautés d’un palier au suivant', () => {
    // La difficulté monte sur trois leviers — catalogue, densité, vitesse —
    // et la conception demande « un seul à la fois ». Deux services y
    // dérogent explicitement (le 8 : une forme et un glaçage) ; trois, jamais.
    const taille = (p: (typeof PALIERS)[number]) => [
      p.formes.length,
      p.parfums.length,
      p.etagesMax,
      p.glacages.length,
      p.decors.length,
      p.simultanes,
      Math.round(300 / p.traversee),
    ];
    for (let i = 1; i < PALIERS.length; i += 1) {
      const a = taille(PALIERS[i - 1] as (typeof PALIERS)[number]);
      const b = taille(PALIERS[i] as (typeof PALIERS)[number]);
      const bouges = a.filter((v, k) => v !== b[k]).length;
      expect(bouges, `du palier ${i} au ${i + 1}`).toBeLessThanOrEqual(2);
    }
  });

  it('donnent deux à quatre choix par poste, jamais plus', () => {
    // Loi 3 de la conception : la richesse vient de la combinaison et de la
    // densité, pas du catalogue.
    for (const p of PALIERS) {
      expect(p.formes.length, `formes, palier ${p.numero}`).toBeLessThanOrEqual(4);
      expect(p.parfums.length, `parfums, palier ${p.numero}`).toBeLessThanOrEqual(4);
      expect(p.glacages.length, `glaçages, palier ${p.numero}`).toBeLessThanOrEqual(4);
      expect(p.decors.length, `décors, palier ${p.numero}`).toBeLessThanOrEqual(4);
    }
  });

  it('commencent par les deux formes et les deux parfums les plus distincts', () => {
    // rond/carré ne diffèrent que de 16 % de rayon aux flancs : la pire paire
    // du catalogue ne peut pas être la première qu’on montre.
    expect((PALIERS[0] as { formes: readonly string[] }).formes).toEqual(['rond', 'coeur']);
    expect((PALIERS[0] as { parfums: readonly string[] }).parfums).toEqual([
      'vanille',
      'chocolat',
    ]);
  });

  it('laissent toujours de quoi fabriquer ce qu’ils demandent', () => {
    for (const p of PALIERS) {
      expect(p.formes.length, `palier ${p.numero}`).toBeGreaterThan(0);
      expect(p.parfums.length).toBeGreaterThan(0);
      expect(p.glacages.length).toBeGreaterThan(0);
      expect(p.etagesMin).toBeGreaterThanOrEqual(1);
      expect(p.etagesMax).toBeGreaterThanOrEqual(p.etagesMin);
      expect(p.decorsMax).toBeGreaterThanOrEqual(p.decorsMin);
      expect(p.decors.length).toBeGreaterThanOrEqual(p.decorsMax);
    }
  });

  it('gardent le tapis assez long pour que les moules ne se chevauchent pas', () => {
    for (const p of PALIERS) {
      expect(p.ecart * (p.simultanes - 1), `palier ${p.numero}`).toBeLessThan(1);
    }
  });

  it('laissent chaque recette de la maison servable quelque part', () => {
    for (const recette of RECETTES) {
      const quelquePart = PALIERS.some((p) => recetteFaisable(recette, p));
      expect(quelquePart, `${recette.nom} n’est servable à aucun palier`).toBe(true);
    }
  });

  it('donnent au dernier palier un quota qu’on n’atteint pas : c’est la croisière', () => {
    expect((PALIERS[PALIERS.length - 1] as { quota: number }).quota).toBeGreaterThan(100);
  });
});

describe('criteresDuPalier', () => {
  it('ne juge que sur des postes ouverts', () => {
    for (const p of PALIERS) {
      for (const critere of criteresDuPalier(p)) {
        const poste = { forme: 'moule', etages: 'pate', glacage: 'glacage', decor: 'decor' }[
          critere
        ];
        expect(p.postes, `palier ${p.numero}`).toContain(poste);
      }
    }
  });

  it('en donne deux au premier service et quatre au dernier', () => {
    expect(criteresDuPalier(palier(1))).toEqual(['forme', 'etages']);
    expect(criteresDuPalier(palier(10))).toEqual(['forme', 'etages', 'glacage', 'decor']);
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- paliers`
  Attendu : ÉCHEC — « expected 1 to be 2 » sur `simultanes` du premier palier.
- [ ] **Étape 3 : l'implémentation minimale**
  Remplacer `packages/engine/src/paliers.ts` par :

```ts
/**
 * La montée en difficulté, écrite comme une carrière.
 *
 * Trois leviers, et **un seul à la fois** : le catalogue (combien de choix par
 * poste), la densité (combien de moules sur le tapis), la vitesse. C'est ce que
 * Comfy Cakes fait mal — tout à la fois, par palier — et ce que Tartopom v1
 * faisait à l'envers : le contenu d'abord, la densité au septième service.
 *
 * La correction la plus importante de v2 tient dans une ligne : `simultanes: 2`
 * **dès le premier service**. La règle du jeu — un réglage appartient à la
 * machine — n'existe que si deux moules se disputent la même molette. Avec un
 * seul moule sur le tapis, on règle tout d'avance et il ne se passe rien ;
 * l'audit de v1 a mesuré dix-huit minutes de ce rien avant que le jeu commence.
 *
 * Les nombres de `traversee` ont été réglés par simulation (`simulation.ts`),
 * avec une cible : un service dure entre 1 min 30 et 3 min.
 */

import type { Decor, Forme, Glacage, Parfum } from './gateau';
import type { Poste } from './postes';

export interface Palier {
  numero: number;
  titre: string;
  /** Ce que le palier apporte, en une ligne, montrée à son ouverture. */
  devise: string;
  /** Les pupitres ouverts, dans l'ordre du tapis. */
  postes: Poste[];
  formes: readonly Forme[];
  parfums: readonly Parfum[];
  glacages: readonly Glacage[];
  decors: readonly Decor[];
  etagesMin: number;
  etagesMax: number;
  decorsMin: number;
  decorsMax: number;
  /** Secondes pour traverser le tapis de bout en bout. */
  traversee: number;
  /** Combien de moules peuvent être sur le tapis en même temps. */
  simultanes: number;
  /** Écart minimal entre deux moules, en fraction de tapis. */
  ecart: number;
  /** Gâteaux à livrer avant le palier suivant, en nuit blanche. */
  quota: number;
}

/** La traversée de référence. `vitesse` de la conception vaut `BASE / traversee`. */
const BASE = 30;

const F2: readonly Forme[] = ['rond', 'coeur'];
const F3: readonly Forme[] = ['rond', 'coeur', 'carre'];
const F4: readonly Forme[] = ['rond', 'coeur', 'carre', 'etoile'];

const P2: readonly Parfum[] = ['vanille', 'chocolat'];
const P3: readonly Parfum[] = ['vanille', 'chocolat', 'fraise'];
const P4: readonly Parfum[] = ['vanille', 'chocolat', 'fraise', 'pistache'];

const G1: readonly Glacage[] = ['aucun'];
const G2: readonly Glacage[] = ['aucun', 'fraise'];
const G3: readonly Glacage[] = ['aucun', 'fraise', 'chocolat'];
const G4: readonly Glacage[] = ['aucun', 'fraise', 'chocolat', 'vanille'];

const D2: readonly Decor[] = ['cerise', 'vermicelles'];
const D3: readonly Decor[] = ['cerise', 'vermicelles', 'pepites'];
const D4: readonly Decor[] = ['cerise', 'vermicelles', 'pepites', 'perles'];

/** Le socle : tout fermé, tout au plus simple. Chaque palier n'écrit que ce qu'il change. */
const SOCLE: Omit<Palier, 'numero' | 'titre' | 'devise'> = {
  postes: ['moule', 'pate', 'four'],
  formes: F2,
  parfums: P2,
  glacages: G1,
  decors: [],
  etagesMin: 1,
  etagesMax: 1,
  decorsMin: 0,
  decorsMax: 0,
  traversee: BASE,
  simultanes: 2,
  ecart: 0.5,
  quota: 5,
};

const AVEC_GLACAGE: Poste[] = ['moule', 'pate', 'four', 'glacage'];
const TOUT: Poste[] = ['moule', 'pate', 'four', 'glacage', 'decor'];

export const PALIERS: readonly Palier[] = [
  {
    ...SOCLE,
    numero: 1,
    titre: 'Apprenti',
    devise: 'Deux moules sur le tapis, deux pâtes, un four. Tout Tartopom est là.',
  },
  {
    ...SOCLE,
    numero: 2,
    titre: 'Commis',
    devise: 'Les étages : le bec à pâte se presse une fois, ou deux.',
    etagesMax: 2,
  },
  {
    ...SOCLE,
    numero: 3,
    titre: 'Tourier',
    devise: 'Le glaçage ouvre. « Sans glaçage » est une commande, pas un oubli.',
    postes: AVEC_GLACAGE,
    etagesMax: 2,
    glacages: G2,
  },
  {
    ...SOCLE,
    numero: 4,
    titre: 'Pâtissier',
    devise: 'Un moule et un parfum de plus : le carré, et la fraise.',
    postes: AVEC_GLACAGE,
    formes: F3,
    parfums: P3,
    etagesMax: 2,
    glacages: G2,
    traversee: 27,
  },
  {
    ...SOCLE,
    numero: 5,
    titre: 'Chef de partie',
    devise: 'Le décor ouvre. Un seul à la fois, pour l’instant.',
    postes: TOUT,
    formes: F3,
    parfums: P3,
    etagesMax: 2,
    glacages: G2,
    decors: D2,
    decorsMax: 1,
    traversee: 27,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 6,
    titre: 'Second',
    devise: 'Trois moules en même temps, et un troisième étage.',
    postes: TOUT,
    formes: F3,
    parfums: P3,
    etagesMax: 3,
    glacages: G3,
    decors: D2,
    decorsMax: 1,
    simultanes: 3,
    ecart: 0.33,
    traversee: 27,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 7,
    titre: 'Chef',
    devise: 'La pistache, et un décor de plus. Le tapis prend de la vitesse.',
    postes: TOUT,
    formes: F3,
    parfums: P4,
    etagesMax: 3,
    glacages: G3,
    decors: D3,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 25,
    quota: 6,
  },
  {
    ...SOCLE,
    numero: 8,
    titre: 'Chef de cuisine',
    devise: 'L’étoile, et le glaçage vanille. Le catalogue est complet.',
    postes: TOUT,
    formes: F4,
    parfums: P4,
    etagesMax: 3,
    glacages: G4,
    decors: D3,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 23,
    quota: 7,
  },
  {
    ...SOCLE,
    numero: 9,
    titre: 'Chef étoilé',
    devise: 'Un quatrième décor, et le tapis ne ralentit plus.',
    postes: TOUT,
    formes: F4,
    parfums: P4,
    etagesMax: 3,
    glacages: G4,
    decors: D4,
    decorsMin: 1,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 21.5,
    quota: 8,
  },
  {
    ...SOCLE,
    numero: 10,
    titre: 'Le coup de feu',
    devise: 'Rien de neuf : tout, plus vite, et plus longtemps.',
    postes: TOUT,
    formes: F4,
    parfums: P4,
    etagesMax: 3,
    glacages: G4,
    decors: D4,
    decorsMin: 1,
    decorsMax: 2,
    simultanes: 3,
    ecart: 0.33,
    traversee: 20,
    quota: 999,
  },
];

/**
 * Le palier numéro `n`, en s'arrêtant au dernier. Le dixième ne se termine
 * jamais en nuit blanche : c'est le régime de croisière.
 */
export function palier(numero: number): Palier {
  const index = Math.min(Math.max(1, Math.floor(numero)), PALIERS.length) - 1;
  return PALIERS[index] as Palier;
}

export const DERNIER_PALIER = PALIERS.length;
```

- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- paliers`
  Attendu : tous les blocs verts **sauf** « laissent chaque recette de la maison
  servable quelque part » (les recettes v1 demandent du trèfle et de la fleur) —
  la tâche 1.9 les réécrit. Le noter et continuer.
- [ ] **Étape 5 : commit**
  `git commit -am "Réécrit les dix services : deux moules dès la première minute"`

### Tâche 1.6 : le code perd cinq bits et gagne cinq de marge

**Fichiers :**
- Modifier : `packages/engine/src/code.ts:12-31` (le commentaire), `:38-49`
  (`CHAMPS`), `:71-130` (`empaqueter` / `depaqueter`)
- Test : `packages/engine/src/code.test.ts`

**Ce qui ne bouge pas :** `ALPHABET`, `INDULGENCE`, `controle`, `coder`,
`decoder`, `codeValide`, `SIGNES = 7`. Le code reste huit caractères en deux
groupes de quatre, avec sa somme de contrôle, et le test de marge reste — il
mesure simplement plus de marge.

Nouveau découpage, 28 bits sur les 35 :

```
forme     3 bits   (8 valeurs)
étages    2 bits   (0 à 3)
couche 1  3 bits
couche 2  3 bits
couche 3  3 bits
cuisson   2 bits   (4 valeurs)
glaçage   4 bits   (9 valeurs, dont « aucun »)
décors    8 bits   un bit par décor du catalogue
```

- [ ] **Étape 1 : écrire le test qui échoue**
  Dans `packages/engine/src/code.test.ts`, remplacer le bloc `describe('CHAMPS')` par :

```ts
describe('CHAMPS', () => {
  it('tient dans les trente-cinq bits que sept signes en base 32 portent', () => {
    const utilises = CHAMPS.reduce((somme, c) => somme + c.bits, 0);
    expect(utilises).toBeLessThanOrEqual(BITS_DISPONIBLES);
  });

  it('garde sept bits de marge : la place que les deux postes supprimés rendent', () => {
    // v1 en avait deux, et le README avertissait que le jour où ils
    // manqueraient il faudrait un huitième signe, pas un rognage. La garniture
    // et la finition en rendent cinq. Ce test échoue avant qu’on ne rogne.
    const utilises = CHAMPS.reduce((somme, c) => somme + c.bits, 0);
    expect(BITS_DISPONIBLES - utilises).toBe(7);
  });

  it('donne à chaque champ assez de bits pour son catalogue', () => {
    for (const champ of CHAMPS) {
      expect(2 ** champ.bits, champ.nom).toBeGreaterThanOrEqual(champ.valeurs);
    }
  });

  it('ne décrit plus ni garniture ni finition', () => {
    const noms = CHAMPS.map((c) => c.nom);
    expect(noms).not.toContain('garniture');
    expect(noms).not.toContain('finition');
  });
});
```

  Et remplacer, dans le bloc `empaqueter / depaqueter`, le test des mille
  gâteaux au hasard pour qu'il tire sur cinq champs au lieu de sept.
- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- code`
  Attendu : ÉCHEC — « expected 2 to be 7 » sur la marge.
- [ ] **Étape 3 : l'implémentation minimale**
  Dans `code.ts` : retirer de `CHAMPS` les entrées `garniture` et `finition` ;
  retirer des tableaux `champs` d'`empaqueter` les deux `indexOuZero`
  correspondants ; dans `depaqueter`, décaler les index lus (`lus[5]` devient la
  cuisson, `lus[6]` le glaçage, `lus[7]` le masque de décors) et retirer les deux
  champs du littéral rendu. Réécrire le commentaire de tête avec le nouveau
  découpage et la phrase : « Les codes de v1 ne sont plus valables ; c'est assumé,
  le jeu n'a pas encore de public à qui ils manqueraient. »
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- code`
  Attendu : `Tests  16 passed`, dont l'aller-retour sur mille gâteaux.
- [ ] **Étape 5 : commit**
  `git commit -am "Rend au code les cinq bits des deux postes supprimés"`

### Tâche 1.7 : la chaîne à deux molettes, et la fenêtre sur le moule

C'est le cœur de la partie 1, et la correction du deuxième P0 de l'audit : « la
forme est scellée à `x = 0`, sans fenêtre de réaction ». Deux changements de
mécanique :

1. **Deux molettes** au lieu de quatre : `moule` et `glacage`.
2. **Le moule suit la molette, puis se verrouille.** Tant qu'il n'a pas franchi
   `position` du poste `moule` (0,12 de tapis, soit 3,6 s au premier service),
   sa forme est celle qu'affiche la molette **en ce moment** : on la voit changer
   sur le tapis quand on tourne. Au franchissement, elle se verrouille avec un
   clac. C'est la loi 2 de la conception — le gâteau se construit sous les yeux —
   appliquée au seul poste qui ne l'avait pas.

**Fichiers :**
- Modifier : `packages/engine/src/chaine.ts:34-40` (`Reglages`), `:167-208`
  (`nouvelleChaine`, `changerDePalier`), `:345-357` (`prelever`), `:366-387`
  (`CRITERE_DU_POSTE`, `valeurScellee`), `:389-465` (`unPas`), `:495-502`
  (`carteVisible`, supprimé)
- Test : `packages/engine/src/chaine.test.ts`

- [ ] **Étape 1 : écrire le test qui échoue**
  Dans `packages/engine/src/chaine.test.ts` : supprimer le bloc
  `describe('carteVisible', …)`, adapter les blocs existants (deux molettes au
  lieu de quatre) et **ajouter** :

```ts
describe('la fenêtre du moule', () => {
  it('laisse le moule suivre la molette tant qu’il n’a pas franchi le poste', () => {
    // Le P0 de v1 : la forme était scellée à x = 0, à la milliseconde de
    // l’entrée. Deux chances sur trois de perdre le premier gâteau de chaque
    // service sans avoir pu rien faire.
    let c = nouvelleChaine(1, 7, undefined, 6);
    c = avancer(c, 1 / 60).chaine;
    const piece = c.pieces[0];
    expect(piece).toBeDefined();
    expect(piece?.passes).toEqual([]);

    c = regler(c, 'moule', 'coeur');
    c = avancer(c, 1 / 60).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('coeur');

    c = regler(c, 'moule', 'rond');
    c = avancer(c, 1 / 60).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('rond');
  });

  it('verrouille la forme au franchissement, et la molette n’y peut plus rien', () => {
    let c = nouvelleChaine(1, 7, undefined, 6);
    c = regler(c, 'moule', 'coeur');
    c = jusquA(c, (x) => (x.pieces[0]?.passes.includes('moule') ?? false)).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('coeur');

    c = regler(c, 'moule', 'rond');
    c = avancer(c, 0.5).chaine;
    expect(c.pieces[0]?.gateau.forme).toBe('coeur');
  });

  it('donne au joueur au moins trois secondes pour tourner la molette', () => {
    const p = palier(1);
    const secondes = repereDe('moule').position * p.traversee;
    expect(secondes).toBeGreaterThanOrEqual(3);
  });

  it('annonce le verrouillage comme n’importe quel autre prélèvement', () => {
    let c = nouvelleChaine(1, 7, undefined, 6);
    c = regler(c, 'moule', 'coeur');
    const vus: string[] = [];
    for (let i = 0; i < 400; i += 1) {
      const pas = avancer(c, 1 / 60);
      c = pas.chaine;
      for (const f of pas.franchissements) if (f.poste === 'moule') vus.push(f.valeur ?? '');
      if (vus.length > 0) break;
    }
    expect(vus[0]).toBe('cœur');
  });
});

describe('les deux molettes', () => {
  it('n’en compte plus que deux : le moule et le glaçage', () => {
    const c = nouvelleChaine(3, 11, undefined, 8);
    expect(Object.keys(c.reglages).sort()).toEqual(['glacage', 'moule']);
  });

  it('sert deux moules différemment quand la molette tourne entre les deux', () => {
    let c = nouvelleChaine(3, 11, undefined, 8);
    c = regler(c, 'glacage', 'fraise');
    c = jusquA(c, (x) => x.pieces.some((p) => p.passes.includes('glacage'))).chaine;
    const premier = c.pieces.find((p) => p.passes.includes('glacage'));
    expect(premier?.gateau.glacage).toBe('fraise');

    c = regler(c, 'glacage', 'aucun');
    c = jusquA(
      c,
      (x) => x.pieces.filter((p) => p.passes.includes('glacage')).length >= 2,
    ).chaine;
    const second = c.pieces
      .filter((p) => p.passes.includes('glacage'))
      .find((p) => p.id !== premier?.id);
    expect(second?.gateau.glacage).toBe('aucun');
  });
});

describe('la densité', () => {
  it('met deux moules sur le tapis au premier service, et pas un', () => {
    let c = nouvelleChaine(1, 3, undefined, 12);
    let vuADeux = false;
    for (let i = 0; i < 60 * 90 && !vuADeux; i += 1) {
      c = avancer(c, 1 / 60).chaine;
      if (c.pieces.length >= 2) vuADeux = true;
    }
    expect(vuADeux, 'jamais deux moules sur le tapis au service 1').toBe(true);
  });

  it('en met trois au sixième', () => {
    let c = nouvelleChaine(6, 3, undefined, 12);
    let max = 0;
    for (let i = 0; i < 60 * 120; i += 1) {
      c = avancer(c, 1 / 60).chaine;
      max = Math.max(max, c.pieces.length);
    }
    expect(max).toBe(3);
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- chaine`
  Attendu : ÉCHEC — « expected [ 'moule' ] to deeply equal [] » (la pièce entre
  encore avec `passes: ['moule']`).
- [ ] **Étape 3 : l'implémentation minimale**
  Dans `packages/engine/src/chaine.ts` :

```ts
/** Ce que les molettes affichent en ce moment. */
export interface Reglages {
  moule: Forme;
  glacage: Glacage;
}
```

  Dans `nouvelleChaine`, `reglages` devient
  `{ moule: (p.formes[0] ?? 'rond') as Forme, glacage: 'aucun' }`.
  Dans `changerDePalier`, ne garder que les deux lignes correspondantes.
  Remplacer `prelever` par :

```ts
/** Un poste de réglage vient d'être franchi : le moule emporte la valeur affichée. */
function prelever(gateau: Gateau, poste: Poste, reglages: Reglages): Gateau {
  switch (poste) {
    case 'moule':
      return { ...gateau, forme: reglages.moule };
    case 'glacage':
      return { ...gateau, glacage: reglages.glacage };
    default:
      return gateau;
  }
}
```

  Remplacer `CRITERE_DU_POSTE` par
  `{ moule: 'forme', pate: 'etages', glacage: 'glacage', decor: 'decor' }`.
  Remplacer `valeurScellee` par :

```ts
function valeurScellee(gateau: Gateau, poste: Poste): string | null {
  switch (poste) {
    case 'moule':
      return nomForme(gateau.forme);
    case 'glacage':
      return gateau.glacage === 'aucun' ? 'sans glaçage' : nomParfum(gateau.glacage);
    default:
      return null;
  }
}
```

  (importer `nomForme` et `nomParfum` depuis `./nom`).
  Dans `unPas`, **au début de la boucle sur les pièces**, ajouter le suivi :

```ts
    let gateau = piece.gateau;
    let passes = piece.passes;
    const scelles: Poste[] = [];

    // Le moule suit la molette tant qu'il ne l'a pas franchie.
    //
    // v1 scellait la forme à x = 0, à la milliseconde de l'entrée : le premier
    // gâteau de chaque service était perdu d'avance, et le seul geste que le
    // jeu exigeait d'abord n'avait aucune fenêtre. Ici la forme se voit changer
    // sur le tapis pendant qu'on tourne, puis se verrouille au franchissement —
    // ce qui rend la règle « le réglage appartient à la machine » observable
    // dès le premier moule, au lieu de la faire deviner.
    if (!passes.includes('moule')) {
      gateau = { ...gateau, forme: chaine.reglages.moule };
    }
```

  Dans la création de la pièce, remplacer `passes: ['moule']` par `passes: []`.
  Supprimer `carteVisible` et l'import de `Palier.memoire`.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- chaine`
  Attendu : `Tests  40+ passed`, dont « donne au joueur au moins trois secondes »
  (0,12 × 30 = 3,6 s).
- [ ] **Étape 5 : commit**
  `git commit -am "Donne au moule une fenêtre, et au joueur le droit de voir sa forme changer"`

### Tâche 1.8 : la note et le bilan partiel suivent

**Fichiers :**
- Modifier : `packages/engine/src/note.ts:59-98` (`libelleCritere`, `critereJuste`)
- Modifier : `packages/engine/src/bilan.ts:52-59` (`POSTE_DU_CRITERE`), `:131-210`
  (`valeurAffichee`, `valeurVoulue`, `desaccords`)
- Test : `packages/engine/src/note.test.ts`, `packages/engine/src/bilan.test.ts`

Le moule redevient **remédiables** : il a maintenant une fenêtre, donc
`desaccords` doit le comparer au moule qui est sur le tapis et pas seulement à
la prochaine commande de la file. C'est ce qui permettra au pupitre de dire
« rond → cœur » deux secondes avant le verrouillage.

- [ ] **Étape 1 : écrire le test qui échoue**
  Ajouter à `packages/engine/src/bilan.test.ts` :

```ts
describe('desaccords, avec la fenêtre du moule', () => {
  it('avertit sur le moule qui est encore dans sa fenêtre', () => {
    let c = nouvelleChaine(1, 5, undefined, 6);
    c = avancer(c, 0.5).chaine;
    const piece = c.pieces[0];
    expect(piece).toBeDefined();
    const voulue = piece?.commande.gateau.forme;
    const autre = (palier(1).formes.find((f) => f !== voulue) ?? 'rond') as Forme;
    c = regler(c, 'moule', autre);

    const trouve = desaccords(c).find((d) => d.poste === 'moule');
    expect(trouve).toBeDefined();
    expect(trouve?.pieceId).toBe(piece?.id);
    expect(trouve?.voulu).toBe(nomForme(voulue as Forme));
  });

  it('se tait sur un moule dont la forme est déjà verrouillée', () => {
    let c = nouvelleChaine(1, 5, undefined, 6);
    c = jusquA(c, (x) => (x.pieces[0]?.passes.includes('moule') ?? false)).chaine;
    const piece = c.pieces[0];
    const autre = (palier(1).formes.find((f) => f !== piece?.gateau.forme) ?? 'rond') as Forme;
    c = regler(c, 'moule', autre);
    const surCePiece = desaccords(c).find((d) => d.pieceId === piece?.id);
    expect(surCePiece).toBeUndefined();
  });

  it('ne connaît plus que deux postes de réglage', () => {
    const c = nouvelleChaine(10, 5, undefined, 12);
    for (const d of desaccords(c)) expect(['moule', 'glacage']).toContain(d.poste);
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- bilan`
  Attendu : ÉCHEC — le désaccord du moule porte `pieceId: null` (v1 ne regardait
  que la file).
- [ ] **Étape 3 : l'implémentation minimale**
  Dans `note.ts` : retirer les `case 'garniture'` et `case 'finition'` de
  `libelleCritere` et de `critereJuste`.
  Dans `bilan.ts` : `POSTE_DU_CRITERE` devient
  `{ forme: 'moule', etages: 'pate', glacage: 'glacage', decor: 'decor' }` ;
  `valeurAffichee` et `valeurVoulue` ne gardent que `moule` et `glacage` ;
  **supprimer le cas particulier du moule dans `desaccords`** — la boucle
  générale (« le moule le plus avancé parmi ceux qui n'ont pas encore franchi ce
  poste ») lui convient maintenant qu'il a une fenêtre, et l'on garde en repli la
  prochaine commande de la file quand le tapis est vide :

```ts
  for (const poste of ouverts) {
    const affiche = valeurAffichee(chaine, poste);
    if (affiche === null) continue;

    let cible: Piece | undefined;
    for (const piece of chaine.pieces) {
      if (piece.passes.includes(poste)) continue;
      if (!cible || piece.x > cible.x) cible = piece;
    }

    // Tapis vide, ou tous les moules ont franchi ce poste : c'est la prochaine
    // commande de la file qui compte, puisque c'est elle qui l'emportera.
    const commande = cible?.commande ?? chaine.file[0];
    if (!commande) continue;

    const voulu = valeurVoulue(commande, poste);
    if (voulu !== null && voulu !== affiche) {
      trouves.push({ poste, pieceId: cible?.id ?? null, affiche, voulu });
    }
  }
```

  Mettre à jour le commentaire de tête : le paragraphe qui explique pourquoi le
  moule était écarté n'est plus vrai, il faut le remplacer par la raison de son
  retour (la fenêtre).
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- "note|bilan"`
  Attendu : deux fichiers verts.
- [ ] **Étape 5 : commit**
  `git commit -am "Rend le moule remédiable : il a une fenêtre, l'avertissement sert enfin"`

### Tâche 1.9 : les douze recettes, réécrites dans le catalogue du service 10

**Fichiers :**
- Modifier : `packages/engine/src/recettes.ts` (entier)
- Test : `packages/engine/src/paliers.test.ts` (le test « laissent chaque recette
  de la maison servable quelque part », déjà écrit à la tâche 1.5)

> **À faire valider par Tom avant d'exécuter** (voir « Questions pour Tom »,
> point 4) : trois recettes changent de nom parce que leur ingrédient central
> n'existe plus (le caramel, le trèfle, la noisette), et toutes changent de
> composition pour tenir dans les quatre formes, quatre parfums, quatre glaçages
> et quatre décors du dernier service. Les noms et les histoires proposés
> ci-dessous sont une proposition ; ce sont des choix d'écriture, pas de code.

- [ ] **Étape 1 : écrire le test qui échoue**
  Ajouter à `packages/engine/src/recettes.test.ts` (créer le fichier) :

```ts
import { describe, expect, it } from 'vitest';
import { RECETTES, recetteDe } from './recettes';
import { memeRecette } from './gateau';
import { PALIERS } from './paliers';
import { recetteFaisable } from './commande';

describe('les douze recettes', () => {
  it('sont douze, avec des clés distinctes', () => {
    expect(RECETTES).toHaveLength(12);
    expect(new Set(RECETTES.map((r) => r.cle)).size).toBe(12);
  });

  it('sont toutes servables au dernier service : aucune recette morte', () => {
    const dernier = PALIERS[PALIERS.length - 1];
    for (const r of RECETTES) {
      expect(recetteFaisable(r, dernier as (typeof PALIERS)[number]), r.nom).toBe(true);
    }
  });

  it('ne se confondent deux à deux sur aucun couple', () => {
    for (let i = 0; i < RECETTES.length; i += 1) {
      for (let j = i + 1; j < RECETTES.length; j += 1) {
        const a = RECETTES[i];
        const b = RECETTES[j];
        if (!a || !b) continue;
        expect(memeRecette(a.gateau, b.gateau), `${a.nom} et ${b.nom}`).toBe(false);
      }
    }
  });

  it('portent toutes une histoire, et se retrouvent par leur clé', () => {
    for (const r of RECETTES) {
      expect(r.histoire.length, r.nom).toBeGreaterThan(20);
      expect(recetteDe(r.cle)).toBe(r);
    }
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- recettes`
  Attendu : ÉCHEC — « La Marguerite » n'est servable nulle part (`fleur` et
  `citron` ne sont plus dans aucun palier).
- [ ] **Étape 3 : l'implémentation minimale**
  Dans `packages/engine/src/recettes.ts`, garder le commentaire de tête,
  l'interface `Recette`, la fabrique `recette` (sans `garniture` ni `finition`)
  et `recetteDe` ; remplacer les douze littéraux par :

```ts
export const RECETTES: readonly Recette[] = [
  recette('tartopom', 'La Tartopom', 'La maison. Trois pommes n’y sont pour rien, c’est le nom qui a menti le premier.', {
    forme: 'rond',
    couches: ['vanille', 'fraise', 'vanille'],
    glacage: 'vanille',
    decors: ['perles'],
  }),
  recette('foret-noire', 'La Forêt du dimanche', 'Celle qu’on sort quand la famille vient sans prévenir.', {
    forme: 'rond',
    couches: ['chocolat', 'chocolat', 'chocolat'],
    glacage: 'chocolat',
    decors: ['cerise'],
  }),
  recette('coeur-brise', 'Le Cœur brisé', 'Un cœur, deux étages, aucune décoration. On ne rit pas de tout.', {
    forme: 'coeur',
    couches: ['fraise', 'chocolat'],
    glacage: 'fraise',
    decors: [],
  }),
  recette('etoile-filante', 'L’Étoile filante', 'Trois étages, un glaçage sombre, et des perles qui traînent derrière.', {
    forme: 'etoile',
    couches: ['chocolat', 'vanille', 'chocolat'],
    glacage: 'chocolat',
    decors: ['vermicelles', 'perles'],
  }),
  recette('pistou', 'Le Pistou', 'Pistache sur pistache, et rien dessus. Ceux qui n’aiment pas la pistache n’en commandent pas.', {
    forme: 'carre',
    couches: ['pistache', 'pistache'],
    glacage: 'aucun',
    decors: ['pepites'],
  }),
  recette('anniversaire', 'L’Anniversaire', 'Une cerise, obligatoirement. C’est la seule recette où le décor est le sujet.', {
    forme: 'carre',
    couches: ['vanille', 'fraise'],
    glacage: 'vanille',
    decors: ['cerise', 'vermicelles'],
  }),
  recette('marguerite', 'La Marguerite', 'Un seul étage vanille sous un glaçage fraise. Elle s’effeuille mal, elle se mange bien.', {
    forme: 'rond',
    couches: ['vanille'],
    glacage: 'fraise',
    decors: ['pepites'],
  }),
  recette('le-nature', 'Le Nature', 'Deux étages chocolat, rien dessus, rien dedans. Ceux qui savent le commandent nu.', {
    forme: 'carre',
    couches: ['chocolat', 'chocolat'],
    glacage: 'aucun',
    decors: [],
  }),
  recette('trois-couleurs', 'Le Tricolore', 'Vanille, fraise, pistache. Le seul gâteau du carnet qui se lise de bas en haut.', {
    forme: 'rond',
    couches: ['vanille', 'fraise', 'pistache'],
    glacage: 'aucun',
    decors: ['pepites', 'perles'],
  }),
  recette('quatre-heures', 'Le Quatre-heures', 'Pistache dessous, vanille dessus, et deux décors : celui qu’on sort à la sortie de l’école.', {
    forme: 'coeur',
    couches: ['pistache', 'vanille'],
    glacage: 'vanille',
    decors: ['vermicelles', 'perles'],
  }),
  recette('nuit-blanche', 'La Nuit blanche', 'Trois étages de vanille, glaçage vanille. Tout blanc, rien à cacher.', {
    forme: 'etoile',
    couches: ['vanille', 'vanille', 'vanille'],
    glacage: 'vanille',
    decors: ['perles'],
  }),
  recette('mont-pistache', 'Le Mont-Pistache', 'Chocolat, pistache, chocolat. Le gâteau des jours de pluie.', {
    forme: 'coeur',
    couches: ['chocolat', 'pistache', 'chocolat'],
    glacage: 'chocolat',
    decors: ['cerise', 'pepites'],
  }),
];
```

- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- "recettes|paliers"`
  Attendu : les deux fichiers verts, y compris « laissent chaque recette de la
  maison servable quelque part ».
- [ ] **Étape 5 : commit**
  `git commit -am "Réécrit les douze recettes dans le catalogue que le jeu sert vraiment"`

### Tâche 1.10 : la simulation, et le réglage des nombres

La conception le dit : « Les nombres exacts se règlent par simulation, avec une
cible : un service dure entre 1 min 30 et 3 min, et un automate à information
parfaite obtient trois étoiles partout. » Cette tâche écrit l'automate, mesure,
et **ajuste `traversee` et `EXIGENCES` jusqu'à ce que la cible soit tenue**.

**Fichiers :**
- Créer : `packages/engine/src/simulation.ts`
- Créer : `packages/engine/src/simulation.test.ts`
- Modifier (si la mesure le demande) : `packages/engine/src/paliers.ts`
  (`traversee`), `packages/engine/src/services.ts` (`EXIGENCES`)

- [ ] **Étape 1 : écrire le test qui échoue**
  Créer `packages/engine/src/simulation.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { DERNIER_SERVICE } from './services';
import { jouerParfaitement } from './simulation';

/** Vingt graines par service : une seule mesure ne dit rien d'une distribution. */
const GRAINES = Array.from({ length: 20 }, (_, i) => 1000 + i * 977);

describe('la cible de rythme', () => {
  for (let numero = 1; numero <= 10; numero += 1) {
    it(`service ${numero} : entre 1 min 30 et 3 min, trois étoiles à information parfaite`, () => {
      const parties = GRAINES.map((g) => jouerParfaitement(numero, g));
      const durees = parties.map((p) => p.secondes);
      const mediane = [...durees].sort((a, b) => a - b)[Math.floor(durees.length / 2)] as number;

      expect(mediane, `durée médiane du service ${numero}`).toBeGreaterThanOrEqual(90);
      expect(mediane, `durée médiane du service ${numero}`).toBeLessThanOrEqual(180);

      for (const p of parties) {
        expect(p.etoiles, `service ${numero}, graine ${p.graine}`).toBe(3);
      }
    });
  }

  it('ne fait jamais attendre le joueur plus de six secondes sans rien à faire', () => {
    // Le défaut de rythme de v1 : « 10 à 20 secondes où il n’y a strictement
    // rien à faire » aux six premiers services. C’est ce qui a fait fermer
    // l’onglet à l’enfant de huit ans.
    for (let numero = 1; numero <= DERNIER_SERVICE; numero += 1) {
      const p = jouerParfaitement(numero, 4242);
      expect(p.plusLongVide, `service ${numero}`).toBeLessThanOrEqual(6);
    }
  });

  it('demande au moins un geste toutes les trois secondes en moyenne', () => {
    for (let numero = 1; numero <= DERNIER_SERVICE; numero += 1) {
      const p = jouerParfaitement(numero, 4242);
      expect(p.secondes / p.gestes, `service ${numero}`).toBeLessThanOrEqual(3);
    }
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- simulation`
  Attendu : ÉCHEC — « Failed to resolve import './simulation' ».
- [ ] **Étape 3 : l'implémentation minimale**
  Créer `packages/engine/src/simulation.ts` :

```ts
/**
 * L'automate à information parfaite.
 *
 * Il ne remplace pas un joueur : il donne la **borne supérieure**. Si lui ne
 * finit pas un service en trois minutes avec trois étoiles, personne ne le
 * fera — et si lui passe dix secondes sans avoir rien à faire, le joueur les
 * passera aussi, à ceci près qu'il fermera l'onglet.
 *
 * Il vit dans le moteur, donc il est pur : son hasard vient d'une graine, son
 * temps d'un `dt` fixe. Cent secondes de chaîne coûtent une milliseconde.
 *
 * Trois mesures, et ce sont exactement les trois défauts que l'audit de v1 a
 * chiffrés : la durée du service, les étoiles atteignables, et le plus long
 * moment où il n'y a rien à faire.
 */

import type { Chaine, Piece } from './chaine';
import { avancer, defourner, jeterDuTapis, regler, verser } from './chaine';
import { basculerDecor } from './chaine';
import { ZONE_DOREE } from './chaine';
import { dansLaZone, repereDe, zoneDuPoste } from './postes';
import type { Partie } from './partie';
import { jouer, nouvellePartie, objectifsDe } from './partie';

export interface Mesure {
  graine: number;
  numero: number;
  secondes: number;
  etoiles: number;
  livrees: number;
  parfaits: number;
  faches: number;
  jetes: number;
  score: number;
  /** Nombre de gestes que l'automate a dû faire. */
  gestes: number;
  /** Le plus long intervalle, en secondes, sans un seul geste. */
  plusLongVide: number;
  /** Secondes par gâteau livré. */
  cadence: number;
}

const PAS = 1 / 60;
const LIMITE = 60 * 8; // huit minutes : au-delà, le service ne finit pas

/** La pièce que ce poste servirait, celle qui en sortira la première. */
function cible(chaine: Chaine, poste: 'pate' | 'four' | 'decor'): Piece | undefined {
  let trouvee: Piece | undefined;
  for (const p of chaine.pieces) {
    if (p.passes.includes(poste)) continue;
    if (!dansLaZone(poste, p.x)) continue;
    if (!trouvee || p.x > trouvee.x) trouvee = p;
  }
  return trouvee;
}

/**
 * Ce que l'automate fait à cet instant, au plus un geste par pas.
 *
 * L'ordre des priorités est celui d'un bon joueur : d'abord ce qui se ferme
 * (le four, qui a un instant juste), puis ce qui se pré-règle et va être
 * prélevé, puis ce qui reste.
 */
function unGeste(partie: Partie): { partie: Partie; agi: boolean } {
  const c = partie.chaine;

  // 1. Défourner dans la bande dorée. C'est la seule fenêtre qu'on ne rattrape
  //    pas : elle se ferme, et un gâteau brûlé coûte la cinquième étoile.
  const auFour = cible(c, 'four');
  if (auFour && auFour.defourneA === null) {
    const z = zoneDuPoste('four');
    const avancement = (auFour.x - z.debut) / (z.fin - z.debut);
    if (avancement >= (ZONE_DOREE.debut + ZONE_DOREE.fin) / 2 - 0.02) {
      return { partie: { ...partie, chaine: defourner(c) }, agi: true };
    }
  }

  // 2. Régler le moule si le prochain à verrouiller veut autre chose.
  const enFenetre = c.pieces
    .filter((p) => !p.passes.includes('moule'))
    .sort((a, b) => b.x - a.x)[0];
  const voulueMoule = enFenetre?.commande.gateau.forme ?? c.file[0]?.gateau.forme;
  if (voulueMoule && c.reglages.moule !== voulueMoule) {
    return { partie: { ...partie, chaine: regler(c, 'moule', voulueMoule) }, agi: true };
  }

  // 3. Régler le glaçage pour le moule qui va franchir le poste.
  if (c.palier.postes.includes('glacage')) {
    const prochain = c.pieces
      .filter((p) => !p.passes.includes('glacage'))
      .sort((a, b) => b.x - a.x)[0];
    const voulu = prochain?.commande.gateau.glacage;
    if (voulu && c.reglages.glacage !== voulu) {
      return { partie: { ...partie, chaine: regler(c, 'glacage', voulu) }, agi: true };
    }
  }

  // 4. Verser l'étage suivant.
  const aLaPate = cible(c, 'pate');
  if (aLaPate) {
    const fait = aLaPate.gateau.couches.length;
    const suivant = aLaPate.commande.gateau.couches[fait];
    if (suivant) return { partie: { ...partie, chaine: verser(c, suivant) }, agi: true };
  }

  // 5. Poser ou retirer un décor.
  const auDecor = cible(c, 'decor');
  if (auDecor) {
    const voulus = auDecor.commande.gateau.decors;
    const poses = auDecor.gateau.decors;
    const aPoser = voulus.find((d) => !poses.includes(d));
    const aRetirer = poses.find((d) => !voulus.includes(d));
    const decor = aPoser ?? aRetirer;
    if (decor) return { partie: { ...partie, chaine: basculerDecor(c, decor) }, agi: true };
  }

  return { partie, agi: false };
}

/** Joue un service entier à information parfaite, et rend ce qu'on en mesure. */
export function jouerParfaitement(numero: number, graine: number): Mesure {
  let partie = nouvellePartie('service', graine, { numeroService: numero });
  let secondes = 0;
  let gestes = 0;
  let depuisLeDernierGeste = 0;
  let plusLongVide = 0;

  while (!partie.finie && secondes < LIMITE) {
    // Au plus quatre gestes par pas : un joueur ne tape pas soixante fois par
    // seconde, et laisser l'automate le faire cacherait les moments de bourre.
    for (let i = 0; i < 4; i += 1) {
      const essai = unGeste(partie);
      if (!essai.agi) break;
      partie = essai.partie;
      gestes += 1;
      depuisLeDernierGeste = 0;
    }
    if (depuisLeDernierGeste > plusLongVide) plusLongVide = depuisLeDernierGeste;

    partie = jouer(partie, PAS).partie;
    secondes += PAS;
    depuisLeDernierGeste += PAS;
  }

  const { etoiles } = objectifsDe(partie);
  return {
    graine,
    numero,
    secondes: Math.round(secondes * 10) / 10,
    etoiles,
    livrees: partie.livrees,
    parfaits: partie.parfaits,
    faches: partie.faches,
    jetes: partie.jetes,
    score: partie.score,
    gestes,
    plusLongVide: Math.round(plusLongVide * 10) / 10,
    cadence: partie.livrees === 0 ? 0 : Math.round((secondes / partie.livrees) * 10) / 10,
  };
}

/** Le tableau que la tâche de réglage lit. Sert aussi de rapport à l'écran. */
export function tableauDesServices(graines: readonly number[]): Mesure[][] {
  return Array.from({ length: 10 }, (_, i) =>
    graines.map((g) => jouerParfaitement(i + 1, g)),
  );
}
```

  Ajouter `export * from './simulation';` à `packages/engine/src/index.ts`.
  Vérifier que `jeterDuTapis` importé mais non utilisé est retiré (TypeScript
  strict le refuse).
- [ ] **Étape 4 : mesurer, puis régler**
  Commande :

```
cd Tartopom && npx tsx -e "
import { tableauDesServices } from './packages/engine/src/simulation.ts';
const g = Array.from({length:20},(_,i)=>1000+i*977);
for (const ligne of tableauDesServices(g)) {
  const d = ligne.map(m=>m.secondes).sort((a,b)=>a-b);
  const med = d[10];
  const e = ligne.map(m=>m.etoiles);
  console.log(
    'S'+String(ligne[0].numero).padStart(2),
    'médiane', String(med).padStart(6), 's',
    '[', d[0], '…', d[19], ']',
    '★', Math.min(...e)+'-'+Math.max(...e),
    'cadence', ligne[0].cadence,
    'vide max', Math.max(...ligne.map(m=>m.plusLongVide)),
  );
}
"
```

  (si `tsx` n'est pas disponible : `npm run build -w @tartopom/engine` puis le
  même script sur `packages/engine/dist/simulation.js`.)

  Attendu, avec les valeurs de la tâche 1.5 : dix lignes dont les médianes
  tombent entre 90 et 180 s. **Si une ligne sort de la cible**, régler dans cet
  ordre, et un seul levier à la fois :
  1. `traversee` du palier (±2 s) — c'est le levier le plus direct ;
  2. `EXIGENCES[i].commandes` dans `services.ts` (±1) si la durée reste hors
     cible avec une traversée déjà aux bornes (18 s au plancher, 32 s au
     plafond) ;
  3. `EXIGENCES[i].parfaits` si l'automate n'obtient pas trois étoiles — mais
     **d'abord vérifier que ce n'est pas une faute de l'automate** : un automate
     à information parfaite qui rate un parfait signale un vrai défaut de
     jouabilité, pas un barème trop dur.

  Recopier ici le tableau final obtenu :

  | S | médiane | min | max | étoiles | cadence | vide max |
  |---|---|---|---|---|---|---|
  | 1 |  |  |  |  |  |  |
  | … |  |  |  |  |  |  |

- [ ] **Étape 5 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/engine -- simulation`
  Attendu : `Tests  13 passed`.
- [ ] **Étape 6 : commit**
  `git commit -am "Mesure le rythme au lieu de l'espérer : dix services entre 1 min 30 et 3 min"`

### Tâche 1.11 : le carnet passe en v2

Les codes de v1 ne sont plus valables (tâche 1.6), et un carnet de v1 relu par
v2 rendrait des gâteaux faux sans le dire.

**Fichiers :**
- Modifier : `packages/client/src/stockage.ts:14` (une ligne)
- Modifier : `packages/engine/src/carnet.ts` — **uniquement** les recettes dont
  la clé a changé dans `signatures`, si `relireCarnet` les valide
- Test : `packages/client/src/stockage.test.ts` (créer)

- [ ] **Étape 1 : écrire le test qui échoue**
  Créer `packages/client/src/stockage.test.ts` :

```ts
import { describe, expect, it, beforeEach } from 'vitest';
import { chargerCarnet, sauverCarnet } from './stockage';
import { carnetVide } from '@tartopom/engine';

describe('le stockage du carnet', () => {
  beforeEach(() => window.localStorage.clear());

  it('ignore un carnet de v1 au lieu d’en relire des codes devenus faux', () => {
    window.localStorage.setItem(
      'tartopom.carnet.v1',
      JSON.stringify({ codes: ['ABCD-EFGH'], signatures: ['tartopom'], appris: [] }),
    );
    expect(chargerCarnet().codes).toEqual([]);
  });

  it('relit ce qu’il a écrit', () => {
    const c = carnetVide();
    sauverCarnet(c);
    expect(chargerCarnet()).toEqual(c);
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- stockage`
  Attendu : ÉCHEC — `expected [ 'ABCD-EFGH' ] to deeply equal []`.
  (Ce test suppose l'environnement jsdom, installé à la tâche 2.1 ; s'il échoue
  d'abord sur `window is not defined`, exécuter la tâche 2.1 avant celle-ci.)
- [ ] **Étape 3 : l'implémentation minimale**
  `const CLE_CARNET = 'tartopom.carnet.v2';` dans `stockage.ts`, avec un
  commentaire qui dit pourquoi : « Les codes ont changé de format avec la
  suppression de deux champs. Un carnet de v1 relu ici rendrait des gâteaux
  faux ; on repart d'un carnet vide plutôt que de mentir sur ce qu'on a servi. »
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- stockage`
  Attendu : `Tests  2 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Repart d'un carnet vide : les codes de v1 ne décrivent plus rien"`

### Tâche 1.12 : démonter le client v1 pour que le dépôt recompile

Cette tâche ne construit rien : elle retire ce que la partie 3 rebâtit, et
ampute ce qui reste, pour que `npm run typecheck` et `npm run test` redeviennent
verts avant d'avancer. Sans elle, tout le reste du plan travaille sur un dépôt
rouge, et l'on ne sait plus quelle erreur vient de quoi.

**Fichiers :**
- Supprimer : `packages/client/src/composants/Jeu.tsx`,
  `composants/Pupitres.tsx`, `composants/Hud.tsx`, `composants/Services.tsx`,
  `composants/Regles.tsx`, `src/lecons.ts`, `src/rendu/scene.ts`,
  `src/conseil.ts`, `src/conseil.test.ts`
- Modifier : `packages/client/src/App.tsx` (les écrans de jeu deviennent un
  écran « en travaux » provisoire), `composants/Atelier.tsx` (retirer les
  pupitres garniture et finition), `composants/CarnetEcran.tsx`,
  `composants/Accueil.tsx` (retirer le lien vers `regles`),
  `src/ecrans.ts` (retirer `regles`, ajouter `repetition`)

- [ ] **Étape 1 : supprimer**
  Commande :

```
cd Tartopom && git rm packages/client/src/composants/Jeu.tsx \
  packages/client/src/composants/Pupitres.tsx \
  packages/client/src/composants/Hud.tsx \
  packages/client/src/composants/Services.tsx \
  packages/client/src/composants/Regles.tsx \
  packages/client/src/lecons.ts \
  packages/client/src/rendu/scene.ts \
  packages/client/src/conseil.ts \
  packages/client/src/conseil.test.ts
```

- [ ] **Étape 2 : ajouter l'écran provisoire**
  Dans `App.tsx`, remplacer les trois branches `<Jeu …/>` par :

```tsx
      {estUnJeu(ecranPermis) && (
        <div className="page">
          <h2>En travaux</h2>
          <p>L’écran de service est reconstruit par la partie 3 du plan.</p>
          <button type="button" className="bouton" onClick={() => aller({ nom: 'accueil' })}>
            L’accueil
          </button>
        </div>
      )}
```

  et supprimer les imports devenus inutiles.
- [ ] **Étape 3 : amputer l'atelier et le carnet**
  Dans `Atelier.tsx` : supprimer les deux pupitres `garniture` et `finition` et
  tout ce qui les alimente (`GARNITURES`, `FINITIONS`, `IconeFinition`,
  `nomGarniture`, `nomFinition`, `GARNITURE_TEINTES`). Dans `CarnetEcran.tsx` :
  supprimer les mêmes références s'il y en a.
  Dans `ecrans.ts` : retirer `{ nom: 'regles' }` des trois endroits (le type,
  `versAdresse`, `depuisAdresse`) et ajouter `{ nom: 'repetition' }` avec
  l'adresse `#/repetition`. Mettre à jour `ecrans.test.ts` en conséquence.
- [ ] **Étape 4 : vérifier**
  Commande : `cd Tartopom && npm run typecheck && npm run test`
  Attendu : zéro erreur TypeScript ; le moteur vert, le client vert.
- [ ] **Étape 5 : commit**
  `git commit -am "Démonte les écrans de v1 que la refonte remplace"`

---

## Partie 2 — la vue pure

Quatre tâches. C'est la partie qui traite à la racine le défaut le plus cher de
v1 (`signature-de-rerendu`, repris par la synthèse pour toute la collection) :
**la traduction état → affichage n'était testée par rien**. Elle le devient ici,
avec les mêmes armes que le moteur — un module pur, sans navigateur, où
« au tick 312, le bouton chocolat est vivant et porte l'échéance 1,4 s » est une
assertion.

### Tâche 2.1 : le socle de test de rendu

**Fichiers :**
- Créer : `packages/client/vitest.config.ts`
- Créer : `packages/client/src/test/preparer.ts`
- Modifier : `packages/client/package.json`
- Modifier : `Tartopom/package.json` (le script `test`)

- [ ] **Étape 1 : installer**
  Commande :

```
cd Tartopom && npm i -D -w @tartopom/client \
  jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event
```

  Attendu : `added N packages`. Vérifier ensuite que `npm run check:catalogue`
  reste vert après un build (ces paquets sont de développement ; aucun n'entre
  dans `dist`).
- [ ] **Étape 2 : écrire le socle**
  Créer `packages/client/vitest.config.ts` :

```ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/**
 * Deux environnements, et c'est délibéré.
 *
 * `vue.ts` n'a pas le droit de connaître le navigateur : il tourne donc en
 * `node`, comme le moteur, et un `document` qui s'y glisserait ferait échouer
 * son test. Les écrans, eux, se montent en `jsdom`.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environmentMatchGlobs: [
      ['src/**/*.test.tsx', 'jsdom'],
      ['src/**/*.test.ts', 'node'],
    ],
    setupFiles: ['./src/test/preparer.ts'],
    globals: false,
    restoreMocks: true,
  },
});
```

  Deux exceptions à la règle « `.test.ts` en node » : `stockage.test.ts` et tout
  test qui touche `localStorage`. Les renommer en `.test.tsx` serait un mensonge ;
  on ajoute plutôt une ligne dans `environmentMatchGlobs` :
  `['src/stockage.test.ts', 'jsdom']`, placée **avant** la règle générale.

  Créer `packages/client/src/test/preparer.ts` :

```ts
/**
 * Ce que jsdom ne fournit pas, et dont les écrans ont besoin.
 *
 * Trois manques, tous rencontrés : `matchMedia` (le réglage « mouvement
 * réduit » l'interroge au premier rendu), `ResizeObserver` (les vignettes de
 * gâteau s'y abonnent), et `canvas.getContext` (jsdom rend `null`, ce qui est
 * juste — on rend donc un contexte muet plutôt que d'installer un vrai canvas
 * de 40 Mo : aucun test d'écran n'affirme quoi que ce soit sur des pixels,
 * c'est le rôle des captures Playwright de la partie 8).
 */
import { afterEach, beforeAll, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

beforeAll(() => {
  if (!window.matchMedia) {
    window.matchMedia = ((requete: string) => ({
      matches: false,
      media: requete,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }

  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }

  const muet = new Proxy(
    {},
    {
      get: (_, nom) => {
        if (nom === 'canvas') return { width: 0, height: 0 };
        if (nom === 'measureText') return () => ({ width: 0 });
        if (nom === 'createLinearGradient' || nom === 'createRadialGradient') {
          return () => ({ addColorStop: () => {} });
        }
        return () => undefined;
      },
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => muet) as never;

  if (!globalThis.requestAnimationFrame) {
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) =>
      setTimeout(() => f(0), 16) as unknown as number) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = ((h: number) =>
      clearTimeout(h)) as typeof cancelAnimationFrame;
  }

  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
```

- [ ] **Étape 3 : inscrire dans `npm test` racine**
  Vérifier que `Tartopom/package.json` lance bien les **deux** paquets :
  `"test": "npm run test -w @tartopom/engine && npm run test -w @tartopom/client"`.
  C'est déjà le cas ; le confirmer explicitement, plusieurs audits de la
  collection ont trouvé des paquets oubliés.
  Commande : `cd Tartopom && npm run test 2>&1 | grep -c "Test Files"`
  Attendu : `2`.
- [ ] **Étape 4 : le test qui prouve que le socle marche**
  Créer `packages/client/src/test/preparer.test.tsx` :

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('le socle de test de rendu', () => {
  it('monte un composant et le retrouve par son texte', () => {
    render(<p>La vitrine est allumée</p>);
    expect(screen.getByText('La vitrine est allumée')).toBeInTheDocument();
  });

  it('fournit matchMedia, ResizeObserver et un contexte de canvas muet', () => {
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
    expect(new ResizeObserver(() => {})).toBeDefined();
    expect(document.createElement('canvas').getContext('2d')).not.toBeNull();
  });
});
```

  Commande : `cd Tartopom && npm run test -w @tartopom/client -- preparer`
  Attendu : `Tests  2 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Installe le socle de test de rendu : ce que l'écran affiche devient une assertion"`

### Tâche 2.2 : `vue.ts` — la file

**Fichiers :**
- Créer : `packages/client/src/vue.ts`
- Créer : `packages/client/src/vue.test.ts`

- [ ] **Étape 1 : écrire le test qui échoue**
  Créer `packages/client/src/vue.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { avancer, nouvellePartie, jouer, regler } from '@tartopom/engine';
import type { Partie } from '@tartopom/engine';
import { vue } from './vue';

/** Avance la partie de `secondes` par pas de 1/60, comme la vraie boucle. */
function tics(depart: Partie, ticks: number): Partie {
  let p = depart;
  for (let i = 0; i < ticks; i += 1) p = jouer(p, 1 / 60).partie;
  return p;
}

describe('vue — la file', () => {
  it('rend une carte par moule sur le tapis, dans l’ordre du tapis', () => {
    const p = tics(nouvellePartie('service', 21, { numeroService: 1 }), 60 * 20);
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(v.file.length).toBe(p.chaine.pieces.length);
    const xs = v.file.map((c) => c.avancement);
    expect([...xs].sort((a, b) => b - a)).toEqual(xs);
  });

  it('donne à chaque carte le nom du client, sa couleur, et son gâteau commandé', () => {
    const p = tics(nouvellePartie('service', 21, { numeroService: 1 }), 60 * 5);
    const carte = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file[0];
    const piece = p.chaine.pieces[0];
    expect(carte?.nom).toBe(piece?.commande.client.nom);
    expect(carte?.commande).toEqual(piece?.commande.gateau);
    expect(carte?.couleur).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('donne une couleur différente à chaque carte présente en même temps', () => {
    const p = tics(nouvellePartie('service', 9, { numeroService: 6 }), 60 * 40);
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(new Set(v.file.map((c) => c.couleur)).size).toBe(v.file.length);
  });

  it('écrit une ligne par critère, en toutes lettres, dans l’ordre du tapis', () => {
    const p = tics(nouvellePartie('service', 33, { numeroService: 10 }), 60 * 12);
    const carte = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file[0];
    expect(carte?.lignes.map((l) => l.critere)).toEqual([
      'forme',
      'etages',
      'glacage',
      'decor',
    ]);
    for (const ligne of carte?.lignes ?? []) {
      expect(ligne.texte.length, ligne.critere).toBeGreaterThan(2);
      expect(ligne.texte).not.toMatch(/aucune|undefined|\[object/);
    }
  });

  it('laisse une ligne grise tant que son poste n’est pas franchi', () => {
    const p = tics(nouvellePartie('service', 33, { numeroService: 3 }), 60 * 2);
    const carte = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file[0];
    for (const ligne of carte?.lignes ?? []) expect(ligne.etat).toBe('attente');
  });

  it('coche en vert la ligne du poste franchi juste, et barre en rouge la fausse', () => {
    let p = nouvellePartie('service', 33, { numeroService: 1 });
    p = tics(p, 30);
    const voulue = p.chaine.pieces[0]?.commande.gateau.forme;
    const autre = p.chaine.palier.formes.find((f) => f !== voulue);
    // Juste : on met la molette sur ce qu’il veut.
    let juste = { ...p, chaine: regler(p.chaine, 'moule', voulue as never) };
    juste = tics(juste, 60 * 5);
    const ligneJuste = vue({ partie: juste, vitrine: [], verdict: null, etroit: false }).file.at(
      -1,
    )?.lignes[0];
    expect(ligneJuste?.etat).toBe('juste');

    // Faux : on met la molette sur autre chose.
    let faux = { ...p, chaine: regler(p.chaine, 'moule', autre as never) };
    faux = tics(faux, 60 * 5);
    const ligneFausse = vue({ partie: faux, vitrine: [], verdict: null, etroit: false }).file.at(
      -1,
    )?.lignes[0];
    expect(ligneFausse?.etat).toBe('faux');
  });

  it('vide la patience à mesure que le moule avance', () => {
    const tot = tics(nouvellePartie('service', 5, { numeroService: 1 }), 60 * 3);
    const tard = tics(tot, 60 * 15);
    const a = vue({ partie: tot, vitrine: [], verdict: null, etroit: false }).file[0];
    const b = vue({ partie: tard, vitrine: [], verdict: null, etroit: false }).file.find(
      (c) => c.pieceId === a?.pieceId,
    );
    expect(a?.patience).toBeGreaterThan(b?.patience ?? 1);
    expect(b?.patience).toBeGreaterThanOrEqual(0);
  });

  it('ne montre jamais plus de trois cartes : au-delà on ne les lit plus', () => {
    const p = tics(nouvellePartie('service', 77, { numeroService: 10 }), 60 * 60);
    expect(vue({ partie: p, vitrine: [], verdict: null, etroit: false }).file.length).toBeLessThanOrEqual(3);
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- vue`
  Attendu : ÉCHEC — « Failed to resolve import './vue' ».
- [ ] **Étape 3 : l'implémentation minimale**
  Créer `packages/client/src/vue.ts` — la première moitié, la file :

```ts
/**
 * De l'état à ce que le joueur voit.
 *
 * Ce module est la réponse au défaut qui a coûté le plus cher à v1 : le moteur
 * était juste, ses deux cent vingt tests étaient verts, et le jeu était
 * strictement injouable parce que la **traduction** état → affichage était
 * fausse et que rien ne la regardait. La leçon (`signature-de-rerendu`) a été
 * apprise une fois et n'avait pas été généralisée.
 *
 * Elle l'est ici, dans la structure : la file et le pupitre ne sont pas
 * calculés dans un composant React, ils sont calculés par cette fonction pure,
 * sans navigateur, et testés comme le moteur. « Au tick 312, le bouton chocolat
 * est vivant et porte l'échéance 1,4 s » est une assertion, pas une impression.
 *
 * Rien ici ne connaît le DOM, le canvas, `window` ni React. Ce qui bouge à
 * soixante images par seconde — le tapis, les moules, les particules — n'y
 * passe pas : c'est l'affaire du canvas, qui lit la chaîne directement.
 */

import type {
  Critere,
  Decor,
  Forme,
  Gateau,
  Glacage,
  Parfum,
  Partie,
  Piece,
  Poste,
} from '@tartopom/engine';
import {
  DECOR_COURT,
  LIBELLE_CRITERE,
  MOTIF_PARFUM,
  bilanDeLaPiece,
  critereJuste,
  dansLaZone,
  desaccords,
  nomForme,
  nomParfum,
  repereDe,
  teintesDe,
  zoneDuPoste,
} from '@tartopom/engine';

/**
 * Le fil de couleur qui relie une carte à son moule.
 *
 * Quatre teintes prises **hors des bandes de parfum** : le jeu demande déjà de
 * distinguer huit parfums à la teinte, et une cinquième famille de couleur qui
 * les recouperait ferait exactement le contraire de ce qu'on cherche. Ce sont
 * les quatre couleurs de la faïence, du tablier et du carrelage.
 */
export const FILS = ['#3c6e8f', '#b0563a', '#5d7f4e', '#7a5a8c'] as const;

export interface LigneCritere {
  critere: Critere;
  /** Le libellé du poste : « Forme », « Étages », « Glaçage », « Décor ». */
  poste: string;
  /** Ce que le client veut, en toutes lettres : « cœur », « 2 étages chocolat ». */
  texte: string;
  etat: 'attente' | 'juste' | 'faux';
}

export interface CarteVue {
  pieceId: number;
  nom: string;
  /** La graine du visage. Le canvas s'en sert, la carte aussi. */
  visage: number;
  couleur: string;
  commande: Gateau;
  /** Ce que le moule porte en ce moment, pour le verdict de livraison. */
  enCours: Gateau;
  lignes: LigneCritere[];
  /** De 1 (il vient d'entrer) à 0 (il arrive au comptoir). */
  patience: number;
  /** La position du moule sur le tapis : sert à tracer le fil. */
  avancement: number;
  /** Vrai quand ce gâteau est déjà perdu et que la poubelle est une bonne idée. */
  compromis: boolean;
}

/** Ce que la carte écrit pour un critère. Jamais un identifiant d'énumération. */
export function phraseDuCritere(critere: Critere, voulu: Gateau): string {
  switch (critere) {
    case 'forme':
      return nomForme(voulu.forme);
    case 'etages': {
      const n = voulu.couches.length;
      const parfums = [...new Set(voulu.couches)].map(nomParfum);
      if (n === 0) return 'moule vide';
      if (parfums.length === 1) return `${n} étage${n > 1 ? 's' : ''} ${parfums[0]}`;
      return `${n} étages ${voulu.couches.map(nomParfum).join(', ')}`;
    }
    case 'glacage':
      return voulu.glacage === 'aucun' ? 'sans glaçage' : `glaçage ${nomParfum(voulu.glacage)}`;
    case 'decor':
      return voulu.decors.length === 0
        ? 'sans décor'
        : voulu.decors.map((d) => DECOR_COURT[d]).join(' + ');
  }
}

function carteDe(piece: Piece, rang: number, compromis: boolean): CarteVue {
  const cases = bilanDeLaPiece(piece);
  return {
    pieceId: piece.id,
    nom: piece.commande.client.nom,
    visage: piece.commande.client.graine,
    couleur: FILS[rang % FILS.length] as string,
    commande: piece.commande.gateau,
    enCours: piece.gateau,
    lignes: cases.map((c) => ({
      critere: c.critere,
      poste: LIBELLE_CRITERE[c.critere],
      texte: phraseDuCritere(c.critere, piece.commande.gateau),
      etat: c.etat,
    })),
    patience: Math.max(0, Math.min(1, 1 - piece.x)),
    avancement: piece.x,
    compromis,
  };
}
```

  La couleur du fil doit être **stable pour une pièce donnée** tant qu'elle est
  sur le tapis, sinon les fils changent de couleur sous l'œil. On l'attribue
  donc par `piece.id % FILS.length` et non par le rang : corriger `carteDe` en
  conséquence (`FILS[piece.id % FILS.length]`), et garder le test « une couleur
  différente par carte » vrai en vérifiant qu'aucun palier ne met plus de
  `FILS.length` moules sur le tapis (3 au maximum, 4 fils).
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- vue`
  Attendu : les huit tests de « vue — la file » passent.
- [ ] **Étape 5 : commit**
  `git commit -am "Sort la file du canvas : une carte, une ligne par critère, testable"`

### Tâche 2.3 : `vue.ts` — le pupitre et les échéances

**Fichiers :**
- Modifier : `packages/client/src/vue.ts`
- Modifier : `packages/client/src/vue.test.ts`

- [ ] **Étape 1 : écrire le test qui échoue**
  Ajouter à `packages/client/src/vue.test.ts` :

```ts
describe('vue — le pupitre', () => {
  it('rend un groupe par poste ouvert, dans l’ordre du tapis', () => {
    const p = nouvellePartie('service', 4, { numeroService: 1 });
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(v.pupitre.map((g) => g.poste)).toEqual(['moule', 'pate', 'four']);

    const dix = nouvellePartie('service', 4, { numeroService: 10 });
    expect(
      vue({ partie: dix, vitrine: [], verdict: null, etroit: false }).pupitre.map((g) => g.poste),
    ).toEqual(['moule', 'pate', 'four', 'glacage', 'decor']);
  });

  it('donne à la molette du moule un bouton par forme, celui qui est affiché étant actif', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    p = { ...p, chaine: regler(p.chaine, 'moule', 'coeur') };
    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre[0];
    expect(groupe?.genre).toBe('reglage');
    expect(groupe?.boutons.map((b) => b.cle)).toEqual(['rond', 'coeur']);
    expect(groupe?.boutons.find((b) => b.cle === 'coeur')?.actif).toBe(true);
    expect(groupe?.boutons.find((b) => b.cle === 'rond')?.actif).toBe(false);
    // Une molette est toujours vivante : elle garde sa position, on la règle
    // quand on veut. C’est toute la différence avec un poste d’action.
    for (const b of groupe?.boutons ?? []) expect(b.vivant).toBe(true);
  });

  it('éteint les boutons d’action quand aucun moule n’est sous la main', () => {
    const p = nouvellePartie('service', 4, { numeroService: 1 });
    const pate = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre.find(
      (g) => g.poste === 'pate',
    );
    expect(pate?.echeance).toBeNull();
    for (const b of pate?.boutons ?? []) expect(b.vivant).toBe(false);
  });

  it('allume le bouton du parfum demandé et porte son échéance en secondes', () => {
    // « Au tick 312, le bouton chocolat est vivant et porte l’échéance 1,4 s. »
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    // On amène le premier moule au cœur de la zone de la pâte.
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.3) p = jouer(p, 1 / 60).partie;

    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre.find(
      (g) => g.poste === 'pate',
    );
    expect(groupe?.echeance).not.toBeNull();

    // La zone de la pâte va de 0,21 à 0,39 ; à x = 0,30 il reste 0,09 de tapis,
    // soit 0,09 × 30 s = 2,7 s au premier service.
    expect(groupe?.echeance).toBeGreaterThan(2.5);
    expect(groupe?.echeance).toBeLessThan(3.0);
    for (const b of groupe?.boutons ?? []) expect(b.vivant).toBe(true);
  });

  it('marque urgent un groupe dont l’échéance tombe sous une seconde et demie', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.375) p = jouer(p, 1 / 60).partie;
    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre.find(
      (g) => g.poste === 'pate',
    );
    expect(groupe?.urgent).toBe(true);
  });

  it('porte sur une molette fautive le remède, jamais le reproche', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    p = jouer(p, 0.4).partie;
    const voulue = p.chaine.pieces[0]?.commande.gateau.forme as Forme;
    const autre = p.chaine.palier.formes.find((f) => f !== voulue) as Forme;
    p = { ...p, chaine: regler(p.chaine, 'moule', autre) };
    const groupe = vue({ partie: p, vitrine: [], verdict: null, etroit: false }).pupitre[0];
    expect(groupe?.remede).toEqual({ affiche: nomForme(autre), voulu: nomForme(voulue) });
  });

  it('conseille le groupe le plus urgent, et un seul', () => {
    let p = nouvellePartie('service', 4, { numeroService: 1 });
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.36) p = jouer(p, 1 / 60).partie;
    const v = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    expect(v.conseille).toBe('pate');
    expect(v.pupitre.filter((g) => g.poste === v.conseille)).toHaveLength(1);
  });

  it('ne rend qu’un groupe en mode étroit, celui que la machine conseille', () => {
    let p = nouvellePartie('service', 4, { numeroService: 10 });
    while ((p.chaine.pieces[0]?.x ?? 0) < 0.3) p = jouer(p, 1 / 60).partie;
    const large = vue({ partie: p, vitrine: [], verdict: null, etroit: false });
    const etroit = vue({ partie: p, vitrine: [], verdict: null, etroit: true });
    expect(large.pupitre).toHaveLength(5);
    expect(etroit.pupitre).toHaveLength(1);
    expect(etroit.pupitre[0]?.poste).toBe(etroit.conseille);
    // Les onglets restent : la machine conseille, elle n’impose pas.
    expect(etroit.onglets.map((o) => o.poste)).toEqual(large.pupitre.map((g) => g.poste));
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- vue`
  Attendu : ÉCHEC — « Cannot read properties of undefined (reading 'map') » sur
  `v.pupitre`.
- [ ] **Étape 3 : l'implémentation minimale**
  Compléter `packages/client/src/vue.ts` :

```ts
export interface BoutonVue {
  /** L'identifiant de la valeur : un parfum, une forme, un décor, ou 'defourner'. */
  cle: string;
  libelle: string;
  /** Une molette est toujours vivante ; une action ne l'est qu'avec un moule sous la main. */
  vivant: boolean;
  /** Vrai pour la valeur que la molette porte, ou le décor déjà posé. */
  actif: boolean;
  couleur: string;
  /** Le signe du parfum, pour qui ne distingue pas les couleurs. */
  motif: string | null;
}

export interface GroupeVue {
  poste: Poste;
  titre: string;
  genre: 'reglage' | 'action';
  /** Ce que la molette porte, en toutes lettres. `null` pour une action. */
  valeur: string | null;
  /** Secondes avant que le poste ne se ferme pour son moule. `null` si rien à faire. */
  echeance: number | null;
  urgent: boolean;
  /** Ce que ce poste dit encore de son moule : « 1/2 · chocolat », « à défourner ». */
  etat: string;
  /** La valeur affichée et celle que le moule qui approche demande. */
  remede: { affiche: string; voulu: string } | null;
  boutons: BoutonVue[];
}

export interface OngletVue {
  poste: Poste;
  court: string;
  urgent: boolean;
}

/** En dessous, la barre du groupe passe au rouge et le son d'alerte part. */
export const URGENT = 1.5;

/** Ce que le groupe dit de son moule, à droite de son nom. */
function etatDuGroupe(poste: Poste, cible: Piece | undefined): string {
  if (!cible) return '—';
  switch (poste) {
    case 'pate': {
      const voulu = cible.commande.gateau.couches.length;
      const fait = cible.gateau.couches.length;
      const suivant = cible.commande.gateau.couches[fait];
      return suivant ? `${fait}/${voulu} · ${nomParfum(suivant)}` : `${fait}/${voulu}`;
    }
    case 'four':
      return cible.defourneA === null ? 'à défourner' : 'sorti';
    case 'decor': {
      const voulus = cible.commande.gateau.decors;
      const enTrop = cible.gateau.decors.filter((d) => !voulus.includes(d));
      if (enTrop.length > 0) return `${enTrop.length} en trop`;
      const manquent = voulus.filter((d) => !cible.gateau.decors.includes(d));
      return manquent.length === 0 ? 'complet' : `${manquent.length} à poser`;
    }
    default:
      return '—';
  }
}

/** Ce poste a-t-il encore quelque chose à donner à ce moule ? */
function reclamePour(piece: Piece, poste: Poste): boolean {
  switch (poste) {
    case 'pate':
      return piece.gateau.couches.length < piece.commande.gateau.couches.length;
    case 'four':
      return piece.defourneA === null;
    case 'decor': {
      const voulus = piece.commande.gateau.decors;
      const poses = piece.gateau.decors;
      return voulus.some((d) => !poses.includes(d)) || poses.some((d) => !voulus.includes(d));
    }
    default:
      return false;
  }
}

/** Le moule qu'un appui sur ce poste servirait : le plus avancé qui réclame encore. */
function cibleDuPoste(partie: Partie, poste: Poste): Piece | undefined {
  let trouvee: Piece | undefined;
  for (const piece of partie.chaine.pieces) {
    if (piece.passes.includes(poste)) continue;
    if (!dansLaZone(poste, piece.x)) continue;
    if (!reclamePour(piece, poste)) continue;
    if (!trouvee || piece.x > trouvee.x) trouvee = piece;
  }
  return trouvee;
}

/**
 * Combien de secondes il reste avant que ce poste ne se ferme.
 *
 * En **secondes**, et non en fraction de tapis. C'est la seule unité que le
 * joueur comprenne sans conversion, et c'est celle qu'un test peut affirmer :
 * « le bouton chocolat porte l'échéance 1,4 s » se lit ; « la marge vaut
 * 0,38 » ne se lit pas.
 */
export function echeanceDuPoste(partie: Partie, poste: Poste): number | null {
  const cible = cibleDuPoste(partie, poste);
  if (!cible) return null;
  const z = zoneDuPoste(poste);
  const reste = z.fin - cible.x;
  return Math.max(0, reste * partie.chaine.palier.traversee);
}
```

  Puis la construction des groupes — un `switch` par poste qui produit les
  boutons (formes pour `moule`, parfums pour `pate`, un bouton unique
  `defourner` pour `four`, glaçages pour `glacage`, décors pour `decor`), en
  prenant les couleurs dans `teintesDe(...)` et les motifs dans `MOTIF_PARFUM`
  quand le réglage `motifs` est vrai. Le groupe conseillé est celui dont
  l'`echeance` est la plus courte parmi ceux qui en ont une ; à égalité, l'ordre
  du tapis tranche ; si aucun n'en a, c'est la molette en désaccord ; si aucune
  ne l'est, `moule`.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- vue`
  Attendu : tous les tests du pupitre passent, dont celui de l'échéance à
  2,7 s ± 0,2.
- [ ] **Étape 5 : commit**
  `git commit -am "Met les échéances en secondes : ce que le joueur lit devient ce que le test affirme"`

### Tâche 2.4 : `vue.ts` — le verdict et la vitrine

**Fichiers :**
- Modifier : `packages/client/src/vue.ts`
- Modifier : `packages/client/src/vue.test.ts`

Correction du P1 « le verdict ne dit jamais ce qui a raté ». `noter()` a le
détail depuis toujours ; il n'était jamais montré.

- [ ] **Étape 1 : écrire le test qui échoue**
  Ajouter à `vue.test.ts` :

```ts
describe('vue — le verdict de livraison', () => {
  it('montre le commandé et le livré côte à côte', () => {
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    // Une livraison fabriquée à la main : on ne dépend pas d’une partie jouée.
    const livraison = {
      piece: {
        id: 1,
        x: 1,
        passes: ['moule', 'pate', 'four', 'glacage'],
        defourneA: 0.6,
        gateau: {
          forme: 'rond' as const,
          couches: ['vanille' as const],
          cuisson: 'dore' as const,
          glacage: 'aucun' as const,
          decors: [],
        },
        commande: {
          id: 1,
          criteres: ['forme', 'etages', 'glacage'] as const,
          client: { nom: 'Alix', graine: 7, humeur: 1 },
          gateau: {
            forme: 'rond' as const,
            couches: ['vanille' as const],
            cuisson: 'dore' as const,
            glacage: 'fraise' as const,
            decors: [],
          },
        },
      },
      bulletin: undefined as never,
    };
    const v = vue({
      partie: p,
      vitrine: [],
      verdict: { livraison: livraison as never, age: 0.4 },
      etroit: false,
    });
    expect(v.verdict?.commande.glacage).toBe('fraise');
    expect(v.verdict?.livre.glacage).toBe('aucun');
  });

  it('nomme la ligne ratée en toutes lettres, pas « ce n’est pas ce que j’avais commandé »', () => {
    // La seule phrase que v1 savait dire. Elle a coûté le score de l’enfant de
    // huit ans, qui n’a jamais su ce qu’il avait raté.
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    const v = vue({ partie: p, vitrine: [], verdict: leVerdictDeFraise(), etroit: false });
    const ratee = v.verdict?.lignes.find((l) => !l.juste);
    expect(ratee?.texte).toBe('glaçage : sans glaçage, il voulait fraise');
  });

  it('dit « parfait » et rien d’autre quand tout y est', () => {
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    const v = vue({ partie: p, vitrine: [], verdict: leVerdictParfait(), etroit: false });
    expect(v.verdict?.parfait).toBe(true);
    expect(v.verdict?.lignes.every((l) => l.juste)).toBe(true);
  });

  it('nomme la cuisson quand c’est elle qui rate, même si tout le reste est juste', () => {
    const p = nouvellePartie('service', 4, { numeroService: 3 });
    const v = vue({ partie: p, vitrine: [], verdict: leVerdictBrule(), etroit: false });
    expect(v.verdict?.lignes.map((l) => l.texte).join(' ')).toMatch(/brûlé/);
    expect(v.verdict?.parfait).toBe(false);
  });
});

describe('vue — la vitrine', () => {
  it('rend les gâteaux parfaits du service, dans l’ordre où ils sont sortis', () => {
    const p = nouvellePartie('service', 4, { numeroService: 1 });
    const trois = [gateauA(), gateauB(), gateauC()];
    const v = vue({ partie: p, vitrine: trois, verdict: null, etroit: false });
    expect(v.vitrine).toEqual(trois);
  });
});
```

  (`leVerdictDeFraise`, `leVerdictParfait`, `leVerdictBrule`, `gateauA/B/C` sont
  des fabriques locales du fichier de test, écrites sur le modèle du premier
  test ; les factoriser en tête du `describe`.)
- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- vue`
  Attendu : ÉCHEC — `v.verdict` est `undefined`.
- [ ] **Étape 3 : l'implémentation minimale**
  Compléter `vue.ts` :

```ts
export interface LigneVerdict {
  critere: Critere | 'cuisson';
  juste: boolean;
  /** « glaçage : sans glaçage, il voulait fraise », ou « forme : cœur ». */
  texte: string;
}

export interface VerdictVue {
  nom: string;
  visage: number;
  commande: Gateau;
  livre: Gateau;
  lignes: LigneVerdict[];
  parfait: boolean;
  etoiles: number;
  points: number;
  /** Ce que le client dit en repartant, écrit à la main dans `clientele.ts`. */
  phrase: string;
  /** De 0 à 1 : l'âge du verdict, pour qu'il s'efface au bout de deux secondes. */
  age: number;
}

export interface EtatVue {
  partie: Partie;
  /** Les gâteaux parfaits déjà servis, dans l'ordre. */
  vitrine: Gateau[];
  verdict: { livraison: Livraison; age: number } | null;
  /** Vrai sous 720 px : un seul groupe de pupitre à la fois. */
  etroit: boolean;
  /** Écrire le signe de chaque parfum sur les pastilles et les gâteaux. */
  motifs?: boolean;
}

export interface Vue {
  file: CarteVue[];
  pupitre: GroupeVue[];
  onglets: OngletVue[];
  conseille: Poste;
  verdict: VerdictVue | null;
  vitrine: Gateau[];
  /** Ce que le bouton de poubelle vise, ou `null`. */
  aJeter: { pieceId: number; nom: string; compromis: boolean } | null;
}

export function vue(etat: EtatVue): Vue { /* … assemble les quatre morceaux … */ }
```

  Le texte d'une ligne de verdict : `` `${LIBELLE_CRITERE[c].toLowerCase()} : ${obtenu}, il voulait ${attendu}` ``
  quand c'est faux, et le seul libellé quand c'est juste. La ligne de cuisson
  n'apparaît **que** si la cuisson n'est pas dorée : personne ne commande un
  gâteau brûlé, donc il n'y a rien à cocher quand il est bon.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- vue`
  Attendu : `Tests  20 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Fait dire au verdict ce qui a raté, en toutes lettres"`

---

## Partie 3 — les écrans DOM

Huit tâches. Trois bandes horizontales et rien d'autre : la file en haut (22 %),
le tapis au milieu (48 %, c'est le canvas de la partie 4), le pupitre en bas
(30 %). Chaque écran est décrit **aux trois formats** et testé en jsdom.

### La règle de mise en page, aux trois formats

| | 390 × 844 (téléphone) | 820 × 1180 (tablette) | 1280 × 800 (bureau) |
|---|---|---|---|
| **File** | 3 cartes empilées horizontalement, défilement interne `overflow-x: auto`, chacune 148 px de large | 3 cartes côte à côte, 210 px | 3 cartes côte à côte, 260 px, centrées |
| **Tapis** | pleine largeur, hauteur 48 dvh | idem | idem |
| **Pupitre** | **un seul groupe** + une rangée d'onglets de 44 px | tous les groupes, deux colonnes | tous les groupes, une rangée |
| **Poubelle** | en haut à droite de la file, 44 px | idem | idem |
| **Retour arcade** | en haut à gauche, 44 px, seulement à la pause | idem | idem |

Trois interdits, tirés de `docs/mobile.md` :

- `height: 100dvh` sur `.service`, jamais `100%` seul ;
- `padding-bottom: calc(0.9rem + env(safe-area-inset-bottom))` sur le pupitre,
  et `viewport-fit=cover` déjà présent dans `index.html` — **l'une sans l'autre
  est un bug** ;
- rien ne change de taille ni de position pendant qu'une échéance court. Le
  déplié d'une molette est une **surcouche**, comme en v1 ; la hauteur du
  pupitre ne bouge jamais.

### Tâche 3.1 : la file — une carte, une ligne par critère

**Fichiers :**
- Créer : `packages/client/src/composants/File.tsx`
- Créer : `packages/client/src/composants/File.test.tsx`
- Créer : `packages/client/src/test/fixtures.ts`
- Modifier : `packages/client/src/app.css` (bloc `.file`)

- [ ] **Étape 1 : écrire le test qui échoue**
  Créer d'abord `packages/client/src/test/fixtures.ts` :

```ts
/**
 * Les états de fixture des tests d'écran.
 *
 * Ils viennent du **moteur**, jamais d'un littéral écrit à la main : un état de
 * fixture inventé finit toujours par décrire une situation que le jeu ne produit
 * pas, et le test passe alors sur un écran qui n'existe pas.
 */
import { jouer, nouvellePartie, regler } from '@tartopom/engine';
import type { Partie } from '@tartopom/engine';
import { vue } from '../vue';
import type { Vue } from '../vue';

export function partieAu(numero: number, graine: number, secondes: number): Partie {
  let p = nouvellePartie('service', graine, { numeroService: numero });
  for (let i = 0; i < Math.round(secondes * 60); i += 1) p = jouer(p, 1 / 60).partie;
  return p;
}

/** Une partie amenée exactement là où le premier moule entre dans une zone. */
export function partieAuPoste(numero: number, graine: number, x: number): Partie {
  let p = nouvellePartie('service', graine, { numeroService: numero });
  let garde = 0;
  while ((p.chaine.pieces[0]?.x ?? 0) < x && garde < 60 * 120) {
    p = jouer(p, 1 / 60).partie;
    garde += 1;
  }
  return p;
}

export function vueDe(partie: Partie, etroit = false): Vue {
  return vue({ partie, vitrine: [], verdict: null, etroit });
}

export { regler };
```

  Puis `packages/client/src/composants/File.test.tsx` :

```tsx
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { partieAu, partieAuPoste, vueDe } from '../test/fixtures';
import { File } from './File';

describe('la file', () => {
  it('écrit chaque critère en toutes lettres, pas en glyphes de douze pixels', () => {
    // v1 affichait « ⊗⊗⊗⊗✓○ » : six symboles muets de 12,6 px pour dire que
    // quatre choses étaient ratées. Sept mots valent mieux que sept ronds.
    const v = vueDe(partieAu(10, 33, 6));
    render(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={12} />);
    const cartes = screen.getAllByRole('listitem');
    const lignes = within(cartes[0] as HTMLElement).getAllByRole('term');
    expect(lignes.length).toBeGreaterThanOrEqual(4);
    for (const l of lignes) expect(l.textContent?.trim().length).toBeGreaterThan(2);
  });

  it('nomme le client et porte le fil de sa couleur', () => {
    const v = vueDe(partieAu(1, 21, 5));
    render(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const carte = screen.getAllByRole('listitem')[0] as HTMLElement;
    expect(within(carte).getByText(v.file[0]!.nom)).toBeInTheDocument();
    expect(carte.style.getPropertyValue('--fil')).toBe(v.file[0]!.couleur);
  });

  it('marque la ligne juste et la ligne fausse par autre chose que la couleur', () => {
    // Le jeu demande déjà de distinguer huit parfums à la teinte ; le verdict
    // d’une ligne ne peut pas être un treizième signal de couleur.
    const p = partieAuPoste(1, 33, 0.2);
    const v = vueDe(p);
    render(<File vue={v} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const marques = screen.getAllByTestId('marque-critere');
    for (const m of marques) expect(['·', '✓', '✕']).toContain(m.textContent);
  });

  it('vide le liseré de patience à mesure que le moule avance', () => {
    const tot = vueDe(partieAu(1, 5, 3));
    const { rerender } = render(
      <File vue={tot} onJeter={() => {}} score={0} vies={3} reste={6} />,
    );
    const avant = Number(
      (screen.getAllByRole('listitem')[0] as HTMLElement).style.getPropertyValue('--patience'),
    );
    const tard = vueDe(partieAu(1, 5, 18));
    rerender(<File vue={tard} onJeter={() => {}} score={0} vies={3} reste={6} />);
    const apres = Number(
      (screen.getAllByRole('listitem')[0] as HTMLElement).style.getPropertyValue('--patience'),
    );
    expect(apres).toBeLessThan(avant);
  });

  it('affiche le score, les bougies et les clients restants', () => {
    const v = vueDe(partieAu(1, 5, 3));
    render(<File vue={v} onJeter={() => {}} score={1234} vies={2} reste={4} />);
    expect(screen.getByText('1 234')).toBeInTheDocument();
    expect(screen.getByLabelText('2 clients à ne pas fâcher')).toBeInTheDocument();
    expect(screen.getByLabelText('4 clients à servir')).toBeInTheDocument();
  });

  it('n’allume la poubelle que lorsque jeter est une bonne idée', () => {
    const v = vueDe(partieAu(1, 5, 3));
    render(<File vue={{ ...v, aJeter: null }} onJeter={() => {}} score={0} vies={3} reste={6} />);
    expect(screen.getByRole('button', { name: /jeter/i })).toBeDisabled();
  });

  it('nomme le client dont le gâteau partirait, et pas son initiale', () => {
    // v1 affichait « M » quand le bouton devenait utile. Personne ne sait ce
    // qu’est M, et deux Samir simultanés collisionnaient exactement pareil.
    const v = vueDe(partieAu(1, 5, 3));
    const avec = { ...v, aJeter: { pieceId: 1, nom: 'Paloma', compromis: true } };
    render(<File vue={avec} onJeter={() => {}} score={0} vies={3} reste={6} />);
    expect(screen.getByRole('button', { name: /Paloma/ })).toBeEnabled();
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- File`
  Attendu : ÉCHEC — « Failed to resolve import './File' ».
- [ ] **Étape 3 : l'implémentation minimale**
  Créer `packages/client/src/composants/File.tsx`. Structure attendue :

```tsx
/**
 * La bande du haut : la file, et elle ne bouge jamais.
 *
 * C'est la loi 1 de la conception, et la correction du P0 le plus coûteux de
 * v1 : « la référence à comparer bouge avec l'objet comparé ». La carte voyageait
 * au-dessus du moule, à une autre échelle et sous un autre éclairage ; chaque
 * comparaison coûtait une saccade et une réacquisition. Comparer deux images
 * fixes est la tâche la plus simple qui soit — c'est ce que fait Comfy Cakes,
 * et c'est la raison pour laquelle un enfant y joue en dix secondes.
 *
 * Ce sont des éléments **DOM**, et non du canvas : lisibles par un lecteur
 * d'écran, sélectionnables, et testables sans un pixel.
 */
export function File({ vue, onJeter, score, vies, reste }: Props) {
  return (
    <header className="file">
      <div className="file-compteurs">…score, bougies, clients restants, poubelle…</div>
      <ol className="file-cartes">
        {vue.file.map((carte) => (
          <li
            key={carte.pieceId}
            className={`carte-client${carte.compromis ? ' carte-client--compromise' : ''}`}
            style={{ '--fil': carte.couleur, '--patience': carte.patience } as React.CSSProperties}
          >
            <div className="carte-tete">
              <VisageClient graine={carte.visage} />
              <span className="carte-nom">{carte.nom}</span>
            </div>
            <div className="carte-gateau">
              <VignetteGateau gateau={carte.commande} assiette points={44} />
            </div>
            <dl className="carte-lignes">
              {carte.lignes.map((ligne) => (
                <div key={ligne.critere} className={`carte-ligne carte-ligne--${ligne.etat}`}>
                  <dt>{ligne.texte}</dt>
                  <dd data-testid="marque-critere" aria-label={etatEnMots(ligne.etat)}>
                    {ligne.etat === 'juste' ? '✓' : ligne.etat === 'faux' ? '✕' : '·'}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ol>
    </header>
  );
}
```

  Le CSS de `.file` : hauteur `22dvh` fixe, `--patience` pilote la largeur d'un
  pseudo-élément de liseré, `--fil` la couleur de la bordure gauche de 4 px et
  celle du fil que le canvas trace. Le nombre de cartes ne change pas la hauteur.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- File`
  Attendu : `Tests  7 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Fixe la commande en haut de l'écran : la référence cesse de bouger"`

### Tâche 3.2 : le pupitre — molettes crantées et boutons à échéance

**Fichiers :**
- Créer : `packages/client/src/composants/Pupitre.tsx`
- Créer : `packages/client/src/composants/Pupitre.test.tsx`
- Modifier : `packages/client/src/app.css` (bloc `.pupitre`)

- [ ] **Étape 1 : écrire le test qui échoue**

```tsx
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { partieAu, partieAuPoste, vueDe } from '../test/fixtures';
import { Pupitre } from './Pupitre';

const RIEN = {
  reglerMoule: () => {},
  reglerGlacage: () => {},
  verser: () => {},
  defourner: () => {},
  decorer: () => {},
};

describe('le pupitre', () => {
  it('montre un groupe par poste ouvert, dans l’ordre du tapis', () => {
    render(<Pupitre vue={vueDe(partieAu(10, 4, 1))} actions={RIEN} />);
    const groupes = screen.getAllByRole('group');
    expect(groupes.map((g) => g.getAttribute('aria-label'))).toEqual([
      'Moule',
      'Pâte',
      'Four',
      'Glaçage',
      'Décor',
    ]);
  });

  it('grise les boutons d’action quand aucun moule n’est sous la main', () => {
    render(<Pupitre vue={vueDe(partieAu(1, 4, 0.2))} actions={RIEN} />);
    expect(screen.getByRole('button', { name: /Défourner|four est vide/i })).toBeDisabled();
  });

  it('allume les boutons de pâte au moment exact où un moule entre dans la zone', () => {
    // C’est la faute qui avait rendu v1 injouable avec un moteur parfait :
    // la signature de re-rendu ne contenait pas ce que l’écran affiche.
    // Ici il n’y a plus de signature à tenir — la vue est recalculée, et le
    // test regarde le bouton.
    render(<Pupitre vue={vueDe(partieAuPoste(1, 4, 0.25))} actions={RIEN} />);
    expect(screen.getByRole('button', { name: 'vanille' })).toBeEnabled();
  });

  it('porte l’échéance en secondes sur le groupe, pas dans un coin de l’écran', () => {
    const v = vueDe(partieAuPoste(1, 4, 0.3));
    render(<Pupitre vue={v} actions={RIEN} />);
    const groupe = screen.getByRole('group', { name: 'Pâte' });
    expect(groupe.style.getPropertyValue('--echeance')).not.toBe('');
    expect(groupe).toHaveTextContent(/2[,.]\d ?s/);
  });

  it('marque le groupe urgent quand il reste moins d’une seconde et demie', () => {
    const v = vueDe(partieAuPoste(1, 4, 0.375));
    render(<Pupitre vue={v} actions={RIEN} />);
    expect(screen.getByRole('group', { name: 'Pâte' })).toHaveClass('groupe--urgent');
  });

  it('affiche le remède et non le reproche sur une molette fautive', () => {
    const v = vueDe(partieAu(1, 4, 1));
    const avec = {
      ...v,
      pupitre: v.pupitre.map((g) =>
        g.poste === 'moule' ? { ...g, remede: { affiche: 'rond', voulu: 'cœur' } } : g,
      ),
    };
    render(<Pupitre vue={avec} actions={RIEN} />);
    const groupe = screen.getByRole('group', { name: 'Moule' });
    expect(groupe).toHaveTextContent('rond');
    expect(groupe).toHaveTextContent('cœur');
    expect(groupe.querySelector('s')).toHaveTextContent('rond');
  });

  it('appelle l’action du bouton pressé, une seule fois', async () => {
    const verser = vi.fn();
    render(
      <Pupitre vue={vueDe(partieAuPoste(1, 4, 0.3))} actions={{ ...RIEN, verser }} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'chocolat' }));
    expect(verser).toHaveBeenCalledTimes(1);
    expect(verser).toHaveBeenCalledWith('chocolat');
  });

  it('marque la valeur que la molette porte, par aria-pressed et pas par la couleur', () => {
    render(<Pupitre vue={vueDe(partieAu(1, 4, 1))} actions={RIEN} />);
    const boutons = screen.getAllByRole('button', { pressed: true });
    expect(boutons).toHaveLength(1);
  });

  it('ne montre qu’un groupe et une rangée d’onglets en mode étroit', () => {
    render(<Pupitre vue={vueDe(partieAuPoste(10, 4, 0.3), true)} actions={RIEN} />);
    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.getAllByRole('tab')).toHaveLength(5);
  });

  it('laisse forcer un autre groupe par son onglet : la machine conseille, elle n’impose pas', async () => {
    const Sous = () => {
      const v = vueDe(partieAuPoste(10, 4, 0.3), true);
      return <Pupitre vue={v} actions={RIEN} />;
    };
    render(<Sous />);
    await userEvent.click(screen.getByRole('tab', { name: /Glaçage/ }));
    expect(screen.getByRole('group', { name: 'Glaçage' })).toBeInTheDocument();
  });
});
```

- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- Pupitre`
  Attendu : ÉCHEC — module introuvable.
- [ ] **Étape 3 : l'implémentation minimale**
  Créer `packages/client/src/composants/Pupitre.tsx`. Points obligatoires :
  - chaque groupe est un `<section role="group" aria-label={titre}>` portant
    `--echeance` (secondes) et la classe `groupe--urgent` ;
  - une **molette** est un `<div className="molette">` avec ses boutons de
    valeur en cran : la valeur portée est `aria-pressed`, et le cran tourne par
    `transform: rotate(calc(var(--cran) * 18deg))` (geste 3, tâche 5.3) ;
  - un **bouton d'action** est un `<button disabled={!vivant}>` de 44 px au
    moins, portant sa jauge d'échéance en pseudo-élément — jamais un élément
    séparé qui pousserait la mise en page ;
  - en mode étroit, un `role="tablist"` de cinq onglets de 44 px, l'onglet du
    groupe conseillé portant `aria-selected` ; l'état « onglet forcé » vit dans
    le composant (`useState<Poste | null>`) et retombe sur le conseil quand le
    moule qui l'avait provoqué quitte l'écran.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- Pupitre`
  Attendu : `Tests  10 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Met chaque bouton à l'aplomb de son poste, avec son échéance dessus"`

### Tâche 3.3 : le verdict de livraison

**Fichiers :**
- Créer : `packages/client/src/composants/VerdictLivraison.tsx` (+ test)

- [ ] **Étape 1 : écrire le test qui échoue**

```tsx
describe('le verdict de livraison', () => {
  it('montre le commandé et le livré côte à côte', () => {
    render(<VerdictLivraison verdict={verdictFraise()} />);
    expect(screen.getByLabelText('Ce qu’il avait commandé')).toBeInTheDocument();
    expect(screen.getByLabelText('Ce que vous avez livré')).toBeInTheDocument();
  });

  it('écrit la ligne ratée en rouge et en toutes lettres', () => {
    render(<VerdictLivraison verdict={verdictFraise()} />);
    const ratee = screen.getByText('glaçage : sans glaçage, il voulait fraise');
    expect(ratee.closest('li')).toHaveClass('verdict-ligne--fausse');
  });

  it('n’écrit rien d’autre quand tout est juste', () => {
    render(<VerdictLivraison verdict={verdictParfait()} />);
    expect(screen.getByText(/Parfait/)).toBeInTheDocument();
    expect(screen.queryByText(/il voulait/)).not.toBeInTheDocument();
  });

  it('s’annonce à un lecteur d’écran sans voler le focus', () => {
    render(<VerdictLivraison verdict={verdictFraise()} />);
    const boite = screen.getByRole('status');
    expect(boite).toHaveAttribute('aria-live', 'polite');
    expect(document.activeElement).toBe(document.body);
  });

  it('s’efface : à l’âge 1, il n’affiche plus rien', () => {
    const { container } = render(
      <VerdictLivraison verdict={{ ...verdictFraise(), age: 1 }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC, module introuvable.
- [ ] **Étape 3 : l'implémentation minimale**
  Deux `VignetteGateau` côte à côte de 96 px, une liste de lignes, la phrase du
  client. Position : **à l'endroit où le gâteau arrive**, c'est-à-dire ancré à
  droite de la bande du tapis (`position: absolute; right: 2%; top: 8%`), et
  jamais au milieu de l'écran — la vitrine de v1 couvrait deux cartes pendant
  deux secondes et demie. Durée : `age` va de 0 à 1 en 2 s ; au-delà, `null`.
- [ ] **Étape 4 : lancer, vérifier que ça passe** — `Tests  5 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Montre côte à côte le commandé et le livré, et nomme ce qui a manqué"`

### Tâche 3.4 : l'écran de service, qui assemble

**Fichiers :**
- Créer : `packages/client/src/composants/Service.tsx` (+ test)
- Modifier : `packages/client/src/App.tsx`

C'est le remplaçant de `Jeu.tsx` (802 lignes, 14 effets). Il garde ce qui était
juste — l'état de partie dans une référence, une boucle `requestAnimationFrame`,
le canvas nourri sans passer par React — et perd ce qui l'encombrait : les
leçons, la musique, les polices, le carnet, la fin, qui sortent en modules ou en
composants.

**Ce qui change dans la boucle :** la vue est recalculée à chaque image et
comparée par une **signature courte** (`JSON.stringify` de la vue serait trop
cher ; on signe les seuls champs qui décident d'un rendu : identifiants de
cartes, états de lignes, `vivant` de chaque bouton, `Math.round(echeance * 4)`,
valeurs des molettes, verdict). Cette signature-là est honnête par
construction — elle est calculée **sur la vue**, pas sur l'état.

- [ ] **Étape 1 : écrire le test qui échoue**

```tsx
describe('l’écran de service', () => {
  it('monte les trois bandes et rien d’autre', () => {
    render(<Service {...props(1)} />);
    expect(screen.getByRole('banner')).toBeInTheDocument();      // la file
    expect(screen.getByTestId('tapis')).toBeInTheDocument();      // le canvas
    expect(screen.getByTestId('pupitre')).toBeInTheDocument();
  });

  it('donne au canvas une alternative textuelle qui dit l’état du tapis', () => {
    // v1 : role null, aria-label null, aucun aria-live, aucun titre. Toute
    // l’information de décision était invisible pour un lecteur d’écran.
    render(<Service {...props(1)} />);
    const canvas = screen.getByRole('img', { name: /tapis/i });
    expect(canvas.tagName).toBe('CANVAS');
  });

  it('agit sur la partie quand on presse un bouton d’action', async () => {
    const { partieCourante } = render(<Service {...props(1)} />);
    // (l’écran expose sa référence par une prop de test `onEtat`)
    …
  });

  it('n’ouvre pas la pause sur Échap : Échap ferme, il ne gèle pas', async () => {
    // v1 : un Échap de trop au service 9 a gelé la partie de l’automate
    // pendant 165 secondes.
    render(<Service {...props(1)} />);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Pause' })).not.toBeInTheDocument();
  });

  it('ouvre la pause sur P, et sur le bouton', async () => {
    render(<Service {...props(1)} />);
    await userEvent.keyboard('p');
    expect(screen.getByRole('dialog', { name: 'Pause' })).toBeInTheDocument();
  });

  it('met en pause quand l’onglet est caché', () => { … });

  it('propose une reprise après un rechargement en pleine partie', () => {
    // P2 de l’audit : F5 = trois minutes perdues sans avertissement.
    window.localStorage.setItem('tartopom.reprise.v2', JSON.stringify(instantane()));
    render(<Service {...props(3)} />);
    expect(screen.getByRole('button', { name: /Reprendre le service/ })).toBeInTheDocument();
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC, module introuvable.
- [ ] **Étape 3 : l'implémentation minimale**
  Écrire `Service.tsx` : la boucle, le clavier (`Échap` ne met **plus** en
  pause — il ferme ce qui est ouvert, et rien de plus ; `P` met en pause), le
  canvas passé aux modules de rendu de la partie 4, l'assemblage
  `<File/> <div data-testid="tapis"><canvas/></div> <Pupitre/>`, la surcouche de
  verdict, la surcouche de pause, la surcouche de fin. La reprise de service
  écrit `tartopom.reprise.v2` toutes les cinq secondes et l'efface à la fin.
  Cible : **moins de 300 lignes**. Si le fichier dépasse, c'est qu'un morceau
  doit sortir (le clavier dans `src/clavier.ts`, la reprise dans
  `src/reprise.ts`).
- [ ] **Étape 4 : lancer, vérifier que ça passe** — `Tests  7 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Rebâtit l'écran de service en trois bandes, et rend Échap inoffensif"`

### Tâche 3.5 : l'accueil, le dos de la boîte

**Fichiers :** modifier `packages/client/src/composants/Accueil.tsx` (+ test).

L'accueil suit le gabarit commun de `@tombp/arcade` (partie 6) : l'enseigne,
`TBP-011`, le pitch de `games.ts`, trois boutons — *Le service*, *L'atelier*,
*Le carnet* — et le lien retour. Le gâteau qui tourne est une des douze
recettes, comme en v1.

- [ ] **Étape 1 : le test** — les trois boutons existent, `TBP-011` est écrit,
  le bouton principal dit où l'on en est (« Prendre le service 4 »), le lien
  retour pointe sur `https://arcade.tombp.fr/#TBP-011`, et **un premier
  lancement propose la répétition** (`Apprendre en trente secondes`).
- [ ] **Étape 2 : le lancer** — ÉCHEC sur le lien avec ancre et sur la
  répétition.
- [ ] **Étape 3 : implémenter** — trois boutons, plus une ligne d'accès aux
  réglages et à la répétition ; supprimer le lien vers `regles`.
- [ ] **Étape 4 : vérifier** — vert.
- [ ] **Étape 5 : commit**
  `git commit -am "Fait de l'accueil un dos de boîte, et propose la répétition d'abord"`

### Tâche 3.6 : la carte des services

**Fichiers :** créer `packages/client/src/composants/CarteDesServices.tsx` (+ test),
supprimer l'ancien `Services.tsx` (déjà fait tâche 1.12).

Dix vignettes **en file sur le trottoir**, pas une grille : c'est l'écran de la
raison de revenir, et la file dit la progression sans un mot. La nuit blanche est
au bout, verrouillée jusqu'à douze étoiles.

- [ ] **Étape 1 : le test** — dix vignettes ; celles qui sont fermées portent
  `aria-disabled` ; les étoiles sont annoncées en texte (`2 étoiles sur 3`) ;
  **les étoiles acquises ne sont pas en `--laiton` sur crème** (P1 de l'audit :
  2,06:1 mesuré, alors que `palette.test.ts` l'affirme en test) — le test lit la
  classe et vérifie qu'elle est `.etoile--acquise` définie avec
  `var(--laiton-vitrine)`.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — la file défile horizontalement sous 720 px
  (`overflow-x: auto` **sur le conteneur, jamais sur le corps de page**), chaque
  vignette fait au moins 44 px de haut et porte son numéro, son titre, sa devise
  et ses étoiles.
- [ ] **Étape 4 : vérifier** — vert, et
  `grep -n "laiton)" packages/client/src/app.css | grep etoile` ne rend rien.
- [ ] **Étape 5 : commit**
  `git commit -am "Remet les étoiles au-dessus de trois pour un, et met les services en file"`

### Tâche 3.7 : le canvas parle aux lecteurs d'écran

P2 de l'audit : « le canvas n'a ni rôle, ni `aria-label`, ni équivalent textuel ;
aucun `aria-live` ; aucun titre sur l'écran de jeu ».

**Fichiers :** modifier `Service.tsx`, créer `src/annonce.ts` (+ test).

- [ ] **Étape 1 : le test** — `annonce(vue)` rend une phrase courte : « Trois
  gâteaux sur le tapis. Le plus avancé : cœur, deux étages chocolat, à
  défourner. » ; elle ne change que lorsque l'information change (pas soixante
  fois par seconde) ; un `<p role="status" aria-live="polite" class="pour-lecteur">`
  la porte ; le canvas porte `role="img"` et le même texte en `aria-label`.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — la phrase se recalcule quand la signature de
  vue change, et pas plus souvent.
- [ ] **Étape 4 : vérifier** — vert.
- [ ] **Étape 5 : commit**
  `git commit -am "Donne une voix au tapis : l'information de décision cesse d'être des pixels"`

### Tâche 3.8 : la liste blanche des cibles suit les classes

**Fichiers :** modifier `Tartopom/scripts/check-cibles.mjs` (la liste `CIBLES`).

- [ ] **Étape 1 : lancer le contrôle tel quel**
  Commande : `cd Tartopom && npm run check:cibles`
  Attendu : ÉCHEC — `.molette`, `.choix`, `.bouton-jeter`, `.service-tete`
  signalés introuvables (les classes ont changé). **C'est le comportement
  voulu** : « un contrôle qui ne trouve rien parce qu'il cherche au mauvais
  endroit est pire qu'un contrôle absent ».
- [ ] **Étape 2 : mettre la liste d'accord avec le JSX**
  Nouvelle liste : `.bouton`, `.lien-arcade`, `.bouton-icone`, `.molette-cran`,
  `.bouton-action`, `.onglet-poste`, `.champ-code`, `.code-partage code`,
  `.bouton-jeter`, `.bascule`, `.service-vignette`, `.curseur`.
- [ ] **Étape 3 : donner à chacune sa `min-height`**
  Dans `app.css`, chaque classe déclare `min-height: var(--cible)` sur sa règle
  de base — jamais au cas par cas.
- [ ] **Étape 4 : vérifier**
  Commande : `cd Tartopom && npm run check:cibles`
  Attendu : `12 familles de cibles vérifiées : toutes à 44 px ou plus.`
- [ ] **Étape 5 : commit**
  `git commit -am "Remet le contrôle des cibles d'accord avec les classes qu'il mesure"`

---

## Partie 4 — le canvas

Six tâches. `rendu/scene.ts` (1 326 lignes, zéro test) est éclaté ; `rendu/gateau.ts`
et `engine/formes.ts` ne sont **pas** touchés.

### Tâche 4.1 : `plan.ts`, la composition en trois bandes

**Fichiers :** créer `packages/client/src/rendu/plan.ts` (+ `plan.test.ts`).

- [ ] **Étape 1 : le test**

```ts
describe('le plan de la scène', () => {
  it('donne au tapis la bande du milieu, et rien de plus', () => {
    const p = planifier(1280, 800);
    expect(p.bandeY).toBeCloseTo(0, 0);        // le canvas ne porte QUE le tapis
    expect(p.H).toBe(800);
  });

  it('place chaque zone de poste à sa vraie largeur, à l’aplomb de son poste', () => {
    // P1 de l’audit : 426 px d’écart sur 1 280 entre la plaque FOUR et le four.
    const p = planifier(1280, 800);
    for (const poste of POSTES) {
      const z = zoneDuPoste(poste);
      const peinte = zonePeinte(p, poste);
      expect(peinte.x).toBeCloseTo(xDe(p, z.debut), 3);
      expect(peinte.largeur).toBeCloseTo(xDe(p, z.fin) - xDe(p, z.debut), 3);
    }
  });

  it('garde la plaque du moule entièrement dans l’écran, même à 320 px', () => {
    const p = planifier(320, 480);
    const z = zonePeinte(p, 'moule');
    expect(z.x).toBeGreaterThanOrEqual(0);
    expect(z.x + z.largeur).toBeLessThanOrEqual(320);
  });

  it('réserve à droite la place de la vitrine, à toutes les largeurs', () => {
    for (const L of [320, 390, 820, 1280, 1920]) {
      const p = planifier(L, 700);
      expect(p.vitrine.largeur, `${L}px`).toBeGreaterThanOrEqual(48);
      expect(p.vitrine.x + p.vitrine.largeur).toBeLessThanOrEqual(L);
    }
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC, module introuvable.
- [ ] **Étape 3 : implémenter** — reprendre `planifier` de `scene.ts:142-195`,
  en retirant tout ce qui concernait la carte de commande (partie 3 s'en charge
  en DOM) et en ajoutant `zonePeinte(plan, poste)` et le rectangle `vitrine`.
- [ ] **Étape 4 : vérifier** — vert.
- [ ] **Étape 5 : commit** `git commit -am "Sort la composition du fichier de 1 326 lignes, et la teste"`

### Tâche 4.2 : `tapis.ts` — les zones à leur vraie largeur

**Fichiers :**
- Créer : `packages/client/src/rendu/tapis.ts`
- Créer : `packages/client/src/rendu/tapis.test.ts`

Reprend `dessinerDecor` et `dessinerTapis` de l'ancien `scene.ts:224-359`, et
**remplace `dessinerPlaques` (`scene.ts:467-594`)**. Plus de répartition
régulière, plus de trait de rattrapage : chaque zone est peinte en aplat clair
sur le tapis, à sa vraie largeur, avec son nom court centré dedans quand la
place le permet (mesuré par `measureText`) et posé dessous sinon.

- [ ] **Étape 1 : écrire le test qui échoue**

```ts
import { describe, expect, it } from 'vitest';
import { POSTES, zoneDuPoste } from '@tartopom/engine';
import { planifier, xDe, zonePeinte } from './plan';
import { dessinerTapis } from './tapis';
import { contexteFactice } from '../test/canvas';

describe('le tapis', () => {
  it('peint une zone par poste ouvert, à sa vraie largeur', () => {
    const ctx = contexteFactice();
    const plan = planifier(1280, 800);
    dessinerTapis(ctx.ctx, plan, chaineDe(10), 0, false);
    for (const poste of POSTES) {
      const peinte = ctx.rectangles.find((r) => r.nom === `zone:${poste}`);
      const z = zoneDuPoste(poste);
      expect(peinte, poste).toBeDefined();
      expect(peinte?.x).toBeCloseTo(xDe(plan, z.debut), 2);
      expect(peinte?.largeur).toBeCloseTo(xDe(plan, z.fin) - xDe(plan, z.debut), 2);
    }
  });

  it('ne peint aucune zone d’un poste que le palier n’ouvre pas', () => {
    const ctx = contexteFactice();
    dessinerTapis(ctx.ctx, planifier(1280, 800), chaineDe(1), 0, false);
    expect(ctx.rectangles.find((r) => r.nom === 'zone:glacage')).toBeUndefined();
  });

  it('écrit chaque nom de poste dans sa zone, jamais à côté', () => {
    // P1 de l’audit : 426 px d’écart sur 1 280 entre la plaque FOUR et le four.
    const ctx = contexteFactice();
    const plan = planifier(1280, 800);
    dessinerTapis(ctx.ctx, plan, chaineDe(10), 0, false);
    for (const poste of POSTES) {
      const z = zonePeinte(plan, poste);
      const texte = ctx.textes.find((t) => t.texte === repereDe(poste).court);
      expect(texte, poste).toBeDefined();
      expect(texte!.x).toBeGreaterThanOrEqual(z.x - 2);
      expect(texte!.x).toBeLessThanOrEqual(z.x + z.largeur + 2);
    }
  });

  it('n’anime pas les galets en mode calme', () => {
    const a = contexteFactice();
    const b = contexteFactice();
    dessinerTapis(a.ctx, planifier(800, 600), chaineDe(1), 0, true);
    dessinerTapis(b.ctx, planifier(800, 600), chaineDe(1), 3.7, true);
    expect(a.rectangles).toEqual(b.rectangles);
  });
});
```

  Créer aussi `packages/client/src/test/canvas.ts` : un contexte factice qui
  enregistre `fillRect`, `fillText` et les chemins sous le nom que le code lui
  donne (`ctx.__nom = 'zone:four'` juste avant l'appel). C'est le seul moyen de
  tester un rendu canvas sans comparer des pixels, et c'est exactement le trou
  que l'audit a nommé : « `rendu/scene.ts` — 1 326 lignes, zéro test ».
- [ ] **Étape 2 : le lancer et vérifier qu'il échoue**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- tapis`
  Attendu : ÉCHEC — « Failed to resolve import './tapis' ».
- [ ] **Étape 3 : l'implémentation minimale**
  Écrire `tapis.ts` (moins de 250 lignes) : le décor, la surface du tapis, les
  galets animés, puis une boucle sur `chaine.palier.postes` qui peint
  `zonePeinte(plan, poste)` et son nom.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- tapis`
  Attendu : `Tests  4 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Peint chaque zone à sa vraie largeur, sous le poste qu'elle nomme"`

### Tâche 4.3 : `moules.ts` — les moules et leur fil

**Fichiers :**
- Créer : `packages/client/src/rendu/moules.ts` (+ `moules.test.ts`)

Dessine chaque moule via `dessinerGateau` (**inchangé**), plus le **fil de
couleur** qui remonte du moule vers le haut du canvas, à l'abscisse de sa carte
dans la file. Le fil est la seule chose neuve, et il coûte deux lignes : c'est
lui qui rattache la référence fixe à l'objet qui bouge.

- [ ] **Étape 1 : écrire le test qui échoue**

```ts
describe('les moules', () => {
  it('trace un fil par moule, à la couleur de sa carte', () => {
    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    dessinerMoules(ctx.ctx, planifier(1280, 800), v, false);
    const fils = ctx.traits.filter((t) => t.nom.startsWith('fil:'));
    expect(fils).toHaveLength(v.file.length);
    for (const carte of v.file) {
      const fil = fils.find((f) => f.nom === `fil:${carte.pieceId}`);
      expect(fil?.couleur).toBe(carte.couleur);
      expect(fil?.y2).toBeLessThanOrEqual(2); // il monte jusqu’au bord haut
    }
  });

  it('dessine du fond vers l’avant : le moule le plus avancé passe devant', () => {
    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    dessinerMoules(ctx.ctx, planifier(1280, 800), v, false);
    const ordre = ctx.gateaux.map((g) => g.x);
    expect([...ordre].sort((a, b) => a - b)).toEqual(ordre);
  });

  it('entoure d’un anneau d’alerte le seul moule vraiment compromis', () => {
    // v1 allumait l’anneau sur le moule le plus avancé passé le milieu,
    // c’est-à-dire en permanence à trois moules : un signal permanent n’est
    // pas un signal, il apprend à ignorer le rouge.
    const ctx = contexteFactice();
    const v = vueDe(partieAu(6, 9, 40));
    dessinerMoules(ctx.ctx, planifier(1280, 800), v, false);
    expect(ctx.anneaux.length).toBe(v.file.filter((c) => c.compromis).length);
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC, module introuvable.
- [ ] **Étape 3 : implémenter** — la position en x vient de `xDe(plan, carte.avancement)`,
  la position du haut du fil de l'abscisse de la carte dans la file (passée en
  paramètre par `Service.tsx`, qui la mesure une fois par redimensionnement).
- [ ] **Étape 4 : lancer, vérifier que ça passe** — `Tests  3 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Relie chaque moule à sa carte par un fil de couleur"`

### Tâche 4.4 : `four.ts` — la bande dorée et l'arc

**Fichiers :**
- Créer : `packages/client/src/rendu/four.ts` (+ `four.test.ts`)

Reprend `dessinerArcDuFour` (`scene.ts:937-981`) **sans le modifier** : la jauge
et sa cible sont le même objet, et juger qu'une aiguille est dans un secteur est
la tâche perceptive la plus simple qui soit. Seule la bande peinte change : elle
se cale désormais sur `zonePeinte(plan, 'four')`.

- [ ] **Étape 1 : écrire le test qui échoue**

```ts
describe('le four', () => {
  it('place les secteurs de l’arc aux seuils exacts du moteur', () => {
    // Sans quoi la jauge et la bande se contrediraient d’un ou deux pixels —
    // et c’est de ce genre de contradiction qu’on accuse ensuite ses doigts.
    const ctx = contexteFactice();
    dessinerFour(ctx.ctx, planifier(1280, 800), pieceAuFour(0.5), false);
    const secteurs = ctx.arcs.map((a) => a.part);
    expect(secteurs[0]).toBeCloseTo(SEUIL_CRU, 5);
    expect(secteurs[1]).toBeCloseTo(SEUIL_PALE, 5);
    expect(secteurs[2]).toBeCloseTo(ZONE_DOREE.fin, 5);
  });

  it('peint la bande sur la zone du four, et pas ailleurs', () => {
    const ctx = contexteFactice();
    const plan = planifier(1280, 800);
    dessinerFour(ctx.ctx, plan, pieceAuFour(0.5), false);
    const bande = ctx.rectangles.find((r) => r.nom === 'bande:four');
    const z = zonePeinte(plan, 'four');
    expect(bande?.x).toBeCloseTo(z.x, 2);
    expect(bande?.largeur).toBeCloseTo(z.largeur, 2);
  });

  it('n’affiche pas d’arc sur un gâteau déjà défourné', () => {
    const ctx = contexteFactice();
    dessinerFour(ctx.ctx, planifier(1280, 800), pieceDefournee(), false);
    expect(ctx.arcs).toHaveLength(0);
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — copier l'arc de v1 tel quel, et n'écrire de
  neuf que la bande.
- [ ] **Étape 4 : lancer, vérifier que ça passe** — `Tests  3 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Garde l'arc du four, et cale sa bande sur la vraie zone"`

### Tâche 4.5 : `vitrine.ts` — l'étagère qui reste

**Fichiers :**
- Créer : `packages/client/src/rendu/vitrine.ts` (+ `vitrine.test.ts`)

Geste signature 6 : chaque gâteau parfait vient se poser sur une étagère, à
droite, **et y reste tout le service**. À la fin, on regarde ce qu'on a fait —
c'est la raison de revenir, et c'est gratuit. En v1, la « vitrine » était un
bandeau de deux secondes et demie qui couvrait deux cartes de commande.

- [ ] **Étape 1 : écrire le test qui échoue**

```ts
describe('la vitrine', () => {
  it('donne une place distincte à chaque gâteau parfait', () => {
    const ctx = contexteFactice();
    dessinerVitrine(ctx.ctx, planifier(1280, 800), [g1(), g2(), g3()], 0);
    const places = ctx.gateaux.map((g) => `${Math.round(g.x)}:${Math.round(g.y)}`);
    expect(new Set(places).size).toBe(3);
  });

  it('se replie en deux rangées au-delà de six', () => {
    const ctx = contexteFactice();
    dessinerVitrine(ctx.ctx, planifier(1280, 800), Array.from({ length: 9 }, g1), 0);
    expect(new Set(ctx.gateaux.map((g) => Math.round(g.y))).size).toBe(2);
  });

  it('reste dans le rectangle que le plan lui réserve, à toutes les largeurs', () => {
    for (const L of [320, 390, 820, 1280]) {
      const ctx = contexteFactice();
      const plan = planifier(L, 700);
      dessinerVitrine(ctx.ctx, plan, Array.from({ length: 9 }, g1), 0);
      for (const g of ctx.gateaux) {
        expect(g.x, `${L}px`).toBeGreaterThanOrEqual(plan.vitrine.x - 1);
        expect(g.x).toBeLessThanOrEqual(plan.vitrine.x + plan.vitrine.largeur + 1);
      }
    }
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — chaque gâteau est dessiné à 70 % de la taille
  d'un moule ; l'étagère est un trait de laiton sous chaque rangée.
- [ ] **Étape 4 : lancer, vérifier que ça passe** — `Tests  3 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Donne au service une vitrine qui se remplit, et une raison de la regarder"`

### Tâche 4.6 : `scene.ts` redevient un orchestrateur

**Fichiers :**
- Modifier : `packages/client/src/rendu/scene.ts` (réécrit, moins de 120 lignes)
- Test : `packages/client/src/rendu/scene.test.ts`

- [ ] **Étape 1 : écrire le test qui échoue**

```ts
describe('la scène', () => {
  it('dessine dans l’ordre : décor, tapis, four, moules, vitrine, particules, effets', () => {
    const ctx = contexteFactice();
    dessinerScene(ctx.ctx, sceneDe(10), 1280, 800);
    expect(ctx.couches).toEqual([
      'decor',
      'tapis',
      'four',
      'moules',
      'vitrine',
      'particules',
      'effets',
    ]);
  });

  it('ne dessine rien en dehors du cadre', () => {
    const ctx = contexteFactice();
    dessinerScene(ctx.ctx, sceneDe(10), 390, 640);
    for (const r of ctx.rectangles) {
      expect(r.x).toBeGreaterThanOrEqual(-1);
      expect(r.x + r.largeur).toBeLessThanOrEqual(391);
    }
  });

  it('rend une image complète sans lever, à toutes les largeurs et à tous les services', () => {
    for (const L of [320, 390, 820, 1280, 1920]) {
      for (let s = 1; s <= 10; s += 1) {
        expect(() => dessinerScene(contexteFactice().ctx, sceneDe(s), L, 700)).not.toThrow();
      }
    }
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — `scene.ts` n'appelle plus que les cinq modules,
  la nuée et les effets, dans l'ordre, avec la secousse autour.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commandes :
  `cd Tartopom && npm run test -w @tartopom/client -- rendu`
  puis `wc -l packages/client/src/rendu/*.ts`
  Attendu : tests verts ; **aucun fichier au-dessus de 400 lignes**, hors
  `gateau.ts` qui n'est pas touché (1 130 l.).
- [ ] **Étape 5 : commit**
  `git commit -am "Rend scene.ts lisible : cinq modules au lieu de 1 326 lignes"`

---

## Partie 5 — les huit gestes signature, et le son

Neuf tâches : un geste par tâche, plus le son. Chacune est indépendante des
autres et se commite seule. Chaque geste a **son test** (l'élément existe, il
porte la classe ou l'état attendu, le son est déclenché) et **sa vérification
visuelle** (une capture Playwright, commande donnée).

Le mode calme (`reglages.calme`, déjà là, respecte `prefers-reduced-motion`)
coupe chaque geste : c'est une condition de recette, pas une option.

**La commande de capture, commune aux neuf tâches :**

```
cd Tartopom && npm run build && npx vite preview --port 5199 &
cd "Mini games" && node scripts/capture-geste.mjs <nom-du-geste>
```

`scripts/capture-geste.mjs` est écrit à la tâche 5.1 : il sème un carnet,
navigue vers un service donné, attend un instant précis du tapis et prend trois
captures à 200 ms d'écart, dans `scratchpad/gestes/<nom>-{1,2,3}.png`. Semer le
carnet **avant** de mesurer est la leçon de `GAMES.md` : un service tardif est
verrouillé quand le carnet est vide, la page redirige, et l'on croit mesurer
l'écran qu'on a demandé.

### Tâche 5.1 : la clochette et la tête qui glisse dans la file

Le geste : chaque nouveau client fait tinter une clochette, et sa carte glisse
dans la file par la gauche avec un léger rebond.

**Fichiers :** `composants/File.tsx`, `app.css` (`@keyframes entree-carte`),
`audio/bruitages.ts` (ajout `clochette()`), et création de
`Mini games/scripts/capture-geste.mjs`.

- [ ] **Étape 1 : le test**

```tsx
it('fait entrer une carte neuve avec la classe d’entrée, une seule fois', () => {
  const { rerender } = render(<File vue={vueA} … />);
  rerender(<File vue={vueAvecUneCarteDePlus} … />);
  const neuve = screen.getAllByRole('listitem').at(-1);
  expect(neuve).toHaveClass('carte-client--entre');
  rerender(<File vue={vueAvecUneCarteDePlus} … />);
  expect(screen.getAllByRole('listitem').at(-1)).not.toHaveClass('carte-client--entre');
});

it('ne fait rien bouger en mode calme', () => { … expect(neuve).not.toHaveClass('carte-client--entre'); });
```

  Et dans `Service.test.tsx` : `bruit.clochette` est appelé une fois par
  nouvelle pièce (espionner le module).
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — une animation CSS de 260 ms
  (`translateX(-24px)` → `0`, avec un dépassement de 3 px), déclenchée par un
  `useRef<Set<number>>` des identifiants déjà vus ; `clochette()` dans
  `bruitages.ts` : deux oscillateurs (1 320 Hz et 1 980 Hz), enveloppe
  exponentielle de 380 ms, exactement le modèle des fonctions voisines.
- [ ] **Étape 4 : vérifier**
  Tests : `npm run test -w @tartopom/client -- File`
  Capture : `node scripts/capture-geste.mjs clochette` → regarder les trois
  images : la carte doit être visiblement en train d'entrer sur la première.
- [ ] **Étape 5 : commit**
  `git commit -am "Fait de la file une file : une clochette, et la tête qui glisse"`

### Tâche 5.2 : le moule tombe

Le distributeur lâche le moule, qui atterrit avec un « clac » d'acier, un rebond
de 3 px et un nuage de farine. Aujourd'hui il **apparaît**.

**Fichiers :** `rendu/moules.ts`, `audio/bruitages.ts` (`clac()`), `Service.tsx`.

- [ ] **Étape 1 : le test** — dans `moules.test.ts` : une pièce dont
  `x < 0.02` est dessinée au-dessus de sa position finale, et l'écart décroît
  jusqu'à zéro ; en mode calme, l'écart est nul dès la première image. Dans
  `Service.test.tsx` : `bruit.clac` appelé une fois par entrée, et
  `Nuee.emettre('farine', …)` aussi.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — une chute de 180 ms depuis 22 px, avec un
  rebond amorti (`|sin|` décroissant) ; `clac()` : bruit blanc filtré passe-bande
  à 2,4 kHz, 60 ms, plus un clic basse fréquence — le modèle exact de
  `defourner()`.
- [ ] **Étape 4 : vérifier** — tests verts ;
  `node scripts/capture-geste.mjs clac`.
- [ ] **Étape 5 : commit** `git commit -am "Fait tomber le moule au lieu de le faire apparaître"`

### Tâche 5.3 : la molette tourne d'un cran

Rotation de 18°, ressort, clic sec. « Une molette qui ne tourne pas n'est pas
une molette, c'est une liste. »

**Fichiers :** `composants/Pupitre.tsx`, `app.css`, `audio/bruitages.ts` (le
`clic()` existant suffit).

- [ ] **Étape 1 : le test** — la molette porte `--cran` égal à l'index de la
  valeur portée ; changer de valeur change `--cran` d'exactement un pas ; le
  `transition` déclaré est `transform var(--court)` ; en mode calme,
  `transition: none`.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — la couronne de la molette est un
  pseudo-élément qui tourne de `calc(var(--cran) * 18deg)` avec une courbe de
  ressort (`cubic-bezier(0.34, 1.56, 0.64, 1)`), 140 ms.
- [ ] **Étape 4 : vérifier** — tests ; `node scripts/capture-geste.mjs molette`.
- [ ] **Étape 5 : commit** `git commit -am "Fait tourner la molette d'un cran, avec son ressort"`

### Tâche 5.4 : le prélèvement claque

Au franchissement d'un poste de réglage, un obturateur passe sur le moule, la
couleur tombe dedans comme un tampon, et la valeur s'écrit en montant. La partie
« valeur qui s'écrit » **existe déjà en v1 et elle est bonne** ; il lui manque
le geste mécanique qui la porte.

**Fichiers :** `rendu/moules.ts`, `Service.tsx`.

- [ ] **Étape 1 : le test** — un franchissement pousse un effet dans la liste,
  avec la couleur du verdict ; l'obturateur est une valeur d'animation qui va de
  0 à 1 en 220 ms et remonte de la pièce, pas de l'écran.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter**.
- [ ] **Étape 4 : vérifier** — `node scripts/capture-geste.mjs prelevement`.
- [ ] **Étape 5 : commit** `git commit -am "Donne au prélèvement le geste mécanique qui lui manquait"`

### Tâche 5.5 : le four respire

Braise qui pulse, vapeur qui sort par le haut, et **l'écran se réchauffe d'un
demi-degré** quand un moule est dans la zone dorée. Le seul geste d'adresse du
jeu mérite que tout l'écran le sache.

**Fichiers :** `rendu/four.ts`, `Service.tsx`, `app.css` (la classe `--au-four`
sur `.service`).

- [ ] **Étape 1 : le test** — `Service` porte la classe `service--au-four`
  exactement quand un moule non défourné est dans la zone dorée ; la classe
  disparaît dès qu'il en sort ou qu'il est défourné ; en mode calme, la classe
  est posée quand même mais l'animation de braise est coupée (le
  réchauffement est une information, pas un mouvement).
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — la classe change un `filter: sepia(0.04)
  saturate(1.03)` sur toute la scène, avec `transition: filter 420ms`.
- [ ] **Étape 4 : vérifier** — `node scripts/capture-geste.mjs four` : comparer
  la première et la troisième image, l'écran doit être visiblement plus chaud.
- [ ] **Étape 5 : commit** `git commit -am "Fait respirer le four, et réchauffe l'écran quand il compte"`

### Tâche 5.6 : la vitrine se remplit

Déjà écrite à la tâche 4.5 côté rendu ; ici, le geste : chaque gâteau parfait
**vient s'y poser** par un arc de 420 ms depuis le comptoir, avec un son de
porcelaine.

**Fichiers :** `rendu/vitrine.ts`, `audio/bruitages.ts` (`poser()`).

- [ ] **Étape 1 : le test** — un gâteau nouvellement entré en vitrine a une
  animation d'âge < 1 ; passé 420 ms, il est à sa place définitive et n'en bouge
  plus jusqu'à la fin du service.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter**.
- [ ] **Étape 4 : vérifier** — `node scripts/capture-geste.mjs vitrine`.
- [ ] **Étape 5 : commit** `git commit -am "Fait poser chaque gâteau parfait dans la vitrine, qui reste"`

### Tâche 5.7 : le client fâché part

Il se retourne, la porte claque, la clochette sonne faux, et l'écran tremble
d'un pixel. Aujourd'hui, une bougie s'éteint dans un coin.

**Fichiers :** `composants/File.tsx`, `Service.tsx`, `audio/bruitages.ts`
(`porteQuiClaque()`).

- [ ] **Étape 1 : le test** — la carte d'un client fâché sort avec
  `carte-client--part` pendant 500 ms avant de disparaître de la liste ;
  `bruit.porteQuiClaque` est appelé ; `Secousse.declencher` est appelée avec une
  amplitude de 1 px et non de 7 (v1 secouait sept pixels sur un raté ordinaire :
  la secousse forte est réservée au client perdu).
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter**.
- [ ] **Étape 4 : vérifier** — `node scripts/capture-geste.mjs fache`.
- [ ] **Étape 5 : commit** `git commit -am "Fait partir le client fâché par la porte, et non par un coin"`

### Tâche 5.8 : les étoiles se posent une par une, et le rideau de fer

Deux gestes en une tâche parce qu'ils vivent au même endroit : la fin de
service. Les étoiles tombent déjà une par une en v1 (`Etoiles`, `Fin.tsx`) — on
**garde** et l'on ajoute le scintillement de la troisième. La transition d'écran
est le rideau de fer : 320 ms, à l'aller et au retour, et c'est le geste que
toute la collection partagera (`@tombp/arcade`, partie 6).

**Fichiers :** `composants/Fin.tsx` (scintillement seul), `app.css`
(`@keyframes rideau`), `App.tsx` (la transition).

- [ ] **Étape 1 : le test** — la troisième étoile porte `etoile--eclat` quand
  `combien === 3`, jamais quand il y en a moins ; le rideau se pose et se lève
  en 320 ms ; en mode calme, il n'y a pas de rideau, seulement un changement
  d'écran.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter**.
- [ ] **Étape 4 : vérifier** — `node scripts/capture-geste.mjs rideau`.
- [ ] **Étape 5 : commit** `git commit -am "Fait scintiller la troisième étoile, et descendre le rideau de fer"`

### Tâche 5.9 : le son, complet

**Fichiers :** `packages/client/src/audio/bruitages.ts` (**ajouts seulement**),
`packages/client/src/audio/bruitages.test.ts` (créer).

Les fonctions de v1 ne sont ni modifiées ni supprimées : `clic`, `verser`,
`defourner`, `decorer`, `napper`, `prelever`, `livrer`, `perdreUneVie`,
`monterDePalier`, `finir`, `jeter`, `reussite`, `tic`. On ajoute `clochette`,
`clac`, `poser`, `porteQuiClaque`, et `alerte(poste)` — la note courte qui part
quand une échéance passe sous 1,5 s, une seule fois par moule et par poste.

- [ ] **Étape 1 : le test**

```ts
describe('les bruitages', () => {
  it('n’ouvrent jamais de contexte audio avant le premier geste', () => {
    // Un navigateur refuse un contexte créé sans interaction, et le refuse
    // bruyamment. C’est déjà la règle de v1 ; le test la tient.
    clochette();
    expect(audioDebloque()).toBe(false);
  });

  it('rendent chaque nouveau bruit sans lever, contexte ouvert', () => {
    reveiller();
    for (const f of [clochette, clac, poser, porteQuiClaque]) expect(() => f()).not.toThrow();
  });

  it('ne parlent pas quand le son est coupé', () => { … });

  it('n’avertissent qu’une fois par moule et par poste', () => {
    // Un avertissement permanent n’est pas un avertissement : il apprend à
    // ignorer le signal qui le porte.
    …
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — quatre fonctions sur le modèle exact des
  voisines (oscillateurs + bruit blanc filtré, enveloppes exponentielles, zéro
  asset), et la mémoire des alertes déjà émises dans `Service.tsx`.
- [ ] **Étape 4 : vérifier** — vert, et `npm run check:catalogue` après build
  confirme « aucune image, aucun son ».
- [ ] **Étape 5 : commit** `git commit -am "Ajoute les quatre bruits des nouveaux gestes, toujours sans un octet"`

---

## Partie 6 — l'identité « le service du dimanche matin »

Quatre tâches. La direction est celle de la section D du rapport, retenue par la
synthèse : *une pâtisserie de quartier à sept heures du matin, la vitrine est
encore vide, le four est chaud, et la file grandit sur le trottoir.* Le noyer
reste ; on lui ajoute le matin.

### Tâche 6.1 : la palette et les polices

**Fichiers :** `packages/client/src/app.css:53-115`, `packages/client/package.json`,
`packages/client/src/rendu/polices.ts`, `packages/engine/src/palette.ts`
(constantes `MAISON` seulement).

| | hex | rôle |
|---|---|---|
| Noyer nuit | `#241C18` | le meuble, les pupitres, le hors-champ |
| Crème de vitrine | `#F7EEDC` | la scène, les cartes, tout ce qui se regarde |
| Laiton chaud | `#C9A227` | les filets et les étoiles **sur le noyer uniquement** |
| Laiton de vitrine | `#7A5F12` | étoiles, filets et chiffres **sur la crème** (5,3:1) |
| Bleu de faïence | `#3C6E8F` | le carrelage, le tablier, la file — la couleur neuve |
| Cerise d'alarme | `#F04A2A` | l'urgence, et rien d'autre |

Typographie : **Bree Serif** (titres, prénoms, enseigne) et **DM Mono**
(chiffres, codes) restent. **Work Sans est remplacé par Fraunces** en graisse
variable pour les libellés de poste — les plaques émaillées d'une boutique ne
sont pas en grotesque —, et une grotesque reste pour le corps de texte.

**Et l'on ne charge que `latin`.** L'audit a mesuré 128 736 octets de `.woff`
doublonnant les `.woff2` (21 % du paquet, jamais téléchargés par un navigateur
capable de faire tourner React 19) plus ~90 Kio de `latin-ext` dont une interface
exclusivement française n'a pas besoin.

- [ ] **Étape 1 : le test**
  Créer `packages/client/src/app.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { contraste } from '@tartopom/engine';

const CSS = readFileSync(new URL('./app.css', import.meta.url), 'utf8');

describe('la feuille de style', () => {
  it('n’importe que des sous-ensembles latin : latin-ext ne sert à rien en français', () => {
    expect(CSS).not.toMatch(/latin-ext/);
  });

  it('n’emploie jamais le laiton du meuble sur un fond de crème', () => {
    // P1 de l’audit : `.etoile--acquise` et `.etoiles-petites` peignaient les
    // étoiles — seul signal de progression — à 2,06:1, alors que
    // palette.test.ts affirme en test que ce couple est sous 3:1.
    const surCreme = [...CSS.matchAll(/\.(etoile--acquise|etoiles-petites|carte-ligne)[^}]*\}/g)];
    for (const bloc of surCreme) expect(bloc[0]).not.toMatch(/var\(--laiton\)/);
  });

  it('tient les contrastes qu’elle déclare', () => {
    expect(contraste('#7A5F12', '#F7EEDC')).toBeGreaterThanOrEqual(4.5);
    expect(contraste('#C9A227', '#241C18')).toBeGreaterThanOrEqual(4.5);
    expect(contraste('#3C6E8F', '#F7EEDC')).toBeGreaterThanOrEqual(4.5);
  });

  it('déclare un anneau de focus maison, et pas celui du navigateur', () => {
    expect(CSS).toMatch(/:focus-visible/);
    expect(CSS).toMatch(/outline:\s*2px solid var\(--laiton/);
  });

  it('pose touch-action: manipulation sur la racine, pas sur un seul élément', () => {
    expect(CSS).toMatch(/body,\s*#racine\s*\{[^}]*touch-action:\s*manipulation/);
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC sur `latin-ext` et sur `--laiton`.
- [ ] **Étape 3 : implémenter**
  Commande : `cd Tartopom && npm rm -w @tartopom/client @fontsource/work-sans && npm i -w @tartopom/client @fontsource-variable/fraunces @fontsource/instrument-sans`
  Puis dans `app.css` : quatre `@import` seulement (`bree-serif/latin-400`,
  `fraunces` variable latin, `instrument-sans/latin-400` et `latin-600`,
  `dm-mono/latin-500`), la nouvelle palette, `--plaque: 'Fraunces Variable'`,
  l'anneau de focus, `touch-action: manipulation` sur `body, #racine`.
  Dans `rendu/polices.ts`, mettre `POLICE_TEXTE` et ajouter `POLICE_PLAQUE`.
- [ ] **Étape 4 : vérifier**
  Commandes :
  `cd Tartopom && npm run test -w @tartopom/client -- app`
  puis `npm run build && ls -l packages/client/dist/assets/*.woff 2>&1`
  Attendu : tests verts ; `ls` rend `No such file or directory` — **plus un seul
  `.woff`**. Noter le nouveau poids : `du -sh packages/client/dist`.
- [ ] **Étape 5 : commit**
  `git commit -am "Passe au service du dimanche matin, et rend les 200 Kio de polices mortes"`

### Tâche 6.2 : le rhabillage des écrans gardés

**Fichiers :**
- Modifier : `packages/client/src/composants/Fin.tsx`, `Atelier.tsx`,
  `CarnetEcran.tsx`, `Reglages.tsx`, et `packages/client/src/app.css`
- Tests : un `.test.tsx` par écran, à créer

Structure **inchangée** : l'écran de fin est « la meilleure page du jeu »
(audit, § Fin de partie), l'atelier et le carnet sont une réussite. Seules les
classes et la palette changent. Ce sont pourtant les quatre écrans qui n'avaient
aucun test : chacun en gagne un qui vérifie ce que le joueur voit.

- [ ] **Étape 1 : écrire les quatre tests qui échouent**
  - `Fin.test.tsx` : les trois objectifs sont listés **même ratés**, avec leur
    avancement chiffré (« 3 gâteaux parfaits — 2 sur 3 ») ; les quatre chiffres
    du tableau ; les boutons `REJOUER · SUIVANT · L'ARCADE · PARTAGER` ;
    l'identifiant `TBP-011` ; les étoiles annoncées en texte.
  - `Atelier.test.tsx` : composer un gâteau produit un code de huit signes en
    deux groupes de quatre ; le code se relit en le collant ; un code faux
    affiche une phrase, pas un silence.
  - `CarnetEcran.test.tsx` : le nombre de recettes distinctes et celui des douze
    de la maison ; une fiche par recette trouvée.
  - `Reglages.test.tsx` : les cinq réglages (son, volume, libellés, calme,
    motifs) sont des commandes de 44 px, et basculer l'un d'eux appelle
    `majReglages` une fois.
- [ ] **Étape 2 : les lancer et vérifier qu'ils échouent**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- "Fin|Atelier|Carnet|Reglages"`
  Attendu : ÉCHEC — quatre fichiers rouges (les classes attendues n'existent pas
  encore, et l'atelier référence encore les pupitres supprimés).
- [ ] **Étape 3 : rhabiller**
  Remplacer les classes de v1 par celles de la nouvelle feuille, sans toucher à
  la structure JSX. Vérifier en particulier que `.etoile--acquise` et les
  étoiles de la carte des services emploient `var(--laiton-vitrine)` et non
  `var(--laiton)` — c'est le P1 mesuré à 2,06:1, sur 31 occurrences.
- [ ] **Étape 4 : lancer, vérifier que ça passe**
  Commande : `cd Tartopom && npm run test -w @tartopom/client -- "Fin|Atelier|Carnet|Reglages"`
  Attendu : quatre fichiers verts.
- [ ] **Étape 5 : commit**
  `git commit -am "Rhabille les quatre écrans gardés sans toucher à ce qui marchait"`

### Tâche 6.3 : `@tombp/arcade` adopté

Le paquet n'existe pas encore : le plan du hub le crée (palier 0 de la synthèse).
Ce plan **suppose son API telle que la synthèse la décrit** et la nomme
explicitement, pour que les deux plans convergent.

**Fichiers :** `packages/client/package.json`, `composants/Accueil.tsx`,
`composants/Fin.tsx`, `App.tsx`, suppression de `composants/LienHub.tsx`.

- [ ] **Étape 1 : le test**

```tsx
describe('le cadre commun de la collection', () => {
  it('ramène à la bonne cartouche du rack, et pas à la racine du hub', () => {
    render(<Accueil {...props} />);
    expect(screen.getByRole('link', { name: /arcade/i })).toHaveAttribute(
      'href',
      'https://arcade.tombp.fr/#TBP-011',
    );
  });

  it('partage le volume avec le hub par la même clé de stockage', () => {
    render(<Accueil {...props} />);
    // useVolume() écrit dans localStorage:tombp.volume
    expect(window.localStorage.getItem('tombp.volume')).not.toBeNull();
  });

  it('affiche l’identifiant TBP-011 sur l’accueil et sur l’écran de fin', () => { … });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter**
  Dépendance : `"@tombp/arcade": "file:../../../hub/packages/arcade"` dans
  `packages/client/package.json` (le chemin exact est celui que le plan du hub
  fixe ; **si le paquet n'existe pas encore au moment d'exécuter cette tâche,
  la sauter et la reprendre après le palier 0** — c'est la seule tâche du plan
  qui dépende d'un autre chantier).
  Remplacer `LienHub` par `<LienArcade id="TBP-011" />` ; le bouton de son du
  panneau de pause par `<BoutonSon />` ; le volume par `useVolume()` ;
  l'écran de fin par `<EcranFin verdict={…} chiffre={…} lignes={…}>` en
  gardant le contenu propre à Tartopom en enfants.
- [ ] **Étape 4 : vérifier** — vert, et `npm run check:catalogue` confirme que
  le lien de retour est bien dans le paquet livré.
- [ ] **Étape 5 : commit**
  `git commit -am "Adopte le cadre commun de la collection : lien, son, écran de fin"`

### Tâche 6.4 : les notes de conception rattrapent le code

**Fichiers :** `Tartopom/docs/conception/03-le-service-du-dimanche.md` (créer),
`Tartopom/docs/conception/00-arbitrages.md` (marquer ce qui est révoqué),
`Tartopom/README.md` (réécrire).

L'audit a trouvé trois dérives de documentation (« le README annonce 575 Kio
dont 430 de police ; la construction donne 616 dont 259 »). Cette tâche les
supprime à la racine : **chaque nombre du README vient d'une commande, et la
commande est écrite à côté**.

- [ ] **Étape 1** : écrire `03-le-service-du-dimanche.md` — les cinq lois, ce
  qui a été jeté et pourquoi, la table des paliers avec les mesures de la
  tâche 1.10, la liste des huit gestes.
- [ ] **Étape 2** : dans `00-arbitrages.md`, marquer d'un bandeau les
  arbitrages 5 (la cuisson), 8 (le guichet unique) et 14 (les leçons) comme
  **révoqués par v2**, avec un renvoi — on ne réécrit pas l'histoire, on dit
  quand elle a changé.
- [ ] **Étape 3** : réécrire le `README.md` : la nouvelle boucle, les cinq
  postes, les nombres mesurés, le tableau « ce qui n'est pas chargé » mis à jour.
- [ ] **Étape 4 : vérifier**
  Commande : `cd Tartopom && npm run build && du -sk packages/client/dist && grep -n "Kio" README.md`
  Attendu : le nombre du README est celui de la commande, à l'unité près.
- [ ] **Étape 5 : commit**
  `git commit -am "Remet les notes de conception d'accord avec le jeu qu'elles décrivent"`

---

## Partie 7 — la répétition

Trois tâches. Trente secondes, tapis à l'arrêt, un client, une flèche qui
désigne le bouton à presser, et qui recommence quand on se trompe. Obligatoire
la première fois, un bouton ensuite. C'est ce qui remplace les 1 122 mots
d'aide.

### Tâche 7.1 : le scénario, pur et testable

**Fichiers :** créer `packages/client/src/repetition.ts` (+ `repetition.test.ts`).

Le scénario est une **donnée**, pas du code d'écran : une liste d'étapes, chacune
avec sa consigne, le geste attendu, et l'état de tapis dans lequel la poser.
C'est ce qui le rend testable sans navigateur, et modifiable sans toucher au
composant.

- [ ] **Étape 1 : le test**

```ts
describe('la répétition', () => {
  it('tient en cinq étapes et une trentaine de secondes', () => {
    expect(ETAPES).toHaveLength(5);
    expect(ETAPES.reduce((s, e) => s + e.secondes, 0)).toBeLessThanOrEqual(35);
  });

  it('enseigne dans l’ordre du tapis : le moule, la pâte, le four, puis la règle', () => {
    expect(ETAPES.map((e) => e.poste)).toEqual(['moule', 'pate', 'four', 'moule', null]);
  });

  it('désigne un bouton qui existe vraiment dans la vue de son état', () => {
    // Une flèche qui pointe un bouton absent est pire qu’aucune flèche.
    for (const etape of ETAPES) {
      const v = vue({ partie: etape.etat(), vitrine: [], verdict: null, etroit: false });
      if (!etape.cle) continue;
      const toutes = v.pupitre.flatMap((g) => g.boutons.map((b) => b.cle));
      expect(toutes, etape.titre).toContain(etape.cle);
    }
  });

  it('accepte le geste juste et refuse tous les autres', () => {
    const etape = ETAPES[1]!;
    expect(etape.reussi(apresAvoirVerse('chocolat'))).toBe(true);
    expect(etape.reussi(apresAvoirVerse('vanille'))).toBe(false);
  });

  it('recommence l’étape ratée au lieu de passer à la suivante', () => {
    let e = demarrer();
    e = avancerRepetition(e, geste('mauvais'));
    expect(e.etape).toBe(0);
    expect(e.essais).toBe(2);
  });

  it('enseigne la règle du jeu à la quatrième étape, avec deux moules', () => {
    // « Vous n’avez pas glacé ce gâteau-là : vous avez réglé le poste. »
    // C’est la seule chose que la répétition doive vraiment transmettre, et
    // elle ne se transmet qu’avec deux moules sur le tapis.
    expect(ETAPES[3]!.etat().chaine.pieces.length).toBe(2);
  });
});
```

- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — cinq étapes :
  1. **Le moule** — un moule attend dans sa fenêtre, le tapis est arrêté. « Il
     veut un cœur. Tournez la molette. »
  2. **La pâte** — le moule est sous le bec. « Un appui, un étage. Il en veut
     deux, au chocolat. »
  3. **Le four** — l'arc tourne au ralenti. « Défournez quand l'aiguille est
     dans le doré. »
  4. **La règle** — deux moules, l'un veut un rond, l'autre un cœur. « La
     molette appartient à la machine : réglez-la pour celui qui arrive
     d'abord. » C'est l'étape qui compte.
  5. **Le service** — le tapis repart à vitesse réelle pour un gâteau complet,
     sans consigne.
  Le tapis avance seulement quand l'étape le demande (`etape.tapisAvance`).
- [ ] **Étape 4 : vérifier** — `Tests  6 passed`.
- [ ] **Étape 5 : commit**
  `git commit -am "Écrit la répétition comme une donnée, pour qu'elle se teste"`

### Tâche 7.2 : l'écran de répétition

**Fichiers :** créer `composants/Repetition.tsx` (+ test).

- [ ] **Étape 1 : le test** — la consigne est visible ; **une** flèche désigne
  le bouton attendu (`aria-describedby` pointe la consigne, et le bouton porte
  `data-designe`) ; un geste faux fait réapparaître la consigne et ne fait pas
  avancer ; la cinquième étape finit sur « Vous savez jouer » et deux boutons,
  *Prendre le service 1* et *Recommencer la répétition*.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — la flèche est un élément DOM ancré au bouton,
  jamais un dessin de canvas : elle doit rester sur le bouton quand la mise en
  page change. En mode calme, elle ne pulse pas.
- [ ] **Étape 4 : vérifier** — vert.
- [ ] **Étape 5 : commit**
  `git commit -am "Ouvre la répétition : trente secondes valent mieux que 1 122 mots"`

### Tâche 7.3 : la répétition remplace l'écran d'aide

**Fichiers :** `composants/Accueil.tsx`, `App.tsx`, `ecrans.ts`,
`engine/carnet.ts` (le drapeau « répétition faite », déjà porté par `appris`).

- [ ] **Étape 1 : le test** — au tout premier lancement (carnet vide), cliquer
  sur *Le service* mène à `#/repetition` et non à `#/service/1` ; une fois la
  répétition faite, le même clic mène au service ; un bouton *Revoir la
  répétition* reste sur l'accueil ; l'adresse `#/regles` n'existe plus et
  retombe sur l'accueil sans bruit.
- [ ] **Étape 2 : le lancer** — ÉCHEC.
- [ ] **Étape 3 : implémenter** — `retenirLecon(carnet, 'repetition')` marque la
  répétition faite ; aucune autre leçon n'existe plus.
- [ ] **Étape 4 : vérifier** — vert, et
  `grep -rn "Comment on joue" packages/client/src` ne rend rien.
- [ ] **Étape 5 : commit**
  `git commit -am "Fait passer par la répétition au premier lancement"`

---

## Partie 8 — la vérification finale

Sept tâches. Rien n'est poussé avant que la huitième ne soit verte.

### Tâche 8.1 : `npm run check` de bout en bout

- [ ] **Étape 1** : `cd Tartopom && npm run check`
  Attendu, dans l'ordre : `typecheck` sans erreur ; `Moteur pur : ni navigateur,
  ni hasard non semé, ni horloge.` ; `12 familles de cibles vérifiées : toutes à
  44 px ou plus.` ; les deux paquets de tests verts ; le build ; `Paquet livré :
  … Kio, … fichiers, aucune image, aucun son, aucune requête extérieure.`
- [ ] **Étape 2** : noter les nombres — tests moteur ____, tests client ____,
  poids du paquet ____ Kio. Le poids doit être **inférieur à 420 Kio** (616 en
  v1, dont 219 de polices mortes).
- [ ] **Étape 3** : si un contrôle échoue, le réparer **avant** de continuer, et
  commiter la réparation séparément.
- [ ] **Étape 4 : commit** (s'il y a eu réparation)
  `git commit -am "Remet <le contrôle> au vert avant la vérification finale"`

### Tâche 8.2 : l'automate qui joue les dix services

**Fichiers :** créer `Tartopom/scripts/jouer-les-dix.mjs`.

C'est le contrôle que la conception réclame : « un automate qui joue les dix
services en Playwright, sur `vite preview`, et qui échoue si un service ne rend
pas trois étoiles à information parfaite ou dure hors de la cible ».
Il **complète** la simulation moteur de la tâche 1.10 sans la remplacer : la
simulation prouve que le jeu est gagnable, l'automate prouve que **l'écran** le
laisse gagner. C'est exactement l'écart qui a rendu v1 injouable avec un moteur
parfait.

- [ ] **Étape 1 : écrire l'automate**
  Il sème le carnet (`localStorage['tartopom.carnet.v2']` avec trois étoiles aux
  neuf premiers services) par `page.addInitScript` **avant** de naviguer, lit
  l'état du jeu par un point d'accroche que `Service.tsx` expose en
  développement (`window.__tartopom = { vue, partie }`), applique la stratégie de
  `simulation.ts`, et clique **sur les vrais boutons du DOM** — pas de raccourci
  clavier, pas d'appel direct : c'est le chemin du joueur qu'on teste.
- [ ] **Étape 2 : le lancer**
  Commande :

```
cd Tartopom && npm run build && (npx vite preview --port 5199 &) && sleep 3 \
  && node scripts/jouer-les-dix.mjs http://localhost:5199
```

  Attendu : dix lignes de la forme
  `S1  ★★★  102,4 s  6 livrés  6 parfaits  0 fâchés` et, en queue,
  `Dix services joués : trois étoiles partout, durées entre 92 et 168 s.`
  Sortie 1 dès qu'un service sort de [90 s, 180 s] ou rend moins de trois étoiles.
- [ ] **Étape 3 : régler ce qui dépasse**
  Si l'automate obtient moins que la simulation, **c'est l'écran qui est en
  cause**, pas le barème : chercher le bouton qui n'était pas vivant au bon
  moment, ou la valeur que la vue n'avait pas rafraîchie. Corriger, retester,
  commiter la correction séparément.
- [ ] **Étape 4 : inscrire dans `npm run check`**
  Ajouter `"check:jeu": "node scripts/jouer-les-dix.mjs http://localhost:5199"`
  au `package.json` et le documenter dans le README. **Ne pas l'ajouter à
  `check`** : il demande un serveur, et un contrôle qui exige un serveur cassé
  fait échouer les autres pour rien.
- [ ] **Étape 5 : commit**
  `git commit -am "Fait jouer les dix services par un automate, sur les vrais boutons"`

### Tâche 8.3 : l'audit mobile, avec l'état semé

- [ ] **Étape 1** : sur le service 1, l'écran par défaut

```
cd "Mini games" && node scripts/audit-mobile.mjs http://localhost:5199 \
  --clic "Prendre le service 1"
```

- [ ] **Étape 2** : sur le service 10, **avec le carnet semé**
  La leçon de `GAMES.md` : « un service tardif est verrouillé quand le carnet est
  vide, la page redirige, et l'outil passait au vert sur douze boutons de menu en
  croyant en mesurer vingt-trois ». Écrire un petit `scripts/semer.mjs` à côté
  de l'audit, ou passer par un paramètre d'adresse
  `#/service/10?semer=1` que `App.tsx` n'accepte **qu'en développement**.
  Commande :

```
cd "Mini games" && node scripts/audit-mobile.mjs "http://localhost:5199/#/service/10?semer=1"
```

  Attendu : les huit points verts aux trois formats (390×844, 360×800,
  820×1180). En particulier :
  - point 1 : `scrollWidth === innerWidth` ;
  - point 2 : **zéro** cible sous 44 px — mesurer et recopier le nombre de
    cibles trouvées (v1 : 23 au service 9) ;
  - point 3 : rien ne se chevauche — c'est le point qui a trouvé, en v1, le
    bouton de son posé sur le compteur de latence ;
  - point 8 : aucun rectangle ne sort de l'écran.
- [ ] **Étape 3** : le geste principal, à la main
  Les points 4 et 5 ne s'automatisent pas. Sur un vrai téléphone ou sur un
  moteur tactile : presser un bouton d'action pendant une échéance, vérifier que
  `window.scrollY === 0` après, et qu'un double-tap sur le pupitre n'agrandit
  pas la page (`touch-action: manipulation`, tâche 6.1).
- [ ] **Étape 4** : réparer, retester.
- [ ] **Étape 5 : commit**
  `git commit -am "Passe l'audit tactile aux trois formats, carnet semé"`

### Tâche 8.4 : les captures, aux trois formats

- [ ] **Étape 1** : écrire `Tartopom/scripts/captures.mjs` — pour chaque écran
  (accueil, carte des services, répétition, service 1, service 10, verdict de
  livraison, fin de service, atelier, carnet) et chaque format (390×844,
  820×1180, 1280×800), une capture dans
  `scratchpad/captures/<ecran>-<format>.png`.
- [ ] **Étape 2** : lancer, puis **les regarder une par une**. Ce que l'on
  cherche : un libellé rogné, une carte qui déborde, une zone peinte qui ne
  tombe pas sous son poste, un contraste qui a échappé au test.
- [ ] **Étape 3** : réparer ce que l'œil trouve et que le test n'a pas vu, et
  **ajouter le test manquant** — c'est la discipline qui a manqué à v1.
- [ ] **Étape 4 : commit**
  `git commit -am "Regarde les vingt-sept écrans, et répare ce que les tests ne voyaient pas"`

### Tâche 8.5 : la vérification à froid — le procès-verbal de l'enfant de huit ans

L'audit de v1 s'ouvre sur ce procès-verbal, et c'est lui qui a tout décidé. On
le refait, à l'identique, sur v2.

- [ ] **Étape 1** : 1280×800, carnet vide, aucune règle lue. Cliquer sur le
  bouton principal, et **noter minute par minute** ce qu'on comprend, avec des
  captures à t = 0, 3, 5, 12, 25, 60 s.
- [ ] **Étape 2** : répondre par écrit à ces quatre questions, dans
  `docs/conception/03-le-service-du-dimanche.md` :
  1. **Y a-t-il quelque chose de cliquable dans les trois premières secondes ?**
     (v1 : non.)
  2. **Sait-on ce qu'on a raté, la première fois qu'on rate ?** (v1 : non — une
     seule phrase, « Ce n'est pas ce que j'avais commandé ».)
  3. **A-t-on vu deux moules sur le tapis dans la première minute ?** (v1 : non,
     et il fallait dix-huit minutes.)
  4. **Combien de fois a-t-on dû lever les yeux du pupitre vers le tapis pour
     comparer ?** (v1 : à chaque critère, et la référence bougeait.)
- [ ] **Étape 3** : si une réponse est mauvaise, **le plan n'est pas fini** :
  ouvrir une tâche de correction, la faire, et refaire le procès-verbal.
- [ ] **Étape 4 : commit**
  `git commit -am "Refait le procès-verbal de l'enfant de huit ans sur v2"`

### Tâche 8.6 : la fusion et le push

- [ ] **Étape 1** : `cd Tartopom && npm run check` une dernière fois — vert.
- [ ] **Étape 2** : `git switch main && git merge --no-ff v2` avec un message
  de fusion qui raconte la refonte (le modèle : le commit
  « Donne une vitrine au jeu, et un verdict à chaque gâteau », `git log e93cee3`).
- [ ] **Étape 3** : `git push origin main`
- [ ] **Étape 4** : attendre le déploiement Vercel, puis vérifier **en ligne** :

```
curl -sI https://tartopom.tombp.fr | head -1
cd "Mini games" && node scripts/audit-mobile.mjs https://tartopom.tombp.fr --clic "Le service"
```

  Attendu : `HTTP/2 200`, et l'audit vert. Prendre **une** capture de l'adresse
  publique. Si Vercel ne déploie pas dans les dix minutes alors que le commit
  est sur GitHub, un commit vide suffit à réveiller l'intégration (c'est déjà
  arrivé : `git log e90e826`).
  **La leçon `verifier-en-ligne` :** deux jeux de la collection étaient noirs en
  production sans que rien ne le dise. Une capture de l'adresse publique, pas de
  `localhost`.
- [ ] **Étape 5** : si l'écran en ligne diffère du local, ne pas conclure — lire
  la console du navigateur sur l'adresse publique avant de toucher au code.

### Tâche 8.7 : `GAMES.md` et la cartouche du hub

**Fichiers :** `Mini games/GAMES.md`, `hub/src/data/games.ts:288-313`.

- [ ] **Étape 1** : dans `GAMES.md`, ajouter une section « **Tartopom v2** » à la
  suite des trois passes existantes : la boucle à cinq postes, les deux moules
  dès la première minute, la file fixe, le verdict qui dit pourquoi, la
  répétition. Et **les deux leçons transférables** de cette refonte :
  1. *La traduction état → affichage se teste comme un moteur.* Un module pur
     `vue.ts` entre l'état et l'écran, et les assertions y deviennent
     lisibles — « au tick 312, le bouton chocolat est vivant et porte l'échéance
     1,4 s ». C'est la généralisation de `signature-de-rerendu` que la
     collection attendait.
  2. *Un empilement de correctifs n'est pas une conception.* v1 avait ajouté
     cinq canaux d'information (cases, remèdes, file d'avance, arc, plaques)
     pour compenser une comparaison qu'elle avait elle-même rendue impossible.
     Chacun était bien motivé ; c'est l'empilement qui tuait. La correction n'a
     pas été un sixième canal, mais la suppression de la cause.
- [ ] **Étape 2** : dans `hub/src/data/games.ts`, réécrire `blurb` (il décrit la
  boucle de v1, sept postes compris) et corriger les `stats` si le rythme mesuré
  les dément. **Vérifier la `palette`** : la synthèse dit que trois cartouches
  mentent sur la palette de leur jeu. Celle de Tartopom (`base: '#ef8fb4'`,
  rose fraise) doit être confrontée à la nouvelle identité — noyer `#241C18`,
  crème `#F7EEDC`, faïence `#3C6E8F` — et mise d'accord si elle ment.
- [ ] **Étape 3** : `subtitle` devient `'Pâtisserie à la chaîne · 10 services'`
  → à revoir seulement si la boucle a changé de nom.
- [ ] **Étape 4** : commiter dans les deux dépôts et pousser.
  `git commit -am "Note ce que la refonte de Tartopom a appris à la collection"`
- [ ] **Étape 5** : vérifier le hub en ligne — la cartouche s'ouvre, le lien
  `#TBP-011` rouvre bien sur elle.

---

## Récapitulatif des tâches

| Partie | Tâches | Ce qu'elle livre |
|---|---|---|
| 1 — le moteur v2 | 12 | Cinq postes, deux molettes, une fenêtre sur le moule, dix paliers réécrits, le rythme mesuré |
| 2 — la vue pure | 4 | `vue.ts` et son socle de test : la traduction état → affichage devient une assertion |
| 3 — les écrans DOM | 8 | La file fixe, le pupitre à échéances, le verdict, l'écran de service, l'accueil, la carte des services, la voix du canvas |
| 4 — le canvas | 6 | `scene.ts` éclaté en cinq modules, zones peintes à leur vraie largeur, vitrine |
| 5 — les gestes et le son | 9 | Les huit gestes signature, un par tâche, plus quatre bruits |
| 6 — l'identité | 4 | Palette, Fraunces, `latin` seul, rhabillage, `@tombp/arcade`, notes de conception |
| 7 — la répétition | 3 | Trente secondes qui remplacent 1 122 mots |
| 8 — la vérification | 7 | `check`, l'automate des dix services, l'audit mobile semé, les captures, le procès-verbal, le push, `GAMES.md` |
| **Total** | **53** | |

---

## Ce que ce plan ne fait pas

**Il ne garde pas les codes de v1.** La suppression de la garniture et de la
finition change le codage d'un gâteau ; les codes déjà partagés ne décrivent
plus rien. La conception l'assume explicitement (« le jeu n'a pas encore de
public à qui les codes manqueraient ») et le carnet repart de zéro (tâche 1.11).
Il n'y a **pas** de couche de compatibilité : elle coûterait un champ de version
dans un codage dont la marge est précisément ce qu'on cherche à protéger.

**Il ne garde pas la carte qui se retourne** (`memoire`, le service 10 de v1).
La conception donne au dixième service « vitesse, quota » et pas la mémoire, et
une carte qui se retourne contredirait la loi 1 : la commande ne bouge jamais.
C'est une fonctionnalité supprimée — voir « Questions pour Tom », point 2.

**Il ne touche pas au dessin des gâteaux.** `formes.ts` et `rendu/gateau.ts`
sont le meilleur travail du projet et restent fermés. En particulier, le plan
**ne corrige pas** le P3 « rond et carré ne se distinguent que par 16 % de rayon
aux flancs » : il le contourne en ne les mettant jamais ensemble avant le
service 4 (tâche 1.5). Corriger la superellipse serait un autre chantier, et il
risquerait tout le reste du dessin.

**Il ne réduit pas le catalogue du moteur.** `FORMES`, `PARFUMS` et `DECORS`
gardent leurs huit entrées : elles servent à l'atelier, au carnet et au codage,
et les rogner invaliderait la marge du code sans rien gagner. Ce sont les
**paliers** qui n'en ouvrent jamais plus de quatre.

**Il ne crée pas `@tombp/arcade`.** C'est le palier 0 de la synthèse, et le plan
du hub s'en charge. La tâche 6.3 est la seule du plan qui dépende d'un autre
chantier, et elle se saute proprement si le paquet n'est pas encore là.

**Il ne fait pas de multijoueur, de classement ni de sauvegarde en ligne.**
Rien dans la conception ne les demande, et le jeu n'a pas de serveur — c'est ce
qui lui permet de tenir dans huit caractères passés de main en main.

**Il ne mesure pas la performance du rendu.** v1 tenait 119 images/s avec trois
moules et une pire image à 16,6 ms ; v2 dessine moins (la carte et le pupitre
sortent du canvas) et ne devrait pas régresser. Si une saccade apparaît, c'est un
chantier à ouvrir, pas une tâche à improviser ici.

---

## Questions pour Tom

Ces six points sont des choix que ce plan n'a pas le droit de faire seul : ils
suppriment une fonctionnalité, changent une règle, ou tranchent entre deux
directions. Les trois premiers reprennent le « Ce qui reste à trancher » de la
conception ; les trois suivants sont apparus en écrivant le plan.

**1. Le tapis piloté ou automatique.** La conception retient l'automatique (v1),
et le plan l'implémente. Mais Comfy Cakes laisse le joueur avancer et reculer le
tapis, et c'est ce qui le rend jouable par un enfant sans pression. Le compromis
proposé par la conception — « une option *tapis à la main* pour le mode
répétition » — est **déjà dans le plan** (tâche 7.1 : le tapis n'avance que
quand l'étape le demande). Faut-il aller plus loin et l'offrir aussi dans les
deux ou trois premiers services ?

**2. La carte qui se retournait au dixième service.** Le plan la supprime
(`memoire`, `carteVisible`) parce qu'une carte fixe ne peut pas se retourner
sans démentir la loi 1. Le dixième service perd donc sa seule difficulté qui ne
se règle pas avec des doigts plus rapides. Trois options :
   a. la supprimer, comme le plan le fait — le dixième service n'est plus qu'un
      neuvième plus rapide ;
   b. la remplacer par autre chose du même ordre : les lignes de critère de la
      carte s'effacent une par une passé la mi-tapis, le dessin restant ;
   c. la garder telle quelle, en contredisant la loi 1.
   Le plan retient (a) faute d'instruction ; (b) est écrivable en une tâche.

**3. Le nombre de bougies.** Trois vies par service (v1 et Purble Place), gardées
par le plan, plus la patience comme avertissement et non comme sanction. La
patience est calculée (`1 - x`) et affichée, mais **elle ne fait rien**. Faut-il
qu'elle finisse par coûter quelque chose, ou reste-t-elle décorative ?

**4. Les douze recettes réécrites.** Le catalogue par service tombe à quatre
formes et quatre parfums (loi 3), ce qui rend six recettes de v1 infabriquables :
le trèfle, la fleur, le citron, la myrtille, l'abricot, la framboise et le
caramel n'apparaissent plus. La tâche 1.9 les réécrit dans le catalogue du
service 10, et **trois changent de nom** : « Le Caramel du fond » devient « Le
Nature », « Le Trèfle à quatre » devient « Le Quatre-heures », « Le
Mont-Noisette » devient « Le Mont-Pistache ». Ce sont des choix d'écriture, pas
de code. Les valider, ou les réécrire — le plan exécute ce qui sera décidé.

**5. Le service 6 monte deux leviers à la fois.** La table de la conception fait
passer les glaçages de 2 à 3 **et** les moules simultanés de 2 à 3 au même
service, alors que sa colonne « ce qui est nouveau » n'annonce que « trois
moules ». Le plan suit la table (elle fait autorité) et le test « pas plus de
deux nouveautés » tolère l'écart. Faut-il plutôt garder 2 glaçages au service 6
et passer à 3 au service 7 ? Ce serait plus fidèle à la règle « un seul levier
à la fois », au prix d'un service 7 qui en monterait alors trois.

**6. Le moule suit la molette, puis se verrouille.** La conception demande « une
fenêtre sur le moule comme sur les autres » sans dire par quel mécanisme. Le
plan choisit le plus lisible : tant que le moule n'a pas franchi le poste, sa
forme **est** celle qu'affiche la molette, et on la voit changer sur le tapis
quand on tourne ; au franchissement, elle se verrouille avec un clac. C'est la
loi 2 appliquée au seul poste qui n'y obéissait pas. L'alternative — un moule
neutre qui prend sa forme au passage, comme un emporte-pièce — est plus fidèle à
la métaphore mécanique mais montre un objet sans forme pendant trois secondes.
Le plan retient le suivi ; confirmer.
