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

**Vague 1, lancée le 8 septembre 2026 et mise en pause le même jour.** Le
périmètre de cette vague pour ce dépôt : le plan en entier (parties A à D), sauf la réécriture d'historique de Rythmotom (tâche A2) et la publication npm, qui restent à Tom.

**Commits terminés dans cette vague** (chacun est une tâche du plan, testée) :

- `6ab8292` Fait du catalogue la source unique, et la garde par des tests
- `22fa913` Pose le socle de test de rendu, une fois pour les onze jeux
- `826c08e` Ouvre le paquet qui portera le cadre commun des onze jeux

**Travail en cours au moment de la pause**, non commité, laissé tel quel sur le
disque de Tom (`git status` au moment de la pause) :

```
    ?? packages/arcade/src/volume.test.ts
```


## Reprendre

1. Lire `plan.md`, repérer la première tâche dont le commit n'est pas dans la
   liste ci-dessus (les messages de commit nomment ce qu'ils font).
2. Regarder le travail en cours : s'il correspond à cette tâche, le terminer
   (test, typecheck, commit) ; sinon le mettre de côté.
3. Continuer tâche par tâche, avec `superpowers:executing-plans` : le test
   d'abord, un commit par tâche, `npm run check` toutes les cinq tâches, push
   à la fin.
4. Les parties qui adoptent `@tombp/arcade` attendent que le paquet soit
   publié (voir `synthese-collection.md` et `decisions.md`).
