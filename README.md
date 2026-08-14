# TOMBP INTERACTIVE — Disc Select

Le hub qui envoie vers les mini-jeux. Un écran de sélection de disque quelque
part entre *Ridge Racer Type 4*, *Gran Turismo 2* et un fond d'écran de 2007.

**En ligne :** https://arcade.tombp.fr

## Le parti pris

- **Rétro 32 bits** — boot screen « licencié par », boîtiers CD en 3D qu'on
  fait défiler, sol quadrillé qui file vers l'horizon, scanlines, grain, et un
  micro-tremblement de vertex sur le rack.
- **Frutiger Aero** — ciel aqua, soleil bas, collines vertes, bulles de savon,
  panneaux de verre dépoli, boutons gélifiés avec reflet qui balaie.
- **Zéro image** — jaquettes, décor, logo et favicon sont dessinés en SVG ou en
  CSS. Le seul poids réel du bundle, ce sont les polices.
- **Zéro fichier son** — les bips de menu sont synthétisés à la volée en
  WebAudio (`src/lib/audio.ts`).

Typographie : Michroma (titres), Barlow Condensed (texte), Share Tech Mono
(HUD et chiffres).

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
  App.tsx                  état du rack, clavier, molette, glisser, lancement
  data/games.ts            LA source de vérité : la liste des jeux
  components/
    BootSequence.tsx       l'écran de démarrage
    Background.tsx         ciel, sol, bulles, grain
    Cartridge.tsx          un boîtier CD en CSS 3D (face, tranches, dos, reflet)
    CoverArt.tsx           les jaquettes, dessinées en SVG
    InfoPanel.tsx          la fiche technique du disque sélectionné
  lib/audio.ts             les bips de menu, synthétisés
  styles.css               toute la direction artistique
```

Le mouvement lourd est désactivé sous `prefers-reduced-motion`.
