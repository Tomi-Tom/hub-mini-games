# TOMBP INTERACTIVE — Disc Select

Le hub qui envoie vers les mini-jeux. Un écran de sélection de disque quelque
part entre *Ridge Racer Type 4*, *Gran Turismo 2* et un fond d'écran de 2007.

**En ligne :** https://arcade.tombp.fr

## Le parti pris

- **Rétro 32 bits** : écran d'accueil de borne d'arcade, boot « licencié par »,
  cartouches en 3D qu'on fait défiler, sol quadrillé qui file vers l'horizon,
  scanlines, balayage, grain, coins bombés du tube et micro-tremblement de
  sommets sur le rack.
- **Frutiger Aero** : ciel aqua, soleil bas et ses rayons, collines vertes,
  bulles de savon irisées, panneaux de verre dépoli, boutons gélifiés avec
  reflet qui balaie.
- **Zéro image** : cartouches, étiquettes, décor, logo et favicon sont dessinés
  en SVG ou en CSS. Le seul poids réel du bundle, ce sont les polices.
- **Zéro fichier son** : les bips de menu sont synthétisés à la volée en
  WebAudio (`src/lib/audio.ts`).

Typographie : Michroma (titres), Barlow Condensed (texte), Share Tech Mono
(HUD et chiffres).

## Les trois moments

1. **L'accueil.** Une borne laissée allumée, titre en chrome et « appuyez sur
   start » qui clignote. Son vrai rôle est de récupérer le premier clic : sans
   geste de l'utilisateur, aucun navigateur n'autorise le son.
2. **Le démarrage.** Le losange se dessine, la mention légale s'écrit, le tube
   flashe. Skippable, évidemment.
3. **Le lancement.** La cartouche se redresse face caméra, vise, puis s'enfonce
   dans le lecteur qui monte du bas de l'écran. Le connecteur claque, l'écran
   encaisse, et le tube s'éteint en s'écrasant sur une ligne puis un point avant
   de basculer sur le jeu.

La distance d'insertion est mesurée à l'exécution entre la cartouche et la
fente, puis passée au CSS via `--plug-dist` : l'animation tombe juste quelle
que soit la taille de l'écran.

## Commandes

```bash
npm install
npm run dev        # http://localhost:5180
npm run build      # typecheck + bundle dans dist/
npm run preview
```

## Ajouter un jeu

Tout part de `src/data/games.ts` — un tableau d'objets `Game`. Voir la
procédure complète dans [`../GAMES.md`](../GAMES.md).

## Raccourcis

| Touche | Effet |
|---|---|
| `←` `→` | changer de disque (aussi : molette, glisser, clic sur un boîtier) |
| `Entrée` / `Espace` | lancer le disque sélectionné |
| `M` | couper le son |

## Structure

```
src/
  App.tsx                  phases, clavier, molette, glisser, lancement
  data/games.ts            LA source de vérité : la liste des jeux
  components/
    AttractScreen.tsx      l'écran d'accueil, qui débloque le son
    BootSequence.tsx       l'écran de démarrage
    Background.tsx         ciel, rayons, sol, bulles, couche cathodique
    Cartridge.tsx          une cartouche en CSS 3D (coque, tranches, biseau)
    CoverArt.tsx           les étiquettes, dessinées en SVG
    InfoPanel.tsx          la fiche technique de la cartouche sélectionnée
  lib/audio.ts             les bips de menu, synthétisés
  styles.css               toute la direction artistique
```

Le mouvement lourd est désactivé sous `prefers-reduced-motion`.
