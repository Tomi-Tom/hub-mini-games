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
- **Zéro fichier pour les bruitages** : les bips de menu sont synthétisés à la
  volée en WebAudio (`src/lib/audio.ts`). La musique de fond, elle, est un vrai
  fichier — voir plus bas.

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

## La musique

**« Midnight Drive »**, de **congusbongus** — synthwave écrit au tracker
(MilkyTracker).

- Page : <https://opengameart.org/content/midnight-drive>
- Licence : **CC0 1.0**, domaine public
  (<http://creativecommons.org/publicdomain/zero/1.0/>).
  Aucun crédit n'est exigé ; celui-ci est de la politesse, pas une obligation.

Le morceau original dure 3 min 24 et pèse 3,4 Mo. Le hub n'en sert qu'une
**boucle de 71,84 s**, découpée au sample près : la musique se répète exactement
toutes les 3 168 000 trames à 44,1 kHz, et le point de coupe a été choisi là où
la fin de boucle enchaîne le plus proprement sur son début. Deux encodages :

| Fichier | Format | Poids | Pour qui |
|---|---|---|---|
| `public/midnight-drive.opus` | Ogg/Opus 56 kbit/s | 531 Ko | tout le monde ou presque |
| `public/midnight-drive.m4a` | AAC-LC 80 kbit/s | 719 Ko | Safari < 17.5, qui ignore l'Opus en Ogg |

Un seul des deux est téléchargé, choisi par `canPlayType`. Le téléchargement part
**à l'inactivité**, jamais au chargement : le rack s'affiche d'abord. Et rien ne
sonne avant un geste de l'utilisateur.

Pour refaire la découpe depuis l'original :

```bash
ffmpeg -i midnight_drive.ogg \
  -af "aresample=44100,atrim=start_sample=2052976:end_sample=5238616,asetpts=N/SR/TB,volume=-1.5dB" \
  -ac 2 -ar 44100 boucle.wav
ffmpeg -i boucle.wav -c:a libopus -b:a 56k -vbr on -application audio midnight-drive.opus
ffmpeg -i boucle.wav -c:a aac_at -b:a 80k -movflags +faststart midnight-drive.m4a
```

Les 0,4 s au-delà de la boucle ne sont pas une erreur : les décodeurs Opus et
AAC rognent quelques millisecondes, et sans cette marge le bouclage mordrait sur
la fin du fichier. La longueur exacte est imposée par `loopEnd`, jamais déduite
de `buffer.duration` (voir `src/audio/piste.ts`).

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
| `M` | couper les bruitages |

La musique se règle à la barre en haut à droite : `Tab` pour l'atteindre, `←` `→`
sur le curseur, `Espace` sur le bouton pour couper. Elle démarre bas (35 %),
retient son réglage d'une visite à l'autre, et se tait quand l'onglet passe
derrière.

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
    VolumeBar.tsx          le réglage du son, en haut à droite
  audio/
    moteur.ts              contexte, chaîne maître, volume retenu, mise en veille
    piste.ts               la musique : choix du format, chargement, bouclage
  lib/audio.ts             les bips de menu, synthétisés
  styles.css               toute la direction artistique
```

Le mouvement lourd est désactivé sous `prefers-reduced-motion`.
