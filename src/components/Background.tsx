/**
 * Le décor : une plaine de nuit à la PlayStation, rendue une fois pour toutes
 * par le même atelier que les jaquettes (320×180, couleur 15 bits tramée,
 * 4 Ko), agrandie sans lissage. Par-dessus, la couche cathodique : des lignes
 * de balayage, le bombé et les coins du tube.
 *
 * Tout est immobile. Les bulles, les rayons flous, le grain et la bande qui
 * descendait coûtaient à eux seuls la moitié des images par seconde d'un
 * téléphone modeste (mesures dans `docs/refonte/hub-ps1.md`), et c'étaient eux
 * qui donnaient au fond son air de rendu lisse.
 */
export function Background() {
  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-decor" />
      <div className="bg-scanlines" />
      <div className="bg-vignette" />
      <div className="bg-tube" />
    </div>
  )
}
