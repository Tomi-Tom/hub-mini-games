export type GameStatus = 'live' | 'wip' | 'locked'

export interface Game {
  /** Identifiant court, sert aussi de "numéro de disque" */
  id: string
  /** Titre affiché sur la tranche et la jaquette */
  title: string
  /** Sous-titre type édition / baseline */
  subtitle: string
  /** Genre affiché dans le HUD */
  genre: string
  /** Nombre de joueurs */
  players: string
  /** Année de sortie (ou prévue) */
  year: string
  /** Où ça vit. null tant que le jeu n'est pas jouable */
  url: string | null
  /** Repo GitHub, affiché en petit dans le HUD */
  repo: string | null
  status: GameStatus
  /** Pitch court, façon dos de boîte */
  blurb: string
  /** Barres de stats du HUD, 0-100, façon fiche technique de bagnole */
  stats: { label: string; value: number }[]
  /**
   * Palette du jeu. `base` teinte l'illustration de l'étiquette, `shell` le
   * plastique de la cartouche. Les deux sont dissociés pour pouvoir donner à
   * une cartouche une coque qui contraste avec son artwork ; sans `shell`, la
   * coque reprend `base`.
   */
  palette: { ink: string; base: string; glow: string; accent: string; shell?: string }
  /** Motif de l'étiquette (dessin SVG procédural) */
  art: 'belote' | 'gear' | 'grid' | 'orb' | 'bolt' | 'none'
}

export const GAMES: Game[] = [
  {
    id: 'TBP-001',
    title: 'BELOTOM',
    subtitle: 'Belote en ligne · Édition Contrée',
    genre: 'CARTES / TEMPS RÉEL',
    players: '4 JOUEURS · 2 ÉQUIPES',
    year: '2026',
    url: 'https://belotom.vercel.app',
    repo: 'Tomi-Tom/Belotom',
    status: 'live',
    blurb:
      'Quatre joueurs, deux équipes, un tapis vert. Annonces, atouts, belote et rebelote. La vraie, celle qui finit en engueulade de fin de repas.',
    stats: [
      { label: 'VITESSE', value: 62 },
      { label: 'TACTIQUE', value: 94 },
      { label: 'CHAOS', value: 71 },
      { label: 'AMITIÉ', value: 18 },
    ],
    // Coque bordeaux comme le dos des cartes, étiquette verte comme le tapis :
    // sans ça la cartouche se noyait dans la plaine verte du décor.
    palette: { ink: '#04211a', base: '#0d8f5f', glow: '#8bffc8', accent: '#ffd54a', shell: '#8c2233' },
    art: 'belote',
  },
  {
    id: 'TBP-002',
    title: 'WOLFENSTOM 3D',
    subtitle: 'FPS steampunk · 30 niveaux',
    genre: 'FPS / ROGUELITE',
    players: '1 JOUEUR',
    year: '2026',
    url: 'https://wolfenstom.tombp.fr',
    repo: 'Tomi-Tom/Wolfenstom',
    status: 'live',
    blurb:
      'Trente étages de forteresse mécanique à descendre, trois armes, des automates qui ne voient que devant eux mais que le bruit des tirs réveille. Tout est cuivre, vapeur et engrenages, et rien de tout ça n’est un fichier image.',
    stats: [
      { label: 'VITESSE', value: 88 },
      { label: 'TACTIQUE', value: 66 },
      { label: 'CHAOS', value: 97 },
      { label: 'AMITIÉ', value: 4 },
    ],
    palette: { ink: '#1a1109', base: '#9b5e2a', glow: '#e8b84b', accent: '#c8922a' },
    art: 'gear',
  },
  {
    id: 'TBP-003',
    title: 'SLOT LIBRE',
    subtitle: 'Emplacement disponible',
    genre: '???',
    players: '???',
    year: '20XX',
    url: null,
    repo: null,
    status: 'locked',
    blurb:
      'Aucun disque inséré. Le prochain mini-jeu construit dans ce dossier atterrira ici automatiquement.',
    stats: [
      { label: 'VITESSE', value: 0 },
      { label: 'TACTIQUE', value: 0 },
      { label: 'CHAOS', value: 0 },
      { label: 'AMITIÉ', value: 0 },
    ],
    palette: { ink: '#0b1c2c', base: '#2e4d68', glow: '#9fd8ff', accent: '#cfe8ff' },
    art: 'none',
  },
]
