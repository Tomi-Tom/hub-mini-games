import { Children, isValidElement, useEffect, useRef, type ReactNode } from 'react'
import { BoutonSon } from './BoutonSon.js'
import { deverrouiller } from './bruitages.js'
import { LienArcade } from './LienArcade.js'
import { fiche } from './fiches.js'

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
 *
 * Le jeu habille le gabarit par ses fentes, toutes facultatives : sans elles,
 * le rendu est celui de toujours.
 */

const STATUT: Record<string, string> = {
  live: 'JOUABLE',
  wip: 'EN CHANTIER',
  locked: 'AUCUN DISQUE',
}

/**
 * Les gestes qui donnent au navigateur le droit d'ouvrir le son, au sens de la
 * norme HTML. Un doigt qui se pose n'y est pas : sur tactile, seul le doigt qui
 * se lève compte.
 */
const GESTES = ['keydown', 'mousedown', 'pointerup', 'touchend'] as const

/** Le texte que porte un nœud, pour ce qu'on peut en lire sans le rendre. */
function texteDe(noeud: ReactNode): string {
  return Children.toArray(noeud)
    .map((n) => {
      if (typeof n === 'string' || typeof n === 'number') return String(n)
      return isValidElement<{ children?: ReactNode }>(n) ? texteDe(n.props.children) : ''
    })
    .join('')
}

export interface DosDeBoiteProps {
  id: string
  /** Les commandes du jeu : boutons, réglages, tout ce qui lui appartient. */
  children?: ReactNode
  className?: string
  /**
   * L'affiche, en tête du corps et avant le numéro : l'objet du jeu, une
   * ardoise, un couvercle de boîte, une vitrine. Cachée d'office aux lecteurs
   * d'écran si son texte ne fait que répéter le titre du catalogue. Un composant
   * dont le texte n'est connu qu'au rendu pose son `aria-hidden` lui-même.
   */
  affiche?: ReactNode
  /**
   * La matière, sous tout le reste : fond animé, trame, halo. Cachée aux
   * lecteurs d'écran, et elle ne capte jamais le pointeur.
   */
  fond?: ReactNode
  /**
   * Le titre dessiné par le jeu. Il remplace le contenu du `<h1>`, jamais le
   * `<h1>` : le titre du catalogue reste son nom accessible.
   */
  titre?: ReactNode
  /**
   * Où la colonne se pose : `centre` (le défaut), `bas` pour les commandes au
   * pouce, `plein` pour rendre toute la hauteur au jeu.
   */
  ancrage?: 'centre' | 'bas' | 'plein'
  /**
   * Le son d'arrivée. Appelé une fois par montage, au premier geste du joueur,
   * une fois le son déverrouillé : aucun `AudioContext` ne s'ouvre sans geste.
   */
  surArrivee?: () => void
}

export function DosDeBoite({
  id,
  children,
  className = '',
  affiche,
  fond,
  titre,
  ancrage = 'centre',
  surArrivee,
}: DosDeBoiteProps) {
  const f = fiche(id)

  // L'identifiant est le fil : il court de la cartouche à l'onglet.
  useEffect(() => {
    document.title = `${f.title} · ${f.id}`
  }, [f.title, f.id])

  const arrivee = useRef(surArrivee)
  useEffect(() => {
    arrivee.current = surArrivee
  })

  const attendArrivee = surArrivee !== undefined
  const arriveeFaite = useRef(false)
  useEffect(() => {
    if (!attendArrivee || arriveeFaite.current) return
    const retirer = () => {
      for (const g of GESTES) window.removeEventListener(g, surGeste, true)
    }
    /* `capture` pour passer avant le jeu, et rien d'asynchrone avant
       `deverrouiller()` : même leçon que l'amorce du bouton de son. */
    function surGeste() {
      // Le doigt qui fait défiler lève un `touchend` sans ouvrir le son.
      if (navigator.userActivation?.isActive === false) return
      arriveeFaite.current = true
      retirer()
      deverrouiller()
      arrivee.current?.()
    }
    for (const g of GESTES) window.addEventListener(g, surGeste, true)
    return retirer
  }, [attendArrivee])

  const classes = [
    'arcade-dos',
    fond != null && 'arcade-dos--avec-fond',
    ancrage !== 'centre' && `arcade-dos--${ancrage}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const afficheRepeteLeTitre =
    texteDe(affiche).trim().toLocaleUpperCase('fr') === f.title.toLocaleUpperCase('fr')

  return (
    <section className={classes}>
      {fond != null && (
        <div className="arcade-dos-fond" aria-hidden="true">
          {fond}
        </div>
      )}

      <header className="arcade-dos-barre">
        <LienArcade id={f.id} />
        <BoutonSon />
      </header>

      <div className="arcade-dos-corps">
        {affiche != null && (
          <div className="arcade-dos-affiche" aria-hidden={afficheRepeteLeTitre ? 'true' : undefined}>
            {affiche}
          </div>
        )}

        <p className="arcade-dos-meta">
          <span className="arcade-dos-id">{f.id}</span>
          <span className={`arcade-dos-statut arcade-dos-statut--${f.status}`}>
            {STATUT[f.status] ?? f.status}
          </span>
        </p>

        <h1 className="arcade-dos-titre" aria-label={titre != null ? f.title : undefined}>
          {titre ?? f.title}
        </h1>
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
