/**
 * Le renvoi discret vers ToMaiMai, posé dans la barre du bas.
 *
 * ─── UNE MARQUE DESSINÉE ICI, PAS UN LOGO EMPRUNTÉ ──────────────────────────
 *
 * La demande était un logo de **maimai**. C'est la marque déposée de Sega :
 * l'afficher sur une page publique qui présente des jeux laisserait entendre
 * une affiliation qui n'existe pas, et ce n'est pas un détail qu'on règle en
 * réduisant la taille de l'image.
 *
 * Alors elle est dessinée. Un disque : anneau fin, pastille au centre, et un arc
 * plus vif qui court sur un quart de tour — la tête de lecture. Elle dit
 * « rythme » sans copier personne, et elle est **chez elle ici** : ce hub
 * s'appelle « sélection du disque », ses jeux sont des cartouches et son lecteur
 * avale des galettes. La forme appartient au vocabulaire du rack avant
 * d'appartenir à quoi que ce soit d'autre.
 *
 * ─── CE QUI A ÉTÉ RETIRÉ, ET POURQUOI ───────────────────────────────────────
 *
 * Une première version portait douze crans sur le pourtour. Agrandie, elle
 * était juste ; à sa taille réelle — douze pixels — les crans se bouchaient et
 * l'ensemble lisait « engrenage », motif déjà porté par la jaquette de
 * Wolfenstom. Une marque se juge à la taille où elle sera vue, pas à celle où
 * on la dessine.
 *
 * ─── COMME LE RESTE DE LA BARRE ─────────────────────────────────────────────
 *
 * En SVG et en `currentColor`, à la manière des jaquettes de `CoverArt` : net à
 * toutes les tailles, aucune requête, et la couleur suit celle de la barre —
 * donc le vert d'eau au repos, la menthe au survol, sans rien à synchroniser.
 *
 * C'est un crédit, pas une commande : il vit du côté de la signature et non
 * parmi les raccourcis, sans quoi on le lirait comme une touche à presser.
 */

const TOMAIMAI_URL = 'https://tomaimai-hub.tombp.fr'

export function ToMaiMaiLink() {
  return (
    <a
      className="tomaimai"
      href={TOMAIMAI_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="ToMaiMai — le jeu de rythme, hors du rack"
    >
      <svg
        className="tomaimai-marque"
        viewBox="0 0 32 32"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="16" cy="16" r="12.5" strokeWidth="2" opacity="0.4" />
        {/* La tête de lecture : le quart de tour qui vient d'être joué. C'est le
            seul trait à pleine opacité, donc le seul qui survive à douze pixels
            — et il suffit à dire dans quel sens la chose tourne. */}
        <path d="M16 3.5a12.5 12.5 0 0 1 12.5 12.5" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="16" cy="16" r="3" fill="currentColor" stroke="none" />
      </svg>
      ToMaiMai
      <span className="sr-only"> (nouvel onglet)</span>
    </a>
  )
}
