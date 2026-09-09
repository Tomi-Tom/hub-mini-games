import { useCallback, useEffect, useRef, useState } from 'react'
import { useVolume } from '@tombp/arcade'
import { VOLUME_DEFAUT, deverrouiller, reglerVolume, volume } from '../audio/moteur'
import { arreter, demarrer, musiqueEnMarche, precharger } from '../audio/piste'
import './volume-bar.css'

/**
 * La barre de réglage du son, en haut à droite.
 *
 * Le composant est **autonome** : il pose lui-même l'amorce sur le premier geste
 * de l'utilisateur, donc il suffit de le monter quelque part dans l'application
 * pour que la musique existe. Aucune autre pièce du hub n'a à le savoir.
 */

/**
 * Le volume qu'on rétablit en sortant de la coupure quand l'utilisateur avait
 * coupé dès sa visite précédente : sans ça, « réactiver » ne fait rien du tout
 * et le bouton a l'air cassé.
 */
const VOLUME_REPRISE = VOLUME_DEFAUT

/** L'amorce n'a lieu qu'une fois par chargement de page, quel que soit le nombre de montages. */
let amorceFaite = false

export interface VolumeBarProps {
  /**
   * Par défaut la barre se positionne elle-même, fixée en haut à droite, parce
   * qu'elle doit pouvoir vivre en dehors de la mise en page existante. En mode
   * `inline` elle ne se positionne plus et se laisse glisser dans un conteneur
   * (la barre du haut, par exemple).
   */
  inline?: boolean
  /**
   * Escamote la barre sans la démonter — pendant l'écran d'attente, où elle
   * n'aurait rien à régler et passerait de toute façon sous le voile.
   *
   * La démonter serait plus simple mais casserait l'essentiel : c'est **elle**
   * qui écoute le premier geste, et ce premier geste est justement le clic sur
   * l'écran d'attente.
   */
  masquee?: boolean
}

export function VolumeBar({ inline = false, masquee = false }: VolumeBarProps) {
  const { volume: vol, regler } = useVolume()
  const [actif, setActif] = useState(false)
  const dernierNonNul = useRef(vol > 0 ? vol : VOLUME_REPRISE)

  /**
   * Applique un volume : réglage, persistance, et démarrage ou arrêt du
   * séquenceur. À zéro on arrête vraiment la planification — laisser tourner un
   * séquenceur muet coûte du processeur pour rien, et sur portable ça se voit.
   */
  const appliquer = useCallback((v: number) => {
    reglerVolume(v)
    regler(v)
    if (v > 0) {
      dernierNonNul.current = v
      deverrouiller()
      demarrer()
      setActif(true)
    } else {
      arreter()
      setActif(false)
    }
  }, [])

  /**
   * Le réglage peut changer ailleurs — la touche « M », le bouton de la barre
   * du bas — et la musique doit suivre. Quand c'est `appliquer` qui a réglé,
   * le moteur est déjà au bon volume et il n'y a rien à faire.
   */
  useEffect(() => {
    if (volume() === vol) return
    reglerVolume(vol)
    if (vol > 0) {
      dernierNonNul.current = vol
      deverrouiller()
      demarrer()
      setActif(true)
    } else {
      arreter()
      setActif(false)
    }
  }, [vol])

  /**
   * L'amorce. Les navigateurs refusent tout son avant un geste : on attend donc
   * le premier clic, la première touche ou le premier contact.
   *
   * `capture: true` pour passer avant les gestionnaires de l'application, et
   * surtout **rien d'asynchrone** entre l'évènement et `deverrouiller()` : sur
   * iOS Safari, une continuation `await` perd le jeton du geste et le déblocage
   * échoue en silence.
   */
  useEffect(() => {
    if (amorceFaite) {
      setActif(musiqueEnMarche())
      return
    }
    const evts = ['pointerdown', 'keydown', 'touchstart'] as const
    const retirer = () => {
      for (const e of evts) window.removeEventListener(e, amorcer, true)
    }
    function amorcer() {
      if (amorceFaite) return
      amorceFaite = true
      retirer()
      if (volume() > 0) {
        deverrouiller()
        demarrer()
        setActif(true)
      }
    }
    for (const e of evts) window.addEventListener(e, amorcer, true)
    return retirer
  }, [])

  /**
   * Le téléchargement de la piste (487 Ko) part **à l'inactivité**, jamais au
   * montage : le rack, lui, doit s'afficher tout de suite. Quand l'utilisateur
   * fait son premier geste, le fichier est déjà dans le cache et la musique part
   * sans temps mort.
   *
   * Rien n'est téléchargé si le son était coupé à la visite précédente : ce
   * serait un demi-mégaoctet de données mobiles dépensé pour du silence.
   */
  useEffect(() => {
    if (volume() <= 0) return
    const lancer = () => void precharger()
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(lancer, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(lancer, 1200)
    return () => window.clearTimeout(id)
  }, [])

  const coupe = vol <= 0
  const pct = Math.round(vol * 100)

  return (
    <div
      className={`volume-bar ${inline ? 'is-inline' : ''} ${coupe ? 'is-coupe' : ''} ${actif ? 'is-actif' : ''} ${masquee ? 'is-masquee' : ''}`}
      role="group"
      aria-label="Musique de fond"
      // `inert` retire d'un coup le clavier, le pointeur et le lecteur d'écran :
      // une barre invisible mais atteignable au Tab serait un piège.
      inert={masquee}
    >
      <button
        type="button"
        className="volume-bar-coupe"
        aria-pressed={coupe}
        aria-label={coupe ? 'Réactiver la musique' : 'Couper la musique'}
        title={coupe ? 'Réactiver la musique' : 'Couper la musique'}
        onClick={() => appliquer(coupe ? dernierNonNul.current || VOLUME_REPRISE : 0)}
      >
        {/* Trois barres d'égaliseur plutôt qu'un haut-parleur : elles disent à la
            fois « musique » et « ça joue en ce moment », ce qu'une icône fixe ne
            fait pas. Elles s'immobilisent quand le son est coupé. */}
        <span className="volume-bar-eq" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      </button>

      <input
        type="range"
        className="volume-bar-curseur"
        min={0}
        max={100}
        step={5}
        value={pct}
        // La piste se remplit via une variable CSS : un dégradé piloté par la
        // valeur, sans le moindre pseudo-élément à recalculer.
        style={{ ['--remplissage' as string]: `${pct}%` }}
        aria-label="Volume de la musique"
        aria-valuetext={coupe ? 'Coupé' : `${pct} %`}
        onChange={(e) => appliquer(Number(e.currentTarget.value) / 100)}
      />

      <span className="volume-bar-valeur" aria-hidden="true">
        {coupe ? 'OFF' : String(pct).padStart(2, '0')}
      </span>
    </div>
  )
}
