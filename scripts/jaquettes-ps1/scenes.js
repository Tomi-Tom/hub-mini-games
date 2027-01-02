import {
  THREE, W, H, rng, tex, noisePaint, crispText, mat, G, mesh, cam, setFog, setLight, bands,
  textMask, maskOr, logo, pixelText, spineBand, paintMask, shade,
} from './ps1.js'

// ---------------------------------------------------------------- utilitaires
const SUITS = {
  heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
  diamond: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
  spade: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', '.X.X.X.', '...X...', '..XXX..'],
  club: ['..XXX..', '..XXX..', 'XX.X.XX', 'XXXXXXX', 'XX.X.XX', '...X...', '..XXX..'],
}
export function sprite(g, rows, x, y, color, s = 1) {
  g.fillStyle = color
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'X') g.fillRect(x + i * s, y + j * s, s, s) }))
}
const RED = '#c4202c', BLACK = '#161616'
function cardTex(rank, suit, { paper = '#f1ead6', edge = '#b9ae92' } = {}) {
  const col = suit === 'heart' || suit === 'diamond' ? RED : BLACK
  return tex(32, 48, (g) => {
    g.fillStyle = paper; g.fillRect(0, 0, 32, 48)
    g.fillStyle = edge; g.fillRect(0, 0, 32, 1); g.fillRect(0, 47, 32, 1); g.fillRect(0, 0, 1, 48); g.fillRect(31, 0, 1, 48)
    crispText(g, rank, 6, 7, '8px PS2P', col)
    sprite(g, SUITS[suit], 3, 12, col)
    sprite(g, SUITS[suit], 9, 18, col, 2)
    // figure : un cartouche coloré façon tête de valet / roi
    if ('VDRJQK'.includes(rank)) { g.fillStyle = '#2a4aa0'; g.fillRect(10, 34, 13, 9); g.fillStyle = '#d9a83a'; g.fillRect(12, 35, 9, 3); g.fillStyle = col; g.fillRect(14, 39, 5, 3) }
  })
}
function cardBackTex(c1 = '#7d1d2b', c2 = '#5a1420') {
  return tex(32, 48, (g) => {
    g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 32, 48)
    for (let y = 2; y < 46; y++) for (let x = 2; x < 30; x++) { g.fillStyle = ((x + y) >> 1) % 3 === 0 ? c2 : c1; g.fillRect(x, y, 1, 1) }
  })
}
// une carte : boîte fine, face devant (+z), dos derrière
function card(face, back, w = 0.64, h = 0.96) {
  const e = mat({ color: '#d8cfb6' })
  return new THREE.Mesh(G.box(w, h, 0.012), [e, e, e, e, mat({ map: face }), mat({ map: back })])
}
function group(...children) { const g = new THREE.Group(); children.forEach((c) => g.add(c)); return g }
function place(o, pos = [0, 0, 0], rot = [0, 0, 0], s) { o.position.set(...pos); o.rotation.set(...rot); if (s) o.scale.setScalar(s); return o }

// Le numéro de disque en piste B : une languette noire en haut à gauche,
// comme un morceau du bandeau de boîtier. En haut à droite, le coin coupé
// de l'étiquette le mangeait.
function idTab(g, id, color) {
  const w = id.length * 8 + 8
  g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, w, 13)
  g.fillStyle = color; g.fillRect(0, 13, w, 1); g.fillRect(w, 0, 1, 14)
  pixelText(g, id, 4, 11, color)
}

// Les deux pistes : A = boîtier (bandeau noir à gauche, logo en haut),
// B = plein cadre (logo en bas, penché, pas de bandeau).
function frame(g, style, { id, band, logoA, logoB }) {
  if (style === 'A') { spineBand(g, { id, ...band }); logoA(g) } else logoB(g)
}

// ======================================================================= BELOTOM
function belotom() {
  const scene = new THREE.Scene()
  setFog(5, 13, '#160c08')
  setLight({ dir: [-0.3, 1, 0.5], col: '#a89a80', amb: '#3a2a20', point: [-0.5, 2.3, -0.7], pcol: '#fff0c8', range: 4.8 })
  const felt = tex(32, 32, noisePaint(['#0e6b45', '#0c6340', '#107450', '#0d6843']), { repeat: [1, 1] })
  const wood = tex(32, 32, (g) => { const r = rng(9); for (let y = 0; y < 32; y++) { const b = ['#5a2e17', '#4b2512', '#663519'][(y + Math.floor(r() * 2)) % 3]; g.fillStyle = b; g.fillRect(0, y, 32, 1) } for (let i = 0; i < 18; i++) { g.fillStyle = '#3a1c0c'; g.fillRect(Math.floor(r() * 32), Math.floor(r() * 32), 3, 1) } })
  // tapis + bord de table
  scene.add(mesh(new THREE.PlaneGeometry(9, 7, 18, 14), mat({ map: felt, repeat: [10, 8] }), [0, 0, -1], [-Math.PI / 2, 0, 0]))
  scene.add(mesh(G.box(9.4, 0.3, 0.5), mat({ map: wood, repeat: [8, 1] }), [0, -0.1, 2.6]))
  scene.add(mesh(G.box(0.5, 0.3, 7), mat({ map: wood, repeat: [1, 6] }), [-4.4, -0.1, -1]))
  // mur lambrissé au fond
  scene.add(mesh(G.plane(20, 8), mat({ map: wood, repeat: [12, 4], color: '#a07a5a' }), [0, 3, -6]))
  // le pli posé : quatre cartes en croix, un peu de travers
  const back = cardBackTex()
  const pli = [['V', 'heart'], ['9', 'heart'], ['A', 'spade'], ['10', 'heart']]
  const R = rng(4)
  pli.forEach(([r, s], i) => {
    const c = card(cardTex(r, s), back)
    const a = (i / 4) * Math.PI * 2 + 0.5
    place(c, [Math.cos(a) * 0.42 - 0.3, 0.02 + i * 0.006, Math.sin(a) * 0.35 - 0.6], [-Math.PI / 2, 0, a + (R() - 0.5) * 0.6])
    scene.add(c)
  })
  // le paquet (talon) à gauche
  for (let i = 0; i < 7; i++) scene.add(place(card(back, back), [-1.9, 0.01 + i * 0.014, -0.4], [-Math.PI / 2, 0, 0.3 + i * 0.03]))
  // la main du joueur, en éventail, au premier plan à droite
  const main = new THREE.Group()
  const hand = [['R', 'heart'], ['D', 'heart'], ['A', 'diamond'], ['10', 'club'], ['V', 'spade']]
  hand.forEach(([r, s], i) => {
    const c = card(cardTex(r, s), back, 0.7, 1.05)
    const piv = new THREE.Group(); c.position.set(0, 0.55, 0); piv.add(c)
    piv.rotation.z = 0.55 - i * 0.24; piv.position.z = i * 0.012
    main.add(piv)
  })
  place(main, [1.05, 0.7, 0.75], [-0.6, -0.4, -0.2], 0.72)
  scene.add(main)
  // carafe et verre de rouge, au fond à gauche
  const verre = mat({ color: '#9fb6a8' }), vin = mat({ color: '#5a0b18' })
  scene.add(mesh(G.cyl(0.26, 0.26, 0.6, 7), vin, [-2.4, 0.3, -2.4]))
  scene.add(mesh(G.cyl(0.09, 0.26, 0.25, 7), vin, [-2.4, 0.72, -2.4]))
  scene.add(mesh(G.cyl(0.07, 0.09, 0.3, 6), verre, [-2.4, 0.98, -2.4]))
  scene.add(mesh(G.cyl(0.13, 0.1, 0.3, 6), vin, [-1.55, 0.15, -1.9]))
  // la suspension : abat-jour conique et ampoule
  scene.add(mesh(G.cyl(0.18, 0.8, 0.42, 8, true), mat({ color: '#2c6b3e', emissive: 0.15, side: THREE.DoubleSide }), [-1.3, 2.75, -1.6]))
  scene.add(mesh(G.ball(0.17, 6, 4), mat({ color: '#fff3c4', emissive: 1 }), [-1.3, 2.52, -1.6]))
  scene.add(mesh(G.cyl(0.02, 0.02, 3, 3), mat({ color: '#111' }), [-1.3, 4.4, -1.6]))
  // carnet des scores et crayon
  const carnet = tex(32, 32, (g) => { g.fillStyle = '#efe9d8'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#8aa0c8'; for (let y = 4; y < 32; y += 4) g.fillRect(0, y, 32, 1); g.fillStyle = '#c4202c'; g.fillRect(14, 0, 1, 32); g.fillStyle = '#333'; for (let y = 6; y < 30; y += 4) { g.fillRect(3 + (y % 3), y - 2, 6, 1); g.fillRect(17, y - 2, 4 + (y % 5), 1) } })
  scene.add(mesh(G.box(0.9, 0.04, 1.2), mat({ map: carnet }), [2.15, 0.02, -1.1], [0, -0.35, 0]))
  scene.add(mesh(G.cyl(0.03, 0.03, 0.9, 5), mat({ color: '#e0b030' }), [2.2, 0.08, -0.7], [0, 0.4, Math.PI / 2]))
  const camera = cam(50, [0.15, 2.7, 2.7], [-0.4, 0.1, -0.8], -0.06)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#1b0f0a', '#24140d', '#2c1a10']),
    overlay: (g, style) => frame(g, style, {
      id: 'TBP-001', band: { accent: '#d9a83a' },
      logoA: (g) => {
        const m = textMask('Belotom', '46px BookmanDI', 128, 50, { align: 'center' })
        logo(g, m, { fill: [[0, '#fff6d6'], [0.45, '#f0c64a'], [0.62, '#c98a1c']], outline: '#1a0a06', extrude: { dx: 1, dy: 1, n: 4, color: '#7d1d2b', dark: '#3d0a12' }, inline: '#ffffff' })
        g.fillStyle = '#7d1d2b'; g.fillRect(62, 60, 132, 11); g.fillStyle = '#1a0a06'; g.fillRect(62, 71, 132, 1)
        pixelText(g, 'ÉDITION CONTRÉE', 128, 69, '#f3dfa8', { align: 'center' })
      },
      logoB: (g) => {
        const m = textMask('Belotom', '50px BookmanDI', 12, 236, { skew: 0.1 })
        logo(g, m, { fill: [[0, '#fff6d6'], [0.45, '#f0c64a'], [0.62, '#c98a1c']], outline: '#1a0a06', extrude: { dx: 1, dy: 1, n: 4, color: '#7d1d2b', dark: '#3d0a12' }, inline: '#ffffff' })
        idTab(g, 'TBP-001', '#f3dfa8')
      },
    }),
  }
}


// lettres de couleurs différentes : un masque par lettre
function lettersMasks(text, font, x, y, { tracking = 0, skew = 0 } = {}) {
  const c = document.createElement('canvas').getContext('2d'); c.font = font
  let cx = x; const out = []
  for (const ch of text) { out.push(textMask(ch, font, cx, y, { skew })); cx += c.measureText(ch).width + tracking }
  return out
}
function textWidth(text, font) { const c = document.createElement('canvas').getContext('2d'); c.font = font; return c.measureText(text).width }
function riveted(base, seam, rivet, seed = 2) {
  return (g) => {
    noisePaint([base, shade(base, 0.92), shade(base, 1.06)], seed)(g, 32, 32)
    g.fillStyle = seam; g.fillRect(0, 0, 32, 1); g.fillRect(0, 0, 1, 32); g.fillRect(16, 0, 1, 16); g.fillRect(0, 16, 32, 1)
    g.fillStyle = rivet; for (const [x, y] of [[3, 3], [13, 3], [3, 13], [13, 13], [20, 19], [29, 19], [20, 29], [29, 29]]) g.fillRect(x, y, 1, 1)
  }
}

// ==================================================================== WOLFENSTOM
function wolfenstom() {
  const scene = new THREE.Scene()
  setFog(4, 17, '#3a1c0a')
  setLight({ dir: [0.4, 0.6, 0.5], col: '#8a6040', amb: '#4a3020', point: [1.0, 2.2, -4.5], pcol: '#ffc060', range: 8 })
  const cuivre = tex(32, 32, riveted('#8a5226', '#3b1e0b', '#e8b860', 5))
  const grille = tex(32, 32, (g) => { g.fillStyle = '#2b2620'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#4a4036'; for (let i = 0; i < 32; i += 4) { g.fillRect(i, 0, 2, 32); g.fillRect(0, i, 32, 1) } })
  const plafond = tex(32, 32, riveted('#3a2a1c', '#160c05', '#7a5a38', 8))
  const len = 22
  scene.add(mesh(new THREE.PlaneGeometry(3.4, len, 4, 22), mat({ map: grille, repeat: [3, 18] }), [0, 0, -len / 2 + 2], [-Math.PI / 2, 0, 0]))
  scene.add(mesh(new THREE.PlaneGeometry(3.4, len, 4, 22), mat({ map: plafond, repeat: [3, 18] }), [0, 3, -len / 2 + 2], [Math.PI / 2, 0, 0]))
  scene.add(mesh(new THREE.PlaneGeometry(len, 3, 22, 3), mat({ map: cuivre, repeat: [11, 2] }), [-1.7, 1.5, -len / 2 + 2], [0, Math.PI / 2, 0]))
  scene.add(mesh(new THREE.PlaneGeometry(len, 3, 22, 3), mat({ map: cuivre, repeat: [11, 2] }), [1.7, 1.5, -len / 2 + 2], [0, -Math.PI / 2, 0]))
  // tuyaux le long du mur gauche
  const laiton = mat({ color: '#c8922a' }), laitonArme = mat({ color: '#d8a040', emissive: 0.35 }), fonte = mat({ color: '#4a4440' })
  for (const [y, r, m] of [[2.55, 0.13, laiton], [2.2, 0.08, fonte], [0.35, 0.1, laiton]]) scene.add(mesh(G.cyl(r, r, len, 6), m, [-1.55, y, -len / 2 + 2], [Math.PI / 2, 0, 0]))
  for (let z = 1; z > -18; z -= 3) scene.add(mesh(G.box(0.12, 0.5, 0.12), fonte, [-1.6, 2.4, z]))
  // engrenage géant encastré dans le mur droit
  const roue = new THREE.Group()
  roue.add(mesh(G.cyl(1.0, 1.0, 0.25, 12), laiton, [0, 0, 0], [Math.PI / 2, 0, 0]))
  roue.add(mesh(G.cyl(0.3, 0.3, 0.4, 6), fonte, [0, 0, 0], [Math.PI / 2, 0, 0]))
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; roue.add(mesh(G.box(0.3, 0.32, 0.25), laiton, [Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0], [0, 0, a])) }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.3; roue.add(mesh(G.box(1.3, 0.14, 0.2), fonte, [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0], [0, 0, a])) }
  place(roue, [1.62, 1.6, -3.4], [0, -Math.PI / 2, 0.2])
  scene.add(roue)
  // lampe murale
  scene.add(mesh(G.box(0.2, 0.3, 0.2), mat({ color: '#ffd27a', emissive: 1 }), [1.55, 2.3, -6.5]))
  // l'automate, au fond, dans la vapeur
  const auto = new THREE.Group(), tole = mat({ color: '#6d5a44' })
  auto.add(mesh(G.box(0.8, 0.9, 0.5), tole, [0, 1.35, 0]))
  auto.add(mesh(G.cyl(0.25, 0.3, 0.4, 6), tole, [0, 2.0, 0]))
  auto.add(mesh(G.box(0.18, 0.1, 0.05), mat({ color: '#ff2a10', emissive: 1, fog: false }), [0, 2.03, 0.27]))
  auto.add(mesh(G.cyl(0.04, 0.04, 0.4, 4), tole, [0, 2.4, 0]))
  for (const s of [-1, 1]) { auto.add(mesh(G.box(0.22, 0.85, 0.22), tole, [s * 0.25, 0.45, 0])); auto.add(mesh(G.box(0.18, 0.8, 0.18), tole, [s * 0.55, 1.3, 0.1], [0.3, 0, s * 0.2])) }
  place(auto, [0.3, 0, -7.5], [0, -0.25, 0], 1.15)
  scene.add(mesh(G.plane(3.4, 3), mat({ color: '#ff9a30', emissive: 1, fog: false }), [0, 1.5, -10.5]))
  scene.add(auto)
  // l'arme, tromblon de laiton, en bas à droite
  const arme = new THREE.Group()
  arme.add(mesh(G.cyl(0.07, 0.12, 1.1, 6), laitonArme, [0, 0, -0.55], [Math.PI / 2, 0, 0]))
  arme.add(mesh(G.cyl(0.16, 0.1, 0.18, 6), laitonArme, [0, 0, -1.12], [Math.PI / 2, 0, 0]))
  arme.add(mesh(G.box(0.16, 0.22, 0.5), mat({ color: '#5a2e17' }), [0, -0.08, 0.1]))
  arme.add(mesh(G.cyl(0.11, 0.11, 0.2, 8), fonte, [0.12, 0.05, -0.2], [0, 0, Math.PI / 2]))
  arme.add(mesh(G.box(0.08, 0.06, 0.4), mat({ color: '#e8b860' }), [0, 0.12, -0.35]))
  const camera = cam(66, [-0.35, 1.45, 1.6], [0.35, 1.25, -6], 0)
  camera.add(place(arme, [0.2, -0.2, -0.55], [0.04, -0.1, 0.05], 0.8))
  scene.add(camera)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#3a1c0a']),
    overlay: (g, style) => {
      const ink = { fill: [[0, '#fff2c0'], [0.35, '#e8b84b'], [0.55, '#a8641c'], [0.8, '#d89038']], outline: '#120802', extrude: { dx: 0, dy: 1, n: 5, color: '#5a3010', dark: '#1a0c04' }, inline: '#ffffff' }
      if (style === 'A') {
        spineBand(g, { id: 'TBP-002', accent: '#e8b84b' })
        logo(g, textMask('WOLFENSTOM', '27px SansB', 128, 34, { align: 'center', scaleX: 0.86 }), ink)
        logo(g, textMask('3D', '30px SansB', 220, 64, { align: 'right', skew: 0.2 }), { fill: [[0, '#ff8a6a'], [0.5, '#d0201a']], outline: '#120802', extrude: { dx: 1, dy: 1, n: 3, color: '#4a0a06' } })
      } else {
        logo(g, textMask('WOLFENSTOM', '31px SansB', 8, 236, { scaleX: 0.8, skew: 0.08 }), ink)
        logo(g, textMask('3D', '30px SansB', 232, 236, { align: 'right', skew: 0.2 }), { fill: [[0, '#ff8a6a'], [0.5, '#d0201a']], outline: '#120802', extrude: { dx: 1, dy: 1, n: 3, color: '#4a0a06' } })
        idTab(g, 'TBP-002', '#e8b84b')
      }
    },
  }
}

// ========================================================================= LUTOM
const HORSE = { rouge: '#c8262a', jaune: '#e8b828', vert: '#2a8a3a', bleu: '#2850b8' }
function cheval(color) {
  const m = mat({ color }), g = new THREE.Group()
  g.add(mesh(G.cyl(0.24, 0.3, 0.12, 8), m, [0, 0.06, 0]))
  g.add(mesh(G.cyl(0.13, 0.2, 0.42, 6), m, [0, 0.33, 0]))
  g.add(mesh(G.box(0.22, 0.42, 0.3), m, [0, 0.66, 0.02], [-0.35, 0, 0]))
  g.add(mesh(G.box(0.18, 0.18, 0.36), m, [0, 0.8, 0.2], [0.5, 0, 0]))
  g.add(mesh(G.cone(0.05, 0.14, 4), m, [0.06, 0.95, -0.02]))
  g.add(mesh(G.cone(0.05, 0.14, 4), m, [-0.06, 0.95, -0.02]))
  return g
}
function de(size = 1, { body = '#f3ecd8', pip = '#141414' } = {}) {
  const faces = [1, 6, 2, 5, 3, 4].map((n) => tex(16, 16, (g) => {
    g.fillStyle = body; g.fillRect(0, 0, 16, 16); g.fillStyle = shade(body, 0.8); g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16)
    const P = { 1: [[7, 7]], 2: [[3, 3], [11, 11]], 3: [[3, 3], [7, 7], [11, 11]], 4: [[3, 3], [11, 3], [3, 11], [11, 11]], 5: [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]], 6: [[3, 3], [11, 3], [3, 7], [11, 7], [3, 11], [11, 11]] }
    g.fillStyle = n === 1 ? '#c41e1e' : pip; for (const [x, y] of P[n]) g.fillRect(x - (size > 0.6 ? 0 : 1), y - (size > 0.6 ? 0 : 1), size > 0.6 ? 2 : 3, size > 0.6 ? 2 : 3)
  }))
  return new THREE.Mesh(G.box(size, size, size), faces.map((t) => mat({ map: t })))
}
function lutom() {
  const scene = new THREE.Scene()
  setFog(7, 16, '#3a1e0c')
  setLight({ dir: [-0.5, 1, 0.3], col: '#fff0d8', amb: '#5a4434', point: [1.5, 2, 1], pcol: '#ffd8a0', range: 5 })
  const plateau = tex(64, 64, (g) => {
    g.fillStyle = '#f2e3bd'; g.fillRect(0, 0, 64, 64)
    const C = ['#c8262a', '#e8b828', '#2a8a3a', '#2850b8']
    ;[[0, 0], [38, 0], [38, 38], [0, 38]].forEach(([x, y], i) => { g.fillStyle = C[i]; g.fillRect(x + 2, y + 2, 24, 24); g.fillStyle = '#f2e3bd'; for (const [a, b] of [[7, 7], [17, 7], [7, 17], [17, 17]]) g.fillRect(x + a, y + b, 4, 4) })
    g.fillStyle = '#6a4a2a'
    for (let i = 0; i < 64; i += 4) { g.fillRect(28, i, 8, 1); g.fillRect(i, 28, 1, 8) }
    g.fillRect(28, 0, 1, 64); g.fillRect(35, 0, 1, 64); g.fillRect(0, 28, 64, 1); g.fillRect(0, 35, 64, 1)
    ;[[31, 4, 0, 1], [56, 31, -1, 0], [31, 56, 0, -1], [4, 31, 1, 0]].forEach(([x, y, dx, dy], i) => { g.fillStyle = C[i]; for (let k = 0; k < 6; k++) g.fillRect(x + dx * k * 4, y + dy * k * 4, 2, 2) })
    g.fillStyle = '#141414'; g.fillRect(29, 29, 6, 6)
  })
  const bois = tex(32, 32, (g) => { const r = rng(11); for (let y = 0; y < 32; y++) { g.fillStyle = ['#7a4a22', '#6b3f1c', '#8a5428'][(y >> 1) % 3]; g.fillRect(0, y, 32, 1) } for (let i = 0; i < 14; i++) { g.fillStyle = '#4a2a10'; g.fillRect(Math.floor(r() * 32), Math.floor(r() * 32), 4, 1) } })
  scene.add(mesh(new THREE.PlaneGeometry(18, 18, 9, 9), mat({ map: bois, repeat: [6, 6] }), [0, -0.12, 0], [-Math.PI / 2, 0, 0]))
  scene.add(mesh(G.box(6.4, 0.12, 6.4), [mat({ color: '#d9c49a' }), mat({ color: '#d9c49a' }), mat({ map: plateau }), mat({ color: '#d9c49a' }), mat({ color: '#d9c49a' }), mat({ color: '#d9c49a' })], [0, -0.06, 0]))
  const cases = [['rouge', [-2.1, -2.1]], ['rouge', [-1.3, -2.1]], ['jaune', [2.1, -1.4]], ['vert', [1.5, 2.1]], ['bleu', [-2.2, 1.6]], ['rouge', [0.25, 0.9]], ['jaune', [-0.25, -1.9]], ['bleu', [0.3, 2.7]]]
  cases.forEach(([c, [x, z]], i) => scene.add(place(cheval(HORSE[c]), [x, 0, z], [0, i * 1.3 + 0.4, 0], 1.1)))
  // deux dés en l'air, tout près
  scene.add(place(de(0.75), [1.25, 1.6, 2.2], [0.5, 0.7, 0.3]))
  scene.add(place(de(0.75), [0.15, 1.15, 2.9], [0.9, 0.2, 1.1]))
  const camera = cam(48, [3.2, 4.6, 5.6], [-0.4, 0.2, 0.1], 0.12)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#3a1e0c']),
    overlay: (g, style) => {
      const cols = ['#e83a3a', '#f8c838', '#3aaa4a', '#3a68d8', '#e83a3a']
      const draw = (font, x, y, skew = 0) => { const ms = lettersMasks('LUTOM', font, x, y, { tracking: -1, skew }); ms.forEach((m, i) => logo(g, m, { fill: [[0, shade(cols[i], 1.25)], [0.5, cols[i]]], outline: '#1a0c04', outlineR: 2, extrude: { dx: 1, dy: 2, n: 3, color: '#fff2d0', dark: '#1a0c04' }, inline: '#ffffff' })) }
      if (style === 'A') { spineBand(g, { id: 'TBP-003', accent: '#f8c838' }); draw('48px GothicD', 40, 60, 0); pixelText(g, 'LES PETITS CHEVAUX', 132, 78, '#fff2d0', { align: 'center' }) }
      else { draw('54px GothicD', 10, 238, 0.12); idTab(g, 'TBP-003', '#fff2d0') }
    },
  }
}

// ==================================================================== MASTOMMIND
function mastommind() {
  const scene = new THREE.Scene()
  setFog(4, 11, '#070b16')
  setLight({ dir: [0.6, 1, 0.4], col: '#b0c4f0', amb: '#2a3458', point: [-1.2, 1.6, -1.5], pcol: '#ff70c0', range: 4.5 })
  const trous = tex(32, 32, (g) => { g.fillStyle = '#1b2740'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#0a1020'; for (const x of [6, 14, 22]) { g.fillRect(x, 13, 5, 5) } g.fillStyle = '#2a3a5c'; g.fillRect(0, 0, 32, 1) })
  const COLS = ['#22e2f5', '#ff45a8', '#ffd23a', '#3ad86a', '#ff8a2a', '#f2f2f2']
  const R = rng(7)
  const rows = 9
  scene.add(mesh(new THREE.BoxGeometry(2.6, 0.25, rows * 0.7 + 0.8, 3, 1, 12), [mat({ color: '#121a2c' }), mat({ color: '#121a2c' }), mat({ map: trous, repeat: [1.6, rows] }), mat({ color: '#121a2c' }), mat({ color: '#121a2c' }), mat({ color: '#121a2c' })], [0, -0.125, -rows * 0.35]))
  scene.add(mesh(new THREE.PlaneGeometry(30, 30, 6, 6), mat({ color: '#0d1222' }), [0, -0.26, -4], [-Math.PI / 2, 0, 0]))
  const peg = (c, x, z, s = 1) => { const m = mat({ color: c }); const g = new THREE.Group(); g.add(mesh(G.cyl(0.16, 0.16, 0.2, 6), m, [0, 0.1, 0])); g.add(mesh(G.ball(0.17, 6, 3), m, [0, 0.2, 0], [0, 0, 0], [1, 0.55, 1])); place(g, [x, 0, z], [0, 0, 0], s); return g }
  for (let r = 0; r < 6; r++) {
    for (let k = 0; k < 4; k++) scene.add(peg(COLS[Math.floor(R() * 6)], -0.95 + k * 0.55, -r * 0.7 - 0.4))
    for (let k = 0; k < 4; k++) { const ok = R(); if (ok > 0.3) scene.add(mesh(G.cyl(0.06, 0.06, 0.12, 5), mat({ color: ok > 0.65 ? '#111' : '#eee' }), [1.05 + (k % 2) * 0.16, 0.06, -r * 0.7 - 0.32 - (k >> 1) * 0.16])) }
  }
  // l'écran qui cache le code, au bout
  scene.add(mesh(G.box(2.5, 0.7, 0.18), mat({ color: '#2a3550' }), [0, 0.35, -rows * 0.7 + 0.1], [-0.25, 0, 0]))
  // un pion tenu, énorme, au premier plan
  scene.add(place(peg('#ff45a8', 0, 0), [-0.9, 1.4, 0.4], [0.7, 0, -0.5], 1.8))
  const camera = cam(52, [1.0, 2.9, 1.7], [-0.1, 0, -2.3], -0.2)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#070b16']),
    overlay: (g, style) => {
      const ink = { fill: [[0, '#ffffff'], [0.45, '#7ff4ff'], [0.55, '#1aa8c8']], outline: '#020610', extrude: { dx: 1, dy: 1, n: 4, color: '#c8207a', dark: '#40062a' } }
      if (style === 'A') { spineBand(g, { id: 'TBP-004', accent: '#ff45a8' }); logo(g, textMask('MASTOM', '26px Michroma', 28, 38, { scaleX: 0.92 }), ink); logo(g, textMask('MIND', '26px Michroma', 228, 68, { align: 'right', scaleX: 0.92 }), ink); pixelText(g, 'DUEL DE CODES', 30, 64, '#ffd23a') }
      else { logo(g, textMask('MASTOM', '24px Michroma', 10, 214, { skew: 0.15 }), ink); logo(g, textMask('MIND', '24px Michroma', 70, 242, { skew: 0.15 }), ink); idTab(g, 'TBP-004', '#ffd23a') }
    },
  }
}

// =================================================================== BATAILLOTOM
function bataillotom() {
  const scene = new THREE.Scene()
  setFog(4, 11, '#0c0806')
  setLight({ dir: [0.3, 1, 0.6], col: '#d8c8a8', amb: '#2a2018', point: [0.2, 2.2, 0.3], pcol: '#fff0c0', range: 4.2 })
  const felt = tex(32, 32, noisePaint(['#1d5734', '#1a5030', '#205e38']))
  scene.add(mesh(new THREE.PlaneGeometry(10, 10, 14, 14), mat({ map: felt, repeat: [10, 10] }), [0, 0, 0], [-Math.PI / 2, 0, 0]))
  const back = cardBackTex('#1d3a8a', '#142a66'), R = rng(21)
  // le tas, en désordre
  for (let i = 0; i < 14; i++) scene.add(place(card(cardTex(['7', '9', 'V', 'A', '8'][i % 5], ['club', 'heart', 'spade', 'diamond'][i % 4]), back), [(R() - 0.5) * 0.5, 0.01 + i * 0.012, (R() - 0.5) * 0.4], [-Math.PI / 2, 0, (R() - 0.5) * 2.4]))
  // la paire de rois sur le dessus
  scene.add(place(card(cardTex('R', 'heart'), back), [-0.15, 0.2, 0.05], [-Math.PI / 2, 0, 0.4]))
  scene.add(place(card(cardTex('R', 'spade'), back), [0.2, 0.22, -0.1], [-Math.PI / 2, 0, -0.25]))
  // la main qui tape, de haut à droite
  const peau = mat({ color: '#f0c0a0' }), main = new THREE.Group()
  main.add(mesh(G.box(0.95, 0.2, 0.95), peau, [0, 0, 0]))
  for (let i = 0; i < 4; i++) main.add(mesh(G.box(0.2, 0.17, 0.62 - Math.abs(i - 1.5) * 0.08), peau, [-0.36 + i * 0.24, -0.01, -0.75 + Math.abs(i - 1.5) * 0.04]))
  main.add(mesh(G.box(0.22, 0.17, 0.5), peau, [-0.62, -0.02, -0.1], [0, 0.7, 0]))
  main.add(mesh(G.box(0.6, 0.55, 1.6), mat({ color: '#2c3e70' }), [0.05, 0.2, 1.2], [0.25, 0, 0]))
  place(main, [0.85, 0.75, -0.35], [0.25, -2.3, -0.1], 0.95)
  scene.add(main)
  // des cartes qui volent sous le choc
  for (const [x, y, z, a, b, c] of [[-1.5, 0.7, 0.6, -1.1, 0.3, 0.6], [1.6, 0.9, -0.6, -1.9, 0.5, -0.4], [-1.1, 1.3, -1.0, -0.6, -0.4, 1.4], [1.1, 0.35, 1.3, -1.4, 0.2, 2.2]]) scene.add(place(card(cardTex(['A', '7', 'D', '10'][Math.floor(R() * 4)], ['heart', 'club', 'diamond', 'spade'][Math.floor(R() * 4)]), back), [x, y, z], [a, b, c]))
  // les autres joueurs : leurs tas, au bord
  for (const [x, z] of [[-2.6, -1.8], [2.4, -2.2]]) for (let i = 0; i < 5; i++) scene.add(place(card(back, back), [x, 0.01 + i * 0.012, z], [-Math.PI / 2, 0, i * 0.08 + x * 0.1]))
  const camera = cam(54, [-0.6, 3.6, 2.6], [0.1, 0, -0.2], 0.1)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#0c0806']),
    after3D: (g) => {
      // l'étoile d'impact, aplat franc à bords crénelés
      const cx = 64, cy = 150, pts = []
      for (let i = 0; i < 18; i++) { const r = i % 2 ? 14 : 30 + (i % 4) * 4, a = i / 18 * Math.PI * 2 + 0.2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8]) }
      const c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d'); t.beginPath(); pts.forEach(([x, y], i) => (i ? t.lineTo(x, y) : t.moveTo(x, y))); t.fill()
      const d = t.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 128 ? 1 : 0
      logo(g, m, { fill: '#ffd23a', outline: '#1a0c04', outlineR: 1 })
      logo(g, textMask('PAF!', '16px SansB', cx, cy + 6, { align: 'center', rotate: -0.2 }), { fill: '#d0201a', outline: false })
    },
    overlay: (g, style) => {
      const ink = { fill: [[0, '#fffbe8'], [0.5, '#f3ca70'], [0.7, '#c8902a']], outline: '#0c0806', extrude: { dx: 2, dy: 1, n: 3, color: '#7a1414', dark: '#2a0404' }, inline: '#ffffff' }
      if (style === 'A') { spineBand(g, { id: 'TBP-005', accent: '#f3ca70' }); logo(g, textMask('BATAILLOTOM', '34px NarrowB', 128, 40, { align: 'center', scaleX: 0.92 }), ink); pixelText(g, 'BATAILLE CORSE', 128, 58, '#f6f2e8', { align: 'center' }) }
      else { logo(g, textMask('BATAILLOTOM', '40px NarrowB', 10, 240, { skew: 0.14, scaleX: 0.84 }), ink); idTab(g, 'TBP-005', '#f6f2e8') }
    },
  }
}

// ======================================================================= YAMSTOM
function yamstom() {
  const scene = new THREE.Scene()
  setFog(4, 12, '#1a140c')
  setLight({ dir: [-0.6, 1, 0.5], col: '#fff2d8', amb: '#3a3024', point: [1.5, 1.5, 1.5], pcol: '#ffe0a0', range: 4 })
  const tapis = tex(32, 32, noisePaint(['#2f6b52', '#2a6249', '#33735a']))
  scene.add(mesh(new THREE.PlaneGeometry(14, 14, 10, 10), mat({ map: tapis, repeat: [12, 12] }), [0, 0, 0], [-Math.PI / 2, 0, 0]))
  const feuille = tex(32, 64, (g) => { g.fillStyle = '#f2ead2'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#9a8a6a'; for (let y = 6; y < 64; y += 4) g.fillRect(0, y, 32, 1); for (const x of [10, 17, 24]) g.fillRect(x, 6, 1, 58); g.fillStyle = '#2f6b52'; g.fillRect(0, 0, 32, 5); g.fillStyle = '#3a3a8a'; for (let y = 8; y < 60; y += 4) if ((y * 7) % 5 > 1) g.fillRect(12 + (y % 3), y, 3, 2) })
  scene.add(mesh(G.box(1.6, 0.02, 3.0), mat({ map: feuille }), [1.6, 0.01, -1.2], [0, 0.35, 0]))
  scene.add(mesh(G.cyl(0.035, 0.035, 1.2, 5), mat({ color: '#c8302a' }), [0.9, 0.05, -0.4], [0, -0.3, Math.PI / 2]))
  // le gobelet de cuir, couché
  const cuir = tex(32, 32, (g) => { noisePaint(['#5a2e17', '#4e2712', '#64351c'], 4)(g, 32, 32); g.fillStyle = '#d0a050'; for (let x = 0; x < 32; x += 3) { g.fillRect(x, 2, 1, 1); g.fillRect(x, 29, 1, 1) } })
  scene.add(mesh(G.cyl(0.62, 0.5, 1.3, 9, true), mat({ map: cuir, repeat: [2, 1], side: THREE.DoubleSide }), [-1.4, 0.58, -0.9], [0, 0.5, Math.PI / 2 - 0.1]))
  scene.add(mesh(G.cyl(0.5, 0.5, 0.05, 9), mat({ color: '#3a1c0c' }), [-1.98, 0.6, -1.22], [0, 0.5, Math.PI / 2 - 0.1]))
  // cinq dés qui roulent : un yams de 5 qui se forme
  const pose = [[-0.3, 0.25, 0.05, 0.1, 0.4, 0], [0.45, 0.25, 0.5, 0, -0.3, 0], [0.05, 0.25, 1.1, 0, 0.9, 0], [-0.75, 0.55, 0.85, 0.7, 0.3, 0.5], [0.95, 0.25, 1.35, 0, 0.2, 0]]
  pose.forEach(([x, y, z, a, b, c]) => scene.add(place(de(0.5), [x, y, z], [a, b, c])))
  const camera = cam(50, [0.9, 1.9, 3.6], [-0.3, 0.2, 0], -0.1)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#1a140c']),
    overlay: (g, style) => {
      const ink = { fill: [[0, '#ffffff'], [0.4, '#fff3d8'], [0.6, '#e0c890']], outline: '#1a140c', outlineR: 2, extrude: { dx: 2, dy: 2, n: 3, color: '#2f6b52', dark: '#0a2418' }, inline: false }
      if (style === 'A') { spineBand(g, { id: 'TBP-006', accent: '#e0c890' }); logo(g, textMask('Yamstom', '44px C059BI', 132, 52, { align: 'center' }), ink); pixelText(g, '5 DÉS · 3 LANCERS', 130, 72, '#fff3d8', { align: 'center' }) }
      else { logo(g, textMask('Yamstom', '45px C059BI', 10, 238, { skew: 0.05 }), ink); idTab(g, 'TBP-006', '#fff3d8') }
    },
  }
}

// ====================================================================== MOTUSTOM
function motustom() {
  const scene = new THREE.Scene()
  setFog(6, 16, '#08102e')
  setLight({ dir: [-0.6, 0.5, 1], col: '#e8ecff', amb: '#24306a', point: [-1, 2, 3], pcol: '#ffffff', range: 6 })
  const cache = {}
  const tuile = (ch, kind) => cache[ch + kind] ??= tex(32, 32, (g) => {
    g.fillStyle = kind === 'rouge' ? '#c8202a' : '#1838a8'; g.fillRect(0, 0, 32, 32)
    g.fillStyle = kind === 'rouge' ? '#ff6a5a' : '#4a6ae0'; g.fillRect(0, 0, 32, 2); g.fillRect(0, 0, 2, 32)
    g.fillStyle = '#081050'; g.fillRect(0, 30, 32, 2); g.fillRect(30, 0, 2, 32)
    if (kind === 'jaune') { g.fillStyle = '#f2c230'; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x - 15.5) ** 2 + (y - 15.5) ** 2 < 150) g.fillRect(x, y, 1, 1) }
    if (ch === '.') { g.fillStyle = '#aab8ff'; g.fillRect(14, 20, 4, 4) } else crispText(g, ch, 16, 17, '16px PS2P', kind === 'jaune' ? '#081050' : '#ffffff')
  })
  const rows = [['MARDI', 'rbbbb'], ['MOULE', 'rrjbb'], ['MOTUS', 'rrrrr'], ['M....', 'rbbbb'], ['.....', 'bbbbb']]
  const grille = new THREE.Group()
  rows.forEach(([w, k], j) => [...w].forEach((ch, i) => grille.add(mesh(G.box(0.92, 0.92, 0.2), [mat({ color: '#0c1a60' }), mat({ color: '#0c1a60' }), mat({ color: '#0c1a60' }), mat({ color: '#0c1a60' }), mat({ map: tuile(ch, { r: 'rouge', j: 'jaune', b: 'bleu' }[k[i]]) }), mat({ color: '#0c1a60' })], [i - 2, 4.2 - j, 0]))))
  grille.add(mesh(G.box(5.4, 5.4, 0.3), mat({ color: '#d8d8e8' }), [0, 2.2, -0.2]))
  place(grille, [1.2, 0, -2.0], [0, 0.5, 0])
  scene.add(grille)
  // sol de plateau télé, damier brillant
  const sol = tex(32, 32, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#101a48' : '#d8b020'; g.fillRect(x * 8, y * 8, 8, 8) } })
  scene.add(mesh(new THREE.PlaneGeometry(24, 24, 8, 8), mat({ map: sol, repeat: [6, 6] }), [0, -0.3, 0], [-Math.PI / 2, 0, 0]))
  // la rampe d'ampoules du décor
  for (let i = 0; i < 16; i++) scene.add(mesh(G.ball(0.12, 4, 3), mat({ color: i % 2 ? '#fff4b0' : '#ff5040', emissive: 1 }), [-6 + i * 0.6, 6.4, -4.5]))
  scene.add(mesh(G.box(10, 0.3, 0.3), mat({ color: '#c8202a' }), [-1.5, 6.1, -4.6]))
  // une boule de tirage, rouge, qui roule au premier plan
  scene.add(mesh(G.ball(0.5, 8, 6), mat({ color: '#d8282a' }), [-2.0, 0.2, 2.2]))
  scene.add(mesh(G.ball(0.5, 8, 6), mat({ color: '#f2c230' }), [-2.9, 0.2, 1.1]))
  const camera = cam(56, [-2.6, 2.4, 6.6], [0.6, 1.9, -1], 0.06)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#08102e', '#0c1640', '#122058'], 0, 200),
    overlay: (g, style) => {
      const ink = { fill: [[0, '#fff6b0'], [0.5, '#f2c230'], [0.75, '#d8901a']], outline: '#08102e', outlineR: 2, extrude: { dx: 0, dy: 2, n: 3, color: '#c8202a', dark: '#4a0606' } }
      if (style === 'A') { spineBand(g, { id: 'TBP-007', accent: '#f2c230' }); logo(g, textMask('MOTUSTOM', '30px SansB', 130, 36, { align: 'center', scaleX: 0.92, skew: 0.1 }), ink) }
      else { logo(g, textMask('MOTUSTOM', '36px SansB', 10, 240, { scaleX: 0.88, skew: 0.12 }), ink); idTab(g, 'TBP-007', '#f2c230') }
    },
  }
}

// ===================================================================== PUZZLOTOM
function pieceShape(top, right, bottom, left) {
  // carré 1×1, tenons (+1) et mortaises (-1), courbes basses en segments
  const s = new THREE.Shape(), t = 0.22
  const edge = (x0, y0, x1, y1, k) => {
    const dx = x1 - x0, dy = y1 - y0, nx = dy, ny = -dx
    const p = (u, v) => [x0 + dx * u + nx * v * k, y0 + dy * u + ny * v * k]
    if (!k) { s.lineTo(x1, y1); return }
    for (const [u, v] of [[0.38, 0], [0.36, t * 0.6], [0.32, t], [0.5, t * 1.25], [0.68, t], [0.64, t * 0.6], [0.62, 0], [1, 0]]) s.lineTo(...p(u, v))
  }
  s.moveTo(0, 0); edge(0, 0, 1, 0, -bottom); edge(1, 0, 1, 1, -right); edge(1, 1, 0, 1, -top); edge(0, 1, 0, 0, -left)
  return s
}
function puzzlotom() {
  const scene = new THREE.Scene()
  setFog(6, 15, '#24180e')
  setLight({ dir: [-0.4, 1, 0.6], col: '#fff2dc', amb: '#4a3a2a', point: [1, 2, 1], pcol: '#ffe0b0', range: 4 })
  // l'image du puzzle : un phare au coucher du soleil, peinte en 64×64
  const image = tex(64, 64, (g) => {
    const sky = ['#2a2a6a', '#5a3a8a', '#b04a7a', '#e8784a', '#f8b84a']; sky.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 7, 64, 7) })
    g.fillStyle = '#ffe890'; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if ((x - 4) ** 2 + (y - 4) ** 2 < 17) g.fillRect(14 + x, 24 + y, 1, 1)
    g.fillStyle = '#1a3a6a'; g.fillRect(0, 35, 64, 29); g.fillStyle = '#4a7ab0'; for (let y = 37; y < 64; y += 3) for (let x = (y * 5) % 7; x < 64; x += 9) g.fillRect(x, y, 4, 1)
    g.fillStyle = '#f8b84a'; for (let y = 36; y < 50; y += 2) g.fillRect(16 + (y % 3), y, 5, 1)
    g.fillStyle = '#3a2a20'; g.fillRect(40, 38, 20, 26); g.fillRect(36, 44, 28, 20)
    g.fillStyle = '#f2ead8'; g.fillRect(46, 14, 7, 26); g.fillStyle = '#c8202a'; for (const y of [18, 26, 34]) g.fillRect(46, y, 7, 3)
    g.fillStyle = '#1a1a1a'; g.fillRect(45, 10, 9, 4); g.fillStyle = '#fff4a0'; g.fillRect(47, 11, 5, 2); g.fillRect(28, 10, 17, 1); g.fillRect(32, 12, 13, 1)
  })
  image.wrapS = image.wrapT = THREE.ClampToEdgeWrapping
  const carton = mat({ color: '#d8c8a8' })
  const cols = 4, rows = 4
  const conn = (i, j, side) => ((i * 7 + j * 3 + side) % 2 ? 1 : -1)
  const piece = (i, j) => {
    const top = j === rows - 1 ? 0 : conn(i, j, 0), bottom = j === 0 ? 0 : -conn(i, j - 1, 0)
    const right = i === cols - 1 ? 0 : conn(i, j, 1), left = i === 0 ? 0 : -conn(i - 1, j, 1)
    const geo = new THREE.ExtrudeGeometry(pieceShape(top, right, bottom, left), { depth: 0.14, bevelEnabled: false, curveSegments: 2 })
    return new THREE.Mesh(geo, [mat({ map: image, repeat: [1 / cols, 1 / rows], offset: [i / cols, j / rows] }), carton])
  }
  const table = tex(32, 32, (g) => { for (let y = 0; y < 32; y++) { g.fillStyle = ['#8a5a32', '#7a4e2a', '#946238'][(y >> 2) % 3]; g.fillRect(0, y, 32, 1) } g.fillStyle = '#5a3a1a'; g.fillRect(0, 0, 32, 1) })
  scene.add(mesh(new THREE.PlaneGeometry(16, 16, 8, 8), mat({ map: table, repeat: [5, 5] }), [0, 0, 0], [-Math.PI / 2, 0, 0]))
  const plateau = new THREE.Group(), loose = { '0,0': [2.6, 0.2, 1.6, 0, 0.8, 0.3], '1,0': [3.4, 0.2, -0.6, 0, -0.5, 0], '0,1': [0.4, 1.6, 2.6, 0.9, 0.3, 0.5], '0,3': [-3.4, 0.2, -1.6, 0, 0.3, 0] }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = piece(i, j), key = `${i},${j}`
    if (loose[key]) { const [x, y, z, a, b, c] = loose[key]; const g = new THREE.Group(); p.position.set(-0.5, -0.5, 0); g.add(p); place(g, [x, y, z], [-Math.PI / 2 + a, b, c], 1.15); scene.add(g) }
    else { p.position.set(i, j, 0); plateau.add(p) }
  }
  place(plateau, [-2.0, 0.01, 1.4], [-Math.PI / 2, 0, 0.1], 1.1)
  scene.add(plateau)
  // la boîte, en biais au fond
  scene.add(mesh(G.box(3, 0.6, 2.2), [carton, carton, mat({ map: image }), carton, carton, carton], [3.6, 0.3, -3.6], [0, -0.5, 0]))
  const camera = cam(46, [0.6, 7.6, 3.4], [0.3, 0, -0.9], -0.12)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#24180e']),
    overlay: (g, style) => {
      const cols = ['#f2d9a8', '#d98d3a']
      const draw = (font, x, y, skew) => lettersMasks('Puzzlotom', font, x, y, { tracking: -1, skew }).forEach((m, i) => logo(g, m, { fill: [[0, '#ffffff'], [0.4, cols[i % 2]], [0.7, shade(cols[i % 2], 0.8)]], outline: '#24180e', outlineR: 2, extrude: { dx: 1, dy: 2, n: 3, color: '#6b4b2a', dark: '#24180e' } }))
      if (style === 'A') { spineBand(g, { id: 'TBP-008', accent: '#d98d3a' }); draw('38px GothicD', 30, 48, 0); pixelText(g, 'VOS IMAGES', 130, 66, '#f4ece1', { align: 'center' }) }
      else { draw('44px GothicD', 10, 240, 0.1); idTab(g, 'TBP-008', '#f4ece1') }
    },
  }
}

// ====================================================================== GAROUTOM
function garoutom() {
  const scene = new THREE.Scene()
  setFog(6, 20, '#141c40')
  setLight({ dir: [0.5, 0.6, 0.6], col: '#a8b8f0', amb: '#2a3462', point: [-1.5, 1.2, -4], pcol: '#ffa040', range: 5 })
  const herbe = tex(32, 32, noisePaint(['#16283a', '#1a3040', '#122232', '#1e3446'], 6))
  const sol = new THREE.PlaneGeometry(40, 40, 16, 16), pos = sol.attributes.position, R = rng(5)
  for (let i = 0; i < pos.count; i++) pos.setZ(i, (R() - 0.5) * 0.5 + Math.max(0, pos.getY(i) - 6) * 0.25)
  sol.computeVertexNormals()
  scene.add(mesh(sol, mat({ map: herbe, repeat: [16, 16] }), [0, 0, 0], [-Math.PI / 2, 0, 0]))
  const mur = tex(32, 32, (g) => { noisePaint(['#4a3e3a', '#433834', '#52463e'], 8)(g, 32, 32); g.fillStyle = '#2a201c'; g.fillRect(0, 31, 32, 1); g.fillStyle = '#ffb040'; g.fillRect(10, 12, 7, 8); g.fillStyle = '#c86a1a'; g.fillRect(13, 12, 1, 8); g.fillRect(10, 15, 7, 1) })
  const toit = mat({ color: '#3a1e22' })
  const maison = (x, z, r, s = 1) => {
    const g = new THREE.Group()
    g.add(mesh(G.box(1.6, 1.2, 1.4), mat({ map: mur }), [0, 0.6, 0]))
    g.add(mesh(G.cyl(0.95, 0.95, 1.6, 3), toit, [0, 1.45, 0], [0, 0, Math.PI / 2], [1, 1, 0.82]))
    g.add(mesh(G.box(0.25, 0.6, 0.25), mat({ color: '#2a201c' }), [0.4, 1.9, 0.2]))
    g.add(mesh(G.box(0.34, 0.38, 0.04), mat({ color: '#ffb040', emissive: 1 }), [-0.35, 0.65, 0.71]))
    g.add(mesh(G.box(0.3, 0.6, 0.04), mat({ color: '#1a1010' }), [0.35, 0.3, 0.71]))
    return place(g, [x, 0, z], [0, r, 0], s)
  }
  for (const [x, z, r] of [[-2.5, -5, 0.3], [0.2, -7.5, -0.4], [-4.8, -8.5, 0.8], [2.6, -10, 0.1], [-1.2, -11, -0.2]]) scene.add(maison(x, z, r))
  scene.add(mesh(G.cone(0.9, 2.2, 4), mat({ color: '#4a3e3a' }), [-0.6, 1.1, -13]))
  const sapin = mat({ color: '#0e2a26' })
  for (const [x, z, s] of [[3.6, -4.2, 1.2], [4.6, -6.5, 1.4], [-5.4, -4.4, 1.1], [5.5, -9.5, 1.6], [-6.5, -11, 1.8], [1.2, -3.4, 0.8]]) { scene.add(mesh(G.cone(0.6 * s, 1.4 * s, 5), sapin, [x, 1.0 * s, z])); scene.add(mesh(G.cone(0.45 * s, 1.0 * s, 5), sapin, [x, 1.6 * s, z])) }
  // le loup, sur son rocher, au premier plan à gauche, qui hurle
  const loup = new THREE.Group(), poil = mat({ color: '#7a7a98' })
  loup.add(mesh(G.box(0.5, 0.5, 1.2), poil, [0, 0.95, 0], [0.35, 0, 0]))
  loup.add(mesh(G.box(0.42, 0.42, 0.42), poil, [0, 1.42, -0.6], [0.6, 0, 0]))
  loup.add(mesh(G.cone(0.14, 0.48, 4), poil, [0, 1.78, -0.82], [-0.6, 0, 0]))
  for (const s of [-1, 1]) loup.add(mesh(G.cone(0.08, 0.22, 3), poil, [s * 0.13, 1.72, -0.45], [0.3, 0, 0]))
  for (const [x, z] of [[-0.16, -0.35], [0.16, -0.35], [-0.16, 0.4], [0.16, 0.4]]) loup.add(mesh(G.box(0.12, 0.7, 0.12), poil, [x, 0.4, z]))
  loup.add(mesh(G.cone(0.13, 0.7, 4), poil, [0, 0.8, 0.85], [2.1, 0, 0]))
  place(loup, [0.95, 0.45, -0.4], [0, -0.7, 0], 0.85)
  scene.add(loup)
  scene.add(mesh(new THREE.DodecahedronGeometry(1.0, 0), mat({ color: '#2a2e3e' }), [0.95, 0.05, -0.3], [0.3, 0.4, 0], [1.1, 0.6, 0.95]))
  const camera = cam(56, [0.7, 0.75, 3.4], [-0.5, 1.7, -6], 0.05)
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true)
  const tete = new THREE.Vector3(0, 1.85, -0.85); loup.localToWorld(tete); tete.project(camera)
  const MX = Math.round((tete.x + 1) / 2 * W) - 4, MY = Math.round((1 - tete.y) / 2 * H) - 10
  return {
    scene, camera,
    bg: (g) => {
      bands(g, ['#060818', '#0a0e24', '#0e1430'], 0, 160)
      // étoiles et lune pleine, à droite : aplats, pas de halo
      const r = rng(13); g.fillStyle = '#c8d0f0'; for (let i = 0; i < 40; i++) g.fillRect(Math.floor(r() * W), Math.floor(r() * 120), 1, 1)
      for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) { const d = x * x + y * y; if (d < 576) { g.fillStyle = d > 500 ? '#c8c0a0' : ((x * 3 + y * 5) % 11 === 0 || (x - 6) ** 2 + (y + 4) ** 2 < 30 || (x + 8) ** 2 + (y - 7) ** 2 < 20) ? '#d8d0b0' : '#f2ecd2'; g.fillRect(MX + x, MY + y, 1, 1) } }
    },
    overlay: (g, style) => {
      const ink = { fill: [[0, '#fbf3dc'], [0.5, '#ece3cd'], [0.75, '#b8a888']], outline: '#05060f', outlineR: 1, extrude: { dx: 1, dy: 2, n: 3, color: '#8a1a14', dark: '#2a0404' } }
      const gouttes = (y, xs) => { g.fillStyle = '#b8201a'; xs.forEach(([x, l]) => { g.fillRect(x, y, 2, l); g.fillRect(x - 1, y + l, 4, 2) }) }
      if (style === 'A') { spineBand(g, { id: 'TBP-012', accent: '#dd5f52' }); logo(g, textMask('GAROUTOM', '34px P052B', 130, 40, { align: 'center', scaleX: 0.9 }), ink); gouttes(44, [[70, 6], [118, 10], [171, 4]]); pixelText(g, 'LOUP-GAROU', 130, 62, '#e6a852', { align: 'center' }) }
      else { logo(g, textMask('GAROUTOM', '40px P052B', 10, 236, { scaleX: 0.84 }), ink); gouttes(240, [[40, 6], [104, 9], [150, 4]]); idTab(g, 'TBP-012', '#e6a852') }
    },
  }
}

// ====================================================================== UNDERTOM
// Le Mot de passe : la porte laquée du bar clandestin, dans sa ruelle de
// briques, la nuit. Une seule lumière : le rai ambré du judas, deux yeux dedans.
// Sur la marche, une carte de membre tombée, poinçonnée.
function undertom() {
  const scene = new THREE.Scene()
  setFog(6, 15, '#0a0e1c')
  setLight({ dir: [-0.5, 0.5, 0.8], col: '#5a6a98', amb: '#30344a', point: [0.15, 2.1, -1.2], pcol: '#ffc773', range: 3.4 })
  const brique = tex(32, 32, (g) => { g.fillStyle = '#2a1410'; g.fillRect(0, 0, 32, 32); const r = rng(8); for (let y = 0; y < 32; y += 4) for (let x = (y / 4) % 2 ? -4 : 0; x < 32; x += 8) { g.fillStyle = ['#5a2a1e', '#4e2418', '#63301f', '#46201a'][Math.floor(r() * 4)]; g.fillRect(x + 1, y + 1, 7, 3) } })
  const laque = tex(32, 64, (g) => {
    g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, 32, 64)
    g.fillStyle = '#1a1715'; g.fillRect(3, 0, 2, 64); g.fillRect(19, 0, 1, 64)
    // la fontaine art déco en filets de laiton : redans qui montent vers le centre
    // un cadre de laiton, et la fontaine à redans dans le panneau bas
    g.fillStyle = '#c9a24a'
    g.fillRect(3, 3, 26, 1); g.fillRect(3, 60, 26, 1); g.fillRect(3, 3, 1, 58); g.fillRect(28, 3, 1, 58)
    for (const [w, y] of [[6, 52], [12, 46], [18, 40]]) { g.fillRect(16 - w / 2, y, w, 1); g.fillRect(16 - w / 2, y, 1, 60 - y); g.fillRect(15 + w / 2, y, 1, 60 - y) }
    g.fillRect(15, 34, 2, 6)
  })
  scene.add(mesh(new THREE.PlaneGeometry(10, 7, 10, 7), mat({ map: brique, repeat: [5, 4] }), [0, 2.5, -2.2]))
  scene.add(mesh(new THREE.PlaneGeometry(8, 7, 8, 7), mat({ map: brique, repeat: [4, 4] }), [-3.2, 2.5, 1], [0, Math.PI / 2, 0]))
  // pavés mouillés
  const paves = tex(32, 32, (g) => { g.fillStyle = '#05070c'; g.fillRect(0, 0, 32, 32); const r = rng(3); for (let y = 0; y < 32; y += 6) for (let x = (y / 6) % 2 ? -3 : 0; x < 32; x += 7) { g.fillStyle = ['#161c2c', '#1c2436', '#121826'][Math.floor(r() * 3)]; g.fillRect(x + 1, y + 1, 5, 4); if (r() < 0.25) { g.fillStyle = '#5a5240'; g.fillRect(x + 2, y + 1, 2, 1) } } })
  scene.add(mesh(new THREE.PlaneGeometry(10, 10, 10, 10), mat({ map: paves, repeat: [6, 6] }), [0, 0, 1], [-Math.PI / 2, 0, 0]))
  // la porte, son chambranle de laiton sombre, et sa marche de pierre
  const porte = new THREE.Group()
  porte.add(mesh(G.box(1.5, 2.9, 0.12), [mat({ color: '#0c0b0a' }), mat({ color: '#0c0b0a' }), mat({ color: '#0c0b0a' }), mat({ color: '#0c0b0a' }), mat({ map: laque }), mat({ color: '#0c0b0a' })], [0, 1.45, 0]))
  porte.add(mesh(G.box(0.12, 3.6, 0.2), mat({ color: '#7a5a1e' }), [-0.81, 1.8, 0]))
  porte.add(mesh(G.box(0.12, 3.6, 0.2), mat({ color: '#7a5a1e' }), [0.81, 1.8, 0]))
  porte.add(mesh(G.box(1.74, 0.12, 0.2), mat({ color: '#7a5a1e' }), [0, 2.96, 0]))
  // l'imposte rayonnante au-dessus, à peine éclairée
  const imposte = tex(32, 16, (g) => { g.fillStyle = '#1a1208'; g.fillRect(0, 0, 32, 16); g.fillStyle = '#c9a24a'; for (let k = 0; k < 9; k++) { const a = Math.PI * (k + 0.5) / 9; for (let t = 2; t < 15; t++) g.fillRect(Math.round(16 - Math.cos(a) * t), Math.round(15 - Math.sin(a) * t), 1, 1) } g.fillStyle = '#ffc773'; g.fillRect(14, 13, 4, 3) })
  porte.add(mesh(new THREE.CircleGeometry(0.72, 9, 0, Math.PI), mat({ map: imposte, emissive: 0.25 }), [0, 3.02, 0.02]))
  // le judas : plaque de laiton, fente ambrée, deux yeux qui regardent
  porte.add(mesh(G.box(0.62, 0.3, 0.05), mat({ color: '#c9a24a' }), [0, 2.05, 0.08]))
  porte.add(mesh(G.box(0.46, 0.1, 0.06), mat({ color: '#ffc773', emissive: 1 }), [0, 2.05, 0.09]))
  for (const x of [-0.1, 0.1]) porte.add(mesh(G.box(0.06, 0.05, 0.07), mat({ color: '#1a0e04', emissive: 1 }), [x, 2.05, 0.1]))
  porte.add(mesh(G.cyl(0.06, 0.06, 0.08, 6), mat({ color: '#f0d590' }), [0.55, 1.3, 0.1], [Math.PI / 2, 0, 0]))
  porte.add(mesh(G.box(2.1, 0.18, 0.6), mat({ color: '#2a2a30' }), [0, 0.09, 0.3]))
  scene.add(place(porte, [0.15, 0, -2.1]))
  // la carte de membre tombée sur la marche, poinçonnée
  const carte = tex(32, 20, (g) => { g.fillStyle = '#efe5cc'; g.fillRect(0, 0, 32, 20); g.fillStyle = '#0f3a2d'; g.fillRect(0, 0, 32, 5); g.fillStyle = '#c9a24a'; g.fillRect(0, 5, 32, 1); g.fillRect(3, 8, 7, 7); g.fillStyle = '#0c0b0a'; g.fillRect(5, 10, 3, 3); g.fillStyle = '#5a5040'; g.fillRect(13, 9, 14, 1); g.fillRect(13, 12, 10, 1); g.fillRect(13, 15, 12, 1); g.fillStyle = '#05070c'; g.fillRect(27, 15, 3, 3) })
  scene.add(mesh(G.box(0.86, 0.02, 0.54), [mat({ color: '#efe5cc' }), mat({ color: '#efe5cc' }), mat({ map: carte }), mat({ color: '#d8cdb0' }), mat({ color: '#efe5cc' }), mat({ color: '#efe5cc' })], [-0.55, 0.2, -1.75], [0.1, -0.3, 0]))
  const camera = cam(50, [-0.8, 1.2, 2.6], [0.2, 1.65, -2.1], -0.04)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#05070e', '#070a14', '#0a0e1c']),
    overlay: (g, style) => {
      const ink = { fill: [[0, '#fff1c4'], [0.42, '#f0d590'], [0.62, '#c9a24a'], [0.85, '#7a5a1e']], outline: '#0c0b0a', outlineR: 1, extrude: { dx: 1, dy: 2, n: 3, color: '#0f3a2d', dark: '#06201a' } }
      if (style === 'A') { spineBand(g, { id: 'TBP-013', accent: '#ffc773' }); logo(g, textMask('UNDERTOM', '32px GothicD', 130, 42, { align: 'center', scaleX: 0.9, tracking: 1 }), ink); pixelText(g, 'LE MOT DE PASSE', 130, 60, '#ffc773', { align: 'center' }) }
      else { logo(g, textMask('UNDERTOM', '38px GothicD', 10, 236, { scaleX: 0.82, skew: 0.08 }), ink); idTab(g, 'TBP-013', '#ffc773') }
    },
  }
}

// ======================================================================= TEAMTOM
// Un couloir de vestiaire, la nuit. Deux casiers de tôle peinte côte à côte :
// le bleu est fermé, le jaune s'entrouvre et une lumière chaude en sort. Dedans,
// la fiche de la team secrète, avec son point d'interrogation. Sur les portes,
// les prénoms à l'étiqueteuse : vert, il en est ; rouge barré, il n'en est pas.
function teamtom() {
  const scene = new THREE.Scene()
  setFog(5, 13, '#0b161c')
  setLight({ dir: [-0.35, 0.55, 0.9], col: '#d2dde0', amb: '#4c5a62', point: [0.6, 1.9, 0.9], pcol: '#8a5a1c', range: 2.4 })

  // une étiquette en relief : ruban de plastique, lettres blanches, bouts coupés
  const etiquette = (g, texte, x, y, oui) => {
    const w = texte.length * 8 + 5
    g.fillStyle = '#0a1318'; g.fillRect(x + 1, y + 2, w, 12)
    g.fillStyle = oui ? '#1f8f4e' : '#b3261c'; g.fillRect(x, y, w, 12)
    g.fillStyle = oui ? '#3fb872' : '#dc4a3c'; g.fillRect(x, y, w, 1)
    g.fillStyle = oui ? '#125a30' : '#6e130c'; g.fillRect(x, y + 11, w, 1)
    crispText(g, texte, x + 3, y + 7, '8px PS2P', '#ffffff', 'left')
    if (!oui) { g.fillStyle = '#240300'; g.fillRect(x - 2, y + 6, w + 4, 1) }
  }
  // une porte : tôle emboutie, ouïes en haut et en bas, porte-nom, peinture écaillée
  // (64 pixels de large pour 95 à l'écran : assez gros pour que les prénoms se lisent)
  const porteTex = (base, nom, etiquettes, graine) => tex(64, 140, (g, w, h) => {
    const clair = shade(base, 1.22), sombre = shade(base, 0.62), nuit = shade(base, 0.28), r = rng(graine)
    noisePaint([base, base, shade(base, 0.96), shade(base, 1.04)], graine)(g, w, h)
    g.fillStyle = clair; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h)
    g.fillStyle = sombre; g.fillRect(0, h - 2, w, 2); g.fillRect(w - 2, 0, 2, h)
    // le panneau embouti
    g.fillStyle = sombre; g.fillRect(4, 4, w - 8, 1); g.fillRect(4, 4, 1, h - 8)
    g.fillStyle = clair; g.fillRect(4, h - 5, w - 8, 1); g.fillRect(w - 5, 4, 1, h - 8)
    for (const y0 of [10, 114]) for (let k = 0; k < 4; k++) {
      g.fillStyle = nuit; g.fillRect(15, y0 + k * 4, 34, 2); g.fillStyle = clair; g.fillRect(15, y0 + k * 4 + 2, 34, 1)
    }
    // le porte-nom vissé
    g.fillStyle = '#4a5358'; g.fillRect(15, 30, 34, 14); g.fillStyle = '#c3ccd0'; g.fillRect(15, 30, 34, 1)
    g.fillStyle = '#fbf7ea'; g.fillRect(17, 32, 30, 10)
    crispText(g, nom, 32, 38, '8px PS2P', '#14242c')
    for (const [t, x, y, oui] of etiquettes) etiquette(g, t, x, y, oui)
    // la vie du couloir : éclats de peinture et rouille, surtout sur les bords
    for (let k = 0; k < 22; k++) {
      const x = r() < 0.5 ? r() * 4 : w - 5 + r() * 4, y = r() * h
      g.fillStyle = r() < 0.5 ? '#5a3a28' : '#39444a'; g.fillRect(x | 0, y | 0, 1 + r() * 2 | 0, 1 + r() * 3 | 0)
    }
  })
  const tranche = (c) => mat({ color: shade(c, 0.6) })
  const porte = (c, map, eclat = 0.3) => new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.86, 0.06, 4, 8, 1), [tranche(c), tranche(c), tranche(c), tranche(c), mat({ map, emissive: eclat }), mat({ color: shade(c, 0.5) })])
  const BLEU = '#6fa3b8', JAUNE = '#f0c544'
  const poignee = (x) => group(
    mesh(G.box(0.1, 0.34, 0.05), mat({ color: '#2b3438' }), [x, -0.02, 0.05]),
    mesh(G.box(0.06, 0.2, 0.09), mat({ color: '#c3ccd0' }), [x, -0.02, 0.09]),
  )

  // le bloc de casiers : un voisin de chaque côté, qui fuit dans le noir
  const muet = tex(48, 104, (g, w, h) => {
    noisePaint(['#2e4f5e', '#2a4957', '#325564'], 4)(g, w, h)
    g.fillStyle = '#4b6a76'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillStyle = '#12232b'; g.fillRect(w - 2, 0, 2, h)
    for (const y0 of [9, 88]) for (let k = 0; k < 4; k++) g.fillRect(11, y0 + k * 3, 26, 1)
    g.fillRect(37, 48, 4, 10)
  })
  const caisse = mat({ color: '#22414d' })
  for (const x of [-3.44, -2.06, 2.06, 3.44]) scene.add(mesh(new THREE.PlaneGeometry(1.32, 2.86, 3, 6), mat({ map: muet }), [x, 1.55, 0.02]))
  for (const x of [-2.75, -1.38, 0, 1.38, 2.75]) scene.add(mesh(G.box(0.07, 3.0, 0.12), caisse, [x, 1.55, 0]))
  scene.add(mesh(G.box(8.4, 0.3, 0.3), caisse, [0, 3.13, 0]))
  scene.add(mesh(G.box(8.4, 0.16, 0.2), mat({ color: '#0c1e26' }), [0, 0.06, 0]))

  // le casier bleu, fermé
  const bleu = group(porte(BLEU, porteTex(BLEU, 'TOI', [['ZORRO', 6, 50, true], ['HEIDI', 11, 68, false], ['MERLIN', 5, 86, true]], 5)), poignee(0.56))
  scene.add(place(bleu, [-0.69, 1.55, 0.04]))

  // le casier jaune : l'intérieur éclairé, la tablette, la fiche secrète
  const fond = tex(48, 96, (g, w, h) => {
    noisePaint(['#c88a2e', '#c08228', '#d09236'], 9)(g, w, h)
    g.fillStyle = '#ffe9a0'; g.fillRect(10, 0, 28, 8); g.fillStyle = '#f0b850'; g.fillRect(6, 8, 36, 10)
  })
  scene.add(mesh(G.plane(1.3, 2.86), mat({ map: fond, emissive: 0.85, fog: false }), [0.69, 1.55, -0.6]))
  scene.add(mesh(G.plane(0.62, 2.86), mat({ color: '#a86c20', emissive: 0.6 }), [0.04, 1.55, -0.3], [0, Math.PI / 2, 0]))
  scene.add(mesh(G.plane(0.62, 2.86), mat({ color: '#8a5418', emissive: 0.6 }), [1.34, 1.55, -0.3], [0, -Math.PI / 2, 0]))
  scene.add(mesh(G.box(1.3, 0.05, 0.56), mat({ color: '#6a4014', emissive: 0.5 }), [0.69, 1.02, -0.3]))
  const fiche = tex(40, 56, (g) => {
    g.fillStyle = '#fbf7ea'; g.fillRect(0, 0, 40, 56); g.fillStyle = '#b3261c'; g.fillRect(0, 0, 40, 11)
    crispText(g, 'TEAM', 20, 6, '8px PS2P', '#ffffff')
    crispText(g, '?', 21, 33, '32px PS2P', '#14242c')
  })
  const papier = mat({ color: '#d8cfb6', emissive: 0.6 })
  scene.add(mesh(G.box(0.72, 1.0, 0.03), [papier, papier, papier, papier, mat({ map: fiche, emissive: 0.9, fog: false }), papier], [0.47, 1.62, -0.42], [-0.08, 0.1, 0.07]))

  // sous la tablette, le ballon de quelqu'un
  const cuir = tex(40, 20, (g) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, 40, 20); for (let k = 0; k < 5; k++) for (const [d, y] of [[0, 6], [4, 12]]) { const x = k * 8 + d; g.fillStyle = '#b9a988'; g.fillRect(x + 1, y - 3, 1, 9); g.fillRect(x - 2, y + 1, 8, 1); g.fillStyle = '#2b2420'; g.fillRect(x, y, 3, 3) } })
  scene.add(mesh(G.ball(0.23, 10, 8), mat({ map: cuir, emissive: 0.75 }), [0.34, 0.66, -0.25], [0.5, 0.3, 0.55]))

  // sa porte pivote sur la droite, vers nous
  const jaune = porte(JAUNE, porteTex(JAUNE, 'MOI', [['LUPIN', 10, 50, false], ['NEMO', 18, 68, true]], 11), 0.78)
  const gond = new THREE.Group()
  gond.add(place(group(jaune, poignee(-0.56)), [-0.66, 0, 0]))
  scene.add(place(gond, [1.36, 1.55, 0.06], [0, 0.8, 0]))

  // le sol ciré : la lumière du casier s'y couche
  const lino = tex(32, 32, (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#1a2f39' : '#223c48'; g.fillRect(x * 16, y * 16, 16, 16) } })
  scene.add(mesh(new THREE.PlaneGeometry(10, 6, 12, 8), mat({ map: lino, repeat: [8, 5] }), [0, -0.02, 2.4], [-Math.PI / 2, 0, 0]))

  const camera = cam(46, [-0.35, 1.6, 4.1], [0.05, 1.35, 0], -0.035)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#060d11', '#0b161c', '#0f1e26']),
    overlay: (g) => {
      // le logo : deux morceaux de ruban, un par team
      const police = '40px BarlowB', opt = { scaleX: 1.22, tracking: 1, skew: 0.08 }
      const ruban = (x, y, w, h, c) => {
        for (let j = 0; j < h; j++) {
          const dx = Math.round((h - j) * 0.08), dent = [0, 1, 2, 1][j & 3]
          g.fillStyle = '#05090c'; g.fillRect(x + dx - 1, y + j + 3, w + 3, 1)
          g.fillStyle = j < 2 ? shade(c, 1.3) : j > h - 4 ? shade(c, 0.55) : c
          g.fillRect(x + dx + dent, y + j, w - dent, 1)
        }
      }
      ruban(6, 201, 124, 40, '#2f7390'); ruban(127, 205, 104, 40, '#d99a14')
      const relief = (ombre) => ({ fill: [[0, '#ffffff'], [0.55, '#f2f0e6'], [0.8, '#cfd6d6']], outline: ombre, outlineR: 1, extrude: { dx: 1, dy: 1, n: 2, color: ombre } })
      logo(g, textMask('TEAM', police, 14, 235, opt), relief('#12323f'))
      logo(g, textMask('TOM', police, 139, 239, opt), relief('#5a3604'))
      idTab(g, 'TBP-014', JAUNE)
    },
  }
}

// ======================================================================= TRAITOM
// Un bistrot en plein soleil. Sur la nappe vichy, la feuille en papier où toute
// la table a dessiné un chat, une couleur par convive. Le dernier crayon, couleur
// de vin, n'avait pas le mot : il a tracé un point d'interrogation.
function traitom() {
  const scene = new THREE.Scene()
  setFog(9, 20, '#e8a93a')
  setLight({ dir: [-0.55, 0.9, 0.25], col: '#d6cdb8', amb: '#a49c90', point: [0, 3, 0], pcol: '#000000', range: 1 })
  const VIN = '#8c1c3f'
  const plat = (map, w, h, x, y, z, tour = 0, plus = {}) => mesh(new THREE.PlaneGeometry(w, h, 6, 6), mat({ map, ...plus }), [x, y, z], [-Math.PI / 2, 0, tour])

  const vichy = tex(16, 16, (g) => {
    g.fillStyle = '#fff0bd'; g.fillRect(0, 0, 16, 16)
    g.fillStyle = '#f7cd55'; g.fillRect(0, 0, 8, 16); g.fillRect(0, 0, 16, 8)
    g.fillStyle = '#e0a428'; g.fillRect(0, 0, 8, 8)
  })
  scene.add(mesh(new THREE.PlaneGeometry(16, 14, 16, 14), mat({ map: vichy, repeat: [15, 13] }), [0, 0, -2], [-Math.PI / 2, 0, 0]))

  // une ombre portée tramée, un pixel sur deux, comme le faisait la machine
  const ombre = (forme) => tex(32, 32, (g) => { g.fillStyle = '#6b3d10'; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y) % 2 && forme(x - 15.5, y - 15.5)) g.fillRect(x, y, 1, 1) })
  const rond = ombre((x, y) => x * x + y * y < 230), carre = ombre(() => true)

  // le trait de crayon gras : des carrés le long du chemin, avec des manques
  const trait = (g, pts, c, r, e = 3) => {
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)))
      for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; g.fillStyle = r() < 0.2 ? shade(c, 1.35) : c; g.fillRect(Math.round(x - e / 2), Math.round(y - e / 2), e, e) }
    }
  }
  const arc = (cx, cy, rx, ry, a0, a1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] })
  const feuille = tex(128, 128, (g) => {
    g.fillStyle = '#fdfaf0'; g.fillRect(0, 0, 128, 128)
    g.fillStyle = '#e9e2cf'; g.fillRect(63, 0, 1, 128); g.fillRect(0, 126, 128, 2); g.fillRect(126, 0, 2, 128)
    const r = rng(12)
    trait(g, arc(46, 50, 25, 21, -80, 285), '#2f8f3a', r, 4)
    trait(g, [[25, 40], [23, 14], [38, 30]], '#ee7411', r, 4)
    trait(g, [[54, 30], [69, 14], [67, 40]], '#ee7411', r, 4)
    trait(g, arc(37, 47, 3, 3, 0, 360, 12), '#1f5fc4', r, 4)
    trait(g, arc(56, 47, 3, 3, 0, 360, 12), '#d92c1c', r, 4)
    trait(g, [[42, 57], [50, 57], [46, 61], [46, 64]], '#d92c1c', r, 3)
    for (const [a, b] of [[[27, 56], [7, 50]], [[27, 60], [8, 64]], [[65, 56], [85, 50]], [[65, 60], [84, 64]]]) trait(g, [a, b], '#6a2c9c', r, 3)
    trait(g, [...arc(46, 98, 27, 27, -128, -412, 34)], '#1f5fc4', r, 4)
    // le point d'interrogation de celui qui n'avait pas le mot
    trait(g, [...arc(102, 40, 12, 13, -170, 60, 24), [103, 62], [102, 72]], VIN, r, 6)
    trait(g, [[101, 84], [103, 85]], VIN, r, 7)
  })
  scene.add(plat(carre, 4.0, 3.7, 0.0, 0.01, 0.16, 0.05, { repeat: [3, 3] }))
  scene.add(plat(feuille, 3.9, 3.6, -0.1, 0.03, 0, 0.05))
  // les pinces qui tiennent la feuille
  for (const x of [-1.25, 1.0]) scene.add(mesh(G.box(0.3, 0.12, 0.24), mat({ color: '#c3ccd8' }), [x, 0.07, -1.78], [0, 0.05, 0]))

  // un crayon gras : corps à pans, bague, cône de bois et mine
  const crayon = (c, long = 1.5) => {
    const etui = tex(16, 32, (g) => { g.fillStyle = c; g.fillRect(0, 0, 16, 32); g.fillStyle = shade(c, 1.5); g.fillRect(3, 0, 2, 32); g.fillStyle = shade(c, 0.4); for (const y of [3, 5, 26, 28]) g.fillRect(0, y, 16, 1) })
    return group(
      mesh(G.facet(G.cyl(0.17, 0.17, long, 8)), mat({ map: etui }), [0, long / 2 + 0.36, 0]),
      mesh(G.facet(G.cyl(0.17, 0.05, 0.34, 8)), mat({ color: shade(c, 1.15) }), [0, 0.19, 0]),
      mesh(G.cyl(0.05, 0.02, 0.06, 6), mat({ color: shade(c, 0.7) }), [0, 0.0, 0]),
    )
  }
  // celui du traître, la pointe sur le point d'interrogation, dressé comme tenu
  scene.add(plat(carre, 1.5, 0.3, 1.75, 0.045, 0.66, -0.16))
  scene.add(place(crayon(VIN, 1.7), [1.02, 0.07, 0.56], [0.25, 0, -0.62]))
  // les autres, posés
  scene.add(place(crayon('#1f5fc4', 1.1), [-2.35, 0.18, 1.35], [Math.PI / 2, 0, 0.5]))
  scene.add(place(crayon('#2f8f3a', 1.0), [-2.75, 0.18, 0.75], [Math.PI / 2, 0, 0.15]))

  // la salière du vote : verre, sel, capuchon percé
  const verre = tex(16, 16, (g) => { g.fillStyle = '#cfdbe6'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#ffffff'; g.fillRect(0, 6, 16, 10); g.fillStyle = '#eef4fa'; for (let x = 0; x < 16; x += 4) g.fillRect(x, 0, 1, 16) })
  const saliere = group(
    mesh(G.facet(G.cyl(0.24, 0.32, 0.72, 8)), mat({ map: verre }), [0, 0.36, 0]),
    mesh(G.facet(G.cyl(0.25, 0.27, 0.16, 8)), mat({ color: '#d92c1c' }), [0, 0.8, 0]),
    mesh(G.ball(0.25, 8, 5), mat({ color: '#d92c1c' }), [0, 0.87, 0], [0, 0, 0], [1, 0.75, 1]),
  )
  scene.add(plat(rond, 1.3, 0.8, -1.55, 0.05, -1.62))
  scene.add(place(saliere, [-1.85, 0.03, -1.75]))

  // l'assiette et son couvert, au fond
  const assiette = tex(48, 48, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 48, 48); g.fillStyle = '#cfd6e2'; for (let a = 0; a < 200; a++) { const t = a / 200 * Math.PI * 2; g.fillRect(Math.round(24 + Math.cos(t) * 17), Math.round(24 + Math.sin(t) * 17), 1, 1) } const r = rng(4); trait(g, arc(24, 26, 8, 8, -70, 250), '#d92c1c', r, 3); trait(g, [[24, 18], [28, 11]], '#2f8f3a', r, 3) })
  scene.add(plat(rond, 2.2, 2.0, 0.35, 0.02, -2.75))
  scene.add(mesh(new THREE.CircleGeometry(0.92, 14), mat({ map: assiette }), [0.2, 0.06, -2.85], [-Math.PI / 2, 0, 0]))
  for (const x of [-1.0, 1.4]) scene.add(mesh(G.box(0.1, 0.04, 1.4), mat({ color: '#e4eaf2' }), [x, 0.05, -2.85]))

  // le verre de rouge, et l'auréole qu'il a laissée
  const aureole = tex(32, 32, (g) => { g.fillStyle = VIN; const r = rng(7); for (let a = 0; a < 260; a++) { const t = a / 260 * Math.PI * 2; if (r() < 0.86) g.fillRect(Math.round(15 + Math.cos(t) * 12), Math.round(15 + Math.sin(t) * 12), 2, 2) } g.fillRect(3, 27, 2, 2); g.fillRect(28, 25, 2, 3) })
  scene.add(plat(aureole, 0.8, 0.8, 2.42, 0.03, -0.75))
  const calice = group(
    mesh(G.cyl(0.4, 0.42, 0.05, 10), mat({ color: '#dfe8f0' }), [0, 0.03, 0]),
    mesh(G.cyl(0.05, 0.05, 0.6, 6), mat({ color: '#dfe8f0' }), [0, 0.33, 0]),
    mesh(G.facet(G.cyl(0.46, 0.16, 0.5, 9)), mat({ color: '#a51f49' }), [0, 0.86, 0]),
    mesh(G.facet(G.cyl(0.42, 0.46, 0.34, 9, true)), mat({ color: '#e6eff6', side: THREE.DoubleSide }), [0, 1.28, 0]),
    mesh(new THREE.CircleGeometry(0.45, 9), mat({ color: '#6d1230' }), [0, 1.12, 0], [-Math.PI / 2, 0, 0]),
  )
  scene.add(plat(rond, 1.6, 0.9, 2.6, 0.04, -1.75))
  scene.add(place(calice, [2.15, 0, -1.9]))

  const camera = cam(44, [0.1, 5.5, 4.4], [0.05, 0, -0.05], -0.05)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#f0b440', '#e8a93a']),
    overlay: (g) => {
      // le logo, tracé au crayon par toute la table, sur un bout de nappe en papier
      for (let j = 0; j < 50; j++) {
        const y = 199 + j, d = [0, 1, 2, 1][j & 3]
        g.fillStyle = '#5a3410'; if (!j) g.fillRect(5, y - 1, 230, 1); g.fillRect(9 + d, y + 3, 226, 1)
        g.fillStyle = j > 47 ? '#d8cfb6' : '#fdfaf0'; g.fillRect(6 + d, y, 228 - d * 2, 1)
      }
      const r = rng(21), Y = 238
      const lettres = [
        ['#d92c1c', [[[14, 207], [48, 205]], [[31, 206], [30, Y]]]],
        ['#1f5fc4', [[[55, 218], [56, Y]], [[56, 226], [62, 219], [71, 219]]]],
        ['#2f8f3a', [arc(88, 229, 9, 9, -20, -340, 22), [[98, 218], [98, 234], [102, Y]]]],
        ['#1c2340', [[[114, 219], [114, Y]]]],
        [VIN, [[[113, 207], [115, 208]]]],
        ['#ee7411', [[[134, 205], [133, 232], [137, Y], [145, 237]], [[124, 217], [146, 215]]]],
        ['#6a2c9c', [arc(164, 228, 10, 10, -90, 270, 26)]],
        ['#0b8a80', [[[186, 218], [186, Y]], [[186, 226], [192, 218], [200, 218], [204, 224], [204, Y]], [[204, 226], [210, 218], [218, 218], [222, 224], [223, Y]]]],
      ]
      for (const [c, traits] of lettres) for (const t of traits) trait(g, t, c, r, 6)
      idTab(g, 'TBP-015', '#ffd45e')
    },
  }
}

// ======================================================================= QUESTOM
// three.js assombrit les couleurs écrites en hexadécimal ; ici on les veut telles quelles
const vif = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)

// Le guichet est fermé, mais les formulaires sont là : une mer de feuillets
// roses bien alignés, un seul vert, de travers. Le tampon vient de s'abattre
// dessus : LOUCHE.
function questom() {
  const scene = new THREE.Scene()
  setFog(9, 20, '#4a3a6a')
  setLight({ dir: [-0.45, 0.85, 0.5], col: vif('#746c62'), amb: vif('#8e8898') })
  const ROSE = '#f29db0', VERT = '#8fe0b0', ENCRE = '#5a2fc4', NUIT = '#2b2350'
  const plat = (map, w, h, x, y, z, tour = 0, plus = {}) => mesh(new THREE.PlaneGeometry(w, h, 5, 5), mat({ map, ...plus }), [x, y, z], [-Math.PI / 2, 0, tour])

  // le comptoir, sombre, pour que les feuillets s'en détachent
  scene.add(mesh(new THREE.PlaneGeometry(12, 10, 10, 8), mat({ map: tex(16, 16, noisePaint(['#3f5f58', '#3b5a53', '#43655d'], 6)), repeat: [10, 8] }), [0, 0, 0], [-Math.PI / 2, 0, 0]))

  // un feuillet carbone : en-tête, cases à cocher, lignes, talon perforé
  const feuillet = (c, graine) => tex(48, 64, (g, w, h) => {
    const r = rng(graine), fonce = shade(c, 0.62), clair = shade(c, 1.12)
    g.fillStyle = c; g.fillRect(0, 0, w, h)
    g.fillStyle = clair; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h)
    g.fillStyle = shade(c, 0.45); g.fillRect(0, h - 1, w, 1); g.fillRect(w - 1, 0, 1, h)
    g.fillStyle = fonce; g.fillRect(4, 5, 26, 5); g.fillRect(36, 5, 8, 8)
    g.fillStyle = clair; g.fillRect(37, 6, 6, 6)
    for (let y = 17; y < 54; y += 6) {
      g.fillStyle = fonce; g.fillRect(4, y, 4, 4); g.fillRect(11, y + 3, 33, 1)
      g.fillStyle = clair; g.fillRect(5, y + 1, 2, 2)
      g.fillStyle = NUIT; g.fillRect(12, y + 1, 6 + r() * 22 | 0, 1)
    }
    g.fillStyle = fonce; for (let x = 1; x < w; x += 3) g.fillRect(x, 57, 2, 1)
  })
  const roses = [3, 8, 13].map((n) => feuillet(ROSE, n))
  let n = 0
  for (const z of [-1.55, 0.5, 2.55]) for (const x of [-3.1, -1.55, 0, 1.55, 3.1]) scene.add(plat(roses[n++ % 3], 1.42, 1.92, x, 0.02, z))

  // l'ombre tramée
  const ombre = tex(32, 32, (g) => { g.fillStyle = '#2a1c40'; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if ((x + y) % 2) g.fillRect(x, y, 1, 1) })

  // le dossier qui cloche
  scene.add(plat(ombre, 2.0, 2.5, -0.68, 0.03, -0.2, 0.2, { repeat: [2, 3] }))
  const dossier = group(
    plat(feuillet(VERT, 5), 1.95, 2.45, 0, 0, 0, 0, { emissive: 0.25 }),
  )
  scene.add(place(dossier, [-0.8, 0.06, -0.3], [0, 0.2, 0]))

  // le tampon : semelle d'encre, bloc, collerette de laiton, manche tourné
  const lustre = tex(16, 16, (g) => { g.fillStyle = '#6a3fd8'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#a184ff'; g.fillRect(3, 0, 2, 16); g.fillStyle = '#4b2fa3'; g.fillRect(9, 0, 5, 16) })
  const violet = () => mat({ map: lustre })
  const tampon = group(
    mesh(G.box(1.5, 0.14, 0.86), mat({ color: vif('#241545') }), [0, 0.07, 0]),
    mesh(G.box(1.62, 0.34, 0.98), mat({ color: vif('#7446e8') }), [0, 0.31, 0]),
    mesh(G.facet(G.cyl(0.3, 0.44, 0.16, 10)), mat({ color: vif('#f0c050') }), [0, 0.56, 0]),
    mesh(G.cyl(0.17, 0.27, 0.62, 10), violet(), [0, 0.95, 0]),
    mesh(G.cyl(0.36, 0.17, 0.26, 10), violet(), [0, 1.36, 0]),
    mesh(G.ball(0.42, 10, 7), violet(), [0, 1.66, 0], [0, 0, 0], [1, 0.82, 1]),
  )
  scene.add(plat(ombre, 1.7, 1.1, 1.0, 0.09, -0.35, -0.15, { repeat: [2, 1] }))
  scene.add(place(tampon, [0.78, 0.6, -0.6], [0.12, -0.25, -0.24], 1.06))

  // le guichet : un mur vert d'administration, la vitre éteinte, la pancarte
  const mur = tex(32, 32, (g) => { noisePaint(['#7fae93', '#7caa90', '#83b297'], 2)(g, 32, 32); g.fillStyle = '#5f8d75'; g.fillRect(0, 31, 32, 1); g.fillRect(31, 0, 1, 32) })
  scene.add(mesh(new THREE.PlaneGeometry(12, 5, 12, 5), mat({ map: mur, repeat: [9, 4] }), [0, 2.5, -2.75]))
  scene.add(mesh(G.box(2.5, 2.6, 0.1), mat({ color: vif('#f4e6c8') }), [-0.25, 1.4, -2.72]))
  scene.add(mesh(G.plane(2.2, 2.3), mat({ map: tex(32, 32, (g) => { g.fillStyle = NUIT; g.fillRect(0, 0, 32, 32); g.fillStyle = '#41367a'; for (let y = 0; y < 32; y++) { g.fillRect(6 + (31 - y >> 1), y, 4, 1); g.fillRect(12 + (31 - y >> 1), y, 1, 1) } }), emissive: 0.6 }), [-0.25, 1.35, -2.65]))
  scene.add(mesh(G.plane(1.5, 0.6), mat({ map: tex(48, 18, (g) => { g.fillStyle = '#fdf1ea'; g.fillRect(0, 0, 48, 18); g.fillStyle = '#c8344c'; g.fillRect(0, 0, 48, 2); g.fillRect(0, 16, 48, 2); crispText(g, 'FERME', 24, 9, '8px PS2P', '#c8344c'); g.fillRect(37, 3, 2, 1) }), emissive: 0.7 }), [-0.45, 1.55, -2.55], [0, 0, 0.08]))

  // les piles, bien trop hautes, une couleur par feuillet carbone
  const pile = (x, z, nb, graine) => {
    const r = rng(graine), o = new THREE.Group()
    for (let k = 0; k < nb; k++) {
      const c = [ROSE, VERT, '#fdf1ea', ROSE, VERT][k % 5], e = 0.13 + r() * 0.08
      o.add(mesh(G.box(1.25, e, 1.0), mat({ color: vif(c) }), [Math.sin(k * 0.55 + graine) * 0.1 + (r() - 0.5) * 0.1, k * 0.175 + 0.09, 0], [0, (r() - 0.5) * 0.4, 0]))
    }
    return place(o, [x, 0, z])
  }
  scene.add(pile(-2.3, -1.85, 13, 4), pile(2.15, -1.95, 9, 9))

  const camera = cam(43, [0.1, 4.1, 5.0], [0, 0.42, -0.25], 0.04)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#2b2350']),
    // la marque du tampon, posée au pixel avant le tramage pour rester lisible
    after3D: (g) => {
      const a = -0.13, cx = 80, cy = 153, encre = '#4b22c0', r = rng(31), police = '27px BarlowB'
      for (let y = 120; y < 190; y++) for (let x = 20; x < 140; x++) {
        const u = (x - cx) * Math.cos(a) + (y - cy) * Math.sin(a), v = -(x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)
        const bord = Math.min(43 - Math.abs(u), 15 - Math.abs(v))
        if (bord >= 0 && bord < 2.4 && r() > 0.06) { g.fillStyle = encre; g.fillRect(x, y, 1, 1) }
      }
      paintMask(g, textMask('LOUCHE', police, cx + 1, cy + 9, { align: 'center', rotate: a, scaleX: 74 / textWidth('LOUCHE', police) }), vif(encre))
    },
    overlay: (g) => {
      // le logo est un coup de tampon : un pavé d'encre, les lettres en réserve
      const a = -0.05, r = rng(8)
      for (let y = 190; y < 256; y++) for (let x = 0; x < W; x++) {
        const u = (x - 120) * Math.cos(a) + (y - 222) * Math.sin(a), v = -(x - 120) * Math.sin(a) + (y - 222) * Math.cos(a)
        const bord = Math.min(112 - Math.abs(u), 25 - Math.abs(v))
        if (bord < -3) continue
        const c = bord < 0 ? '#fdf1ea' : bord < 3 ? '#4b22c0' : bord < 5 ? '#fdf1ea' : '#4b22c0'
        g.fillStyle = bord >= 0 && r() < 0.012 ? '#8a6ae0' : c; g.fillRect(x, y, 1, 1)
      }
      const police = '44px SansB', larg = textWidth('QUESTOM', police)
      logo(g, textMask('QUESTOM', police, 120, 238, { align: 'center', rotate: a, scaleX: 200 / larg }), { fill: [[0, '#ffffff'], [0.6, '#ffe3e6'], [0.8, '#ffc2cc']], outline: '#1c0a5a', extrude: { dx: 1, dy: 1, n: 2, color: '#1c0a5a' } })
      idTab(g, 'TBP-016', '#ffb3c0')
    },
  }
}

// ======================================================================= CENTOM
// Une ruelle blanche au bord de la mer. Sur le fil, le linge va du plus petit au
// plus grand, chacun son numéro... et la grande chemise rouge s'est glissée au
// milieu des petits.
function centom() {
  const scene = new THREE.Scene()
  setFog(200, 400, '#8fcbe6')
  setLight({ dir: [-0.5, 0.75, 0.75], col: vif('#847a62'), amb: vif('#a4adbf') })
  // les façades : chaux, volets, linteaux, un pot sur l'appui
  const facade = (volet, graine) => tex(96, 128, (g, w, h) => {
    g.fillStyle = '#fff8e8'; g.fillRect(0, 0, w, h); const r = rng(graine); g.fillStyle = '#f3e8d0'; for (let k = 0; k < 70; k++) g.fillRect(r() * w | 0, r() * h | 0, 2 + r() * 3 | 0, 1)
    g.fillStyle = '#d9743c'; g.fillRect(0, 0, w, 5); g.fillStyle = '#a84e22'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, 5); g.fillRect(0, 5, w, 1)
    g.fillStyle = '#e2d3b4'; g.fillRect(0, 6, w, 3)
    for (const y of [22, 74]) for (const x of [8, 38, 68]) {
      g.fillStyle = '#d8c8a8'; g.fillRect(x - 1, y - 3, 22, 34)
      g.fillStyle = '#1d3a58'; g.fillRect(x + 5, y, 10, 28)
      for (const vx of [x - 2, x + 14]) { g.fillStyle = volet; g.fillRect(vx, y, 8, 28); g.fillStyle = shade(volet, 0.6); for (let k = 2; k < 27; k += 3) g.fillRect(vx + 1, y + k, 6, 1) }
      g.fillStyle = '#c98a4a'; g.fillRect(x + 1, y + 28, 18, 3)
      g.fillStyle = '#3f9a4c'; g.fillRect(x + 3, y + 23, 14, 5); g.fillStyle = '#f7cf4a'; g.fillRect(x + 5, y + 23, 2, 2); g.fillRect(x + 11, y + 24, 2, 2)
    }
  })
  scene.add(mesh(new THREE.PlaneGeometry(9, 10.5, 12, 10), mat({ map: facade('#2f86c8', 3) }), [-2.8, 0.75, -1.5], [0, Math.PI / 2, 0]))
  scene.add(mesh(new THREE.PlaneGeometry(9, 9.2, 12, 10), mat({ map: facade('#3aa08a', 7) }), [2.8, 0.1, -1.5], [0, -Math.PI / 2, 0]))
  // la mer et une voile
  const mer = tex(32, 32, (g) => { g.fillStyle = '#2f8fc4'; g.fillRect(0, 0, 32, 32); const r = rng(5); for (let k = 0; k < 26; k++) { g.fillStyle = r() < 0.5 ? '#5fb4dc' : '#2680b4'; g.fillRect(r() * 32 | 0, r() * 32 | 0, 7, 1) } })
  scene.add(mesh(new THREE.PlaneGeometry(200, 120, 10, 10), mat({ map: mer, repeat: [40, 14], emissive: 0.6 }), [0, -3, -50], [-Math.PI / 2, 0, 0]))

  scene.add(mesh(new THREE.ConeGeometry(1.5, 4.4, 3), mat({ color: vif('#fffdf4'), emissive: 0.8 }), [2.6, 0.3, -42], [0, 0.4, 0]))
  scene.add(mesh(G.box(3.4, 0.7, 0.8), mat({ color: vif('#17334a') }), [2.6, -2.1, -42]))

  // le fil : une corde un peu détendue
  const filY = (x) => 3.72 + 0.045 * x * x
  for (let k = 0; k < 14; k++) { const x0 = -2.8 + k * 0.4, x1 = x0 + 0.4, y0 = filY(x0), y1 = filY(x1); scene.add(mesh(G.box(0.42, 0.05, 0.05), mat({ color: vif('#4a3524') }), [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(y1 - y0, 0.4)])) }

  // un vêtement : une silhouette peinte, cernée, sur un drap que le vent gonfle
  const forme = (g, c, ...pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill() }
  const linge = (l, h, peint, cerne) => {
    const map = tex(Math.round(l * 40), Math.round(h * 40), (g, w, hh) => {
      peint(g, w, hh)
      const im = g.getImageData(0, 0, w, hh), d = im.data, a = new Uint8Array(w * hh), c = new THREE.Color(cerne)
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 127 ? 1 : 0
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; d[i * 4 + 3] = a[i] * 255; if (!a[i]) continue
        if (!x || !y || x === w - 1 || y === hh - 1 || !a[i - 1] || !a[i + 1] || !a[i - w] || !a[i + w]) { d[i * 4] = c.r * 255; d[i * 4 + 1] = c.g * 255; d[i * 4 + 2] = c.b * 255 }
      }
      g.putImageData(im, 0, 0)
    })
    const geo = new THREE.PlaneGeometry(l, h, 6, 6), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) { const bas = 0.5 - p.getY(i) / h; p.setZ(i, Math.sin(p.getX(i) / l * 7 + bas * 2) * 0.16 * (0.3 + bas)) }
    geo.computeVertexNormals()
    return mesh(geo, mat({ map, side: THREE.DoubleSide, emissive: 0.25 }))
  }
  const ROUGE = '#ee3a22'
  const plis = (g, c, xs, y0, y1) => { g.fillStyle = c; for (const x of xs) g.fillRect(x | 0, y0, 2, y1 - y0) }
  const garde = [
    // la chaussette, 4
    ['4', -2.42, 0.6, 0.95, (g, w, h) => { forme(g, '#f7b92e', [3, 0], [15, 0], [15, 21], [23, 29], [23, 36], [11, 37], [3, 27]); g.fillStyle = '#fff8e8'; g.fillRect(3, 0, 12, 4); g.fillRect(3, 10, 12, 3); g.fillStyle = '#d88a14'; g.fillRect(3, 4, 12, 1) }, '#7a4a08'],
    // l'intruse : la chemise rouge, 88
    ['88', -1.3, 1.5, 2.2, (g, w, h) => {
      forme(g, ROUGE, [18, 0], [42, 0], [52, 6], [60, 46], [49, 49], [45, 28], [45, 86], [15, 86], [15, 28], [11, 49], [0, 46], [8, 6])
      plis(g, '#b8200f', [21, 38], 34, 84); plis(g, '#ff7a5c', [17], 12, 80)
      forme(g, '#b8200f', [20, 0], [40, 0], [30, 14]); forme(g, '#ff7a5c', [18, 0], [23, 0], [29, 12], [24, 14]); forme(g, '#ff7a5c', [42, 0], [37, 0], [31, 12], [36, 14])
      g.fillStyle = '#fff8e8'; for (let y = 20; y < 82; y += 11) g.fillRect(29, y, 3, 3)
    }, '#6a0d06'],
    // la culotte courte, 23
    ['23', -0.12, 0.85, 0.95, (g, w, h) => { forme(g, '#24508e', [3, 0], [31, 0], [34, 36], [20, 37], [17, 18], [14, 37], [0, 36]); g.fillStyle = '#f7cf4a'; g.fillRect(3, 0, 28, 4); plis(g, '#1a3c70', [8, 25], 8, 34); g.fillStyle = '#6a94cc'; g.fillRect(4, 8, 2, 24) }, '#0d1f3c'],
    // la marinière, 51
    ['51', 0.9, 1.05, 1.45, (g, w, h) => { forme(g, '#fffdf4', [11, 0], [31, 0], [42, 7], [40, 24], [32, 22], [32, 57], [10, 57], [10, 22], [2, 24], [0, 7]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#2a6cb4'; for (let y = 9; y < 56; y += 7) g.fillRect(0, y, w, 3); g.globalCompositeOperation = 'source-over'; forme(g, '#b9c8d8', [15, 0], [27, 0], [21, 5]) }, '#17334a'],
    // la grande chemise de nuit, 97
    ['97', 2.02, 1.2, 2.5, (g, w, h) => { forme(g, '#a8dcc0', [14, 0], [34, 0], [47, 8], [45, 30], [35, 28], [46, 98], [2, 98], [13, 28], [3, 30], [1, 8]); plis(g, '#78b898', [14, 24, 35], 44, 94); plis(g, '#d4f4e0', [19, 30], 40, 94); g.fillStyle = '#fffdf4'; g.fillRect(4, 92, 40, 4); g.fillRect(14, 28, 21, 3); forme(g, '#5f9c80', [18, 0], [30, 0], [24, 8]) }, '#1d5844'],
  ]
  const bois = mat({ color: vif('#e0a860') }), etiquettes = []
  garde.forEach(([num, x, l, h, peint, cerne], i) => {
    const y = filY(x), o = linge(l, h, peint, cerne)
    scene.add(place(o, [x, y - h / 2 + 0.03, 0.06], [0, 0, [0.05, -0.05, 0.03, -0.03, 0.03][i]]))
    for (const s of [-1, 1]) scene.add(mesh(G.box(0.08, 0.26, 0.12), bois, [x + s * l * (i ? 0.2 : 0.12) - (i ? 0 : 0.07), y + 0.06, 0.12]))
    etiquettes.push([num, new THREE.Vector3(x, y - h, 0.2), i === 1])
  })

  const camera = cam(44, [0, 1.2, 8], [0, 1.85, 0], -0.03)
  const CHIFFRES = { 1: ['.X.', 'XX.', '.X.', '.X.', 'XXX'], 2: ['XXX', '..X', 'XXX', 'X..', 'XXX'], 3: ['XXX', '..X', 'XXX', '..X', 'XXX'], 4: ['X.X', 'X.X', 'XXX', '..X', '..X'], 5: ['XXX', 'X..', 'XXX', '..X', 'XXX'], 7: ['XXX', '..X', '..X', '.X.', '.X.'], 8: ['XXX', 'X.X', 'XXX', 'X.X', 'XXX'], 9: ['XXX', 'X.X', 'XXX', '..X', 'XXX'] }
  return {
    scene, camera,
    bg: (g) => {
      bands(g, ['#3f9ed4', '#54acdc', '#6cbae2', '#88c9e8', '#a6d8ee', '#c6e8f4'], 0, 165); g.fillRect(0, 165, W, H)
      // le soleil et un nuage, en aplats
      for (const [rad, c] of [[15, '#d8f0f0'], [11, '#fff3c0'], [8, '#ffffff']]) { g.fillStyle = c; for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y)); g.fillRect(104 - w, 24 + y, w * 2, 1) } }
    },
    // les étiquettes, posées au pixel avant le tramage pour que les nombres restent nets
    after3D: (g) => {
      for (const [num, p, intrus] of etiquettes) {
        const v = p.clone().project(camera), x = Math.round((v.x + 1) * W / 2), y = Math.round((1 - v.y) * H / 2) + 3, l = num.length * 8 + 6
        g.fillStyle = '#17334a'; g.fillRect(x, y - 7, 1, 8); g.fillRect(x - l / 2 - 1, y, l + 2, 18)
        g.fillStyle = intrus ? '#fff27a' : '#fffdf4'; g.fillRect(x - l / 2, y + 1, l, 16)
        ;[...num].forEach((c, i) => sprite(g, CHIFFRES[c], x - l / 2 + 4 + i * 8, y + 4, intrus ? '#c8200e' : '#17334a', 2))
      }
    },
    overlay: (g) => {
      // le logo grandit de lettre en lettre, comme les nombres
      const tailles = [45, 47, 50, 53, 57, 62], mot = 'CENTOM'
      const larg = [...mot].map((c, i) => textWidth(c, `${tailles[i]}px BookmanD`)), k = 212 / larg.reduce((a, b) => a + b, 0)
      let x = 8
      const m = maskOr(...[...mot].map((c, i) => { const o = textMask(c, `${tailles[i]}px BookmanD`, x, 243, { scaleX: k }); x += larg[i] * k + 2; return o }))
      logo(g, m, { fill: [[0, '#ffffff'], [0.5, '#fff3d0'], [0.78, '#ffd98a']], outline: '#17334a', outlineR: 2, extrude: { dx: 1, dy: 1, n: 3, color: '#17334a' } })
      idTab(g, 'TBP-017', '#a6e0f8')
    },
  }
}

// ======================================================================= CADRANTOM
// Le poste de la cuisine, le soir. Seul le cadran éclaire : la bonne fréquence y
// se devine en tranches vertes, et l'aiguille rouge est presque dessus.
function cadrantom() {
  const scene = new THREE.Scene()
  setFog(9, 16, '#08201e')
  setLight({ dir: [-0.5, 0.7, 0.8], col: vif('#94896f'), amb: vif('#6c7470'), point: [0, 2.3, 1.5], pcol: vif('#4a3410'), range: 4 })
  const CREME = '#f4e6c4', ROUGE = '#e8301f'

  // la crédence en carreaux et le plan de travail
  const carreau = tex(16, 16, (g) => { g.fillStyle = '#1f7a70'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#2f9688'; g.fillRect(1, 1, 13, 1); g.fillRect(1, 1, 1, 13); g.fillStyle = '#0c3632'; g.fillRect(15, 0, 1, 16); g.fillRect(0, 15, 16, 1) })
  scene.add(mesh(new THREE.PlaneGeometry(10, 7, 16, 12), mat({ map: carreau, repeat: [16, 11.2] }), [0, 3.2, -1.5]))
  const plan = tex(32, 32, (g) => { noisePaint(['#8a5a34', '#845530', '#905f38'], 3)(g, 32, 32); g.fillStyle = '#5e3a1e'; for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 32, 1) })
  scene.add(mesh(new THREE.PlaneGeometry(10, 6, 14, 8), mat({ map: plan, repeat: [5, 4] }), [0, 0, 1.4], [-Math.PI / 2, 0, 0]))

  // la coque : une arche de bakélite, chanfreinée
  const arche = (r, bas, haut) => { const s = new THREE.Shape(); s.moveTo(-r, bas); s.lineTo(r, bas); s.lineTo(r, haut); s.absarc(0, haut, r, 0, Math.PI, false); s.lineTo(-r, bas); return s }
  const bloc = (r, bas, haut, prof, c, z) => mesh(new THREE.ExtrudeGeometry(arche(r, bas, haut), { depth: prof, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2, curveSegments: 12 }), mat({ color: vif(c) }), [0, 0, z])
  scene.add(bloc(1.5, 0.2, 1.45, 0.95, CREME, -1.15))
  scene.add(bloc(1.56, 0.22, 1.45, 0.12, '#b8452c', -0.75))
  scene.add(mesh(G.box(2.9, 0.14, 1.1), mat({ color: vif('#4a2014') }), [0, 0.07, -0.6]))

  // le cadran
  const RC = 1.27, YC = 1.42, CIBLE = 58, tw = 152, th = 76
  const cadran = tex(tw, th, (g) => {
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const dx = x + 0.5 - tw / 2, dy = th - y - 0.5, d = Math.hypot(dx, dy); if (d > 75.5) continue
      const a = Math.atan2(dy, dx) * 180 / Math.PI, e = Math.abs(a - CIBLE)
      let c = d < 34 ? '#fff6c8' : d < 54 ? '#ffe698' : '#ffd368'
      if (d < 60 && d > 17) c = e < 5 ? '#0f4f4a' : e < 14 ? '#1f9c8c' : e < 23 ? '#86d8b4' : c
      if (d > 72) c = '#13322f'
      else if (d > 63) { const t = ((a + 0.01) % 9), u = Math.min(t, 9 - t) * d * Math.PI / 180; if (u < (Math.round(a / 9) % 5 ? 0.7 : 1.4) && (d > 66 || !(Math.round(a / 9) % 5))) c = '#13322f' }
      if (d > 60 && d < 61.2) c = '#13322f'
      g.fillStyle = c; g.fillRect(x, y, 1, 1)
    }
  })
  scene.add(mesh(new THREE.PlaneGeometry(RC * 2, RC, 8, 4), mat({ map: cadran, emissive: 0.9 }), [0, YC + RC / 2, 0.0]))
  scene.add(mesh(new THREE.TorusGeometry(RC + 0.02, 0.06, 5, 18, Math.PI), mat({ color: vif('#d8a040') }), [0, YC, -0.01]))
  // l'aiguille et son moyeu
  const aig = new THREE.Group(); aig.add(mesh(G.box(1.2, 0.075, 0.05), mat({ color: vif(ROUGE), emissive: 0.7 }), [0.6, 0, 0]))
  scene.add(place(aig, [0, YC + 0.03, 0.08], [0, 0, 76 * Math.PI / 180]))
  scene.add(mesh(G.cyl(0.16, 0.16, 0.12, 10), mat({ color: vif('#13322f') }), [0, YC + 0.03, 0.08], [Math.PI / 2, 0, 0]))
  // la réglette sous le cadran
  scene.add(mesh(new THREE.PlaneGeometry(2.7, 0.26, 6, 1), mat({ map: tex(160, 14, (g, w, h) => { g.fillStyle = '#13322f'; g.fillRect(0, 0, w, h); crispText(g, 'FROID', 5, 8, '8px PS2P', '#7fe0e8', 'left'); crispText(g, 'CHAUD', w - 4, 8, '8px PS2P', '#ff9a5c', 'right') }), emissive: 0.7 }), [0, YC - 0.13, 0.01]))

  // le haut-parleur : des ouïes de part et d'autre du bouton
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) scene.add(mesh(G.box(0.72 - (k === 0 || k === 4 ? 0.12 : 0), 0.075, 0.06), mat({ color: vif('#3a1c12') }), [s * 1.0, 0.36 + k * 0.16, -0.08]))

  // le bouton cranté
  const bouton = new THREE.Group()
  bouton.add(mesh(G.facet(G.cyl(0.46, 0.5, 0.1, 16)), mat({ color: vif('#d8a040') }), [0, 0, 0]))
  bouton.add(mesh(G.facet(G.cyl(0.36, 0.38, 0.36, 14)), mat({ color: vif('#1f6d66') }), [0, 0.2, 0]))
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; bouton.add(mesh(G.box(0.09, 0.34, 0.09), mat({ color: vif('#2c9084') }), [Math.cos(a) * 0.38, 0.2, Math.sin(a) * 0.38], [0, -a, 0])) }
  bouton.add(mesh(new THREE.CircleGeometry(0.29, 12), mat({ color: vif('#3fb0a0') }), [0, 0.39, 0], [-Math.PI / 2, 0, 0]))
  bouton.add(mesh(G.box(0.08, 0.03, 0.26), mat({ color: vif('#fff6d8'), emissive: 0.8 }), [0.05, 0.41, -0.14], [0, -0.35, 0]))
  scene.add(place(bouton, [0, 0.7, -0.02], [Math.PI / 2, 0, 0]))

  // une tasse, oubliée là
  const tasse = group(
    mesh(G.facet(G.cyl(0.27, 0.2, 0.44, 9)), mat({ color: vif('#f4f0e4') }), [0, 0.24, 0]),
    mesh(new THREE.CircleGeometry(0.23, 9), mat({ color: vif('#3a1c0c') }), [0, 0.47, 0], [-Math.PI / 2, 0, 0]),
    mesh(new THREE.TorusGeometry(0.13, 0.04, 4, 8), mat({ color: vif('#f4f0e4') }), [0.28, 0.26, 0]),
  )
  scene.add(place(tasse, [1.72, 0, 0.35], [0, -1.1, 0]))

  const camera = cam(35, [-1.0, 2.1, 6.9], [0.03, 1.2, -0.3], -0.02)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#08201e']),
    overlay: (g) => {
      // le logo est la glace d'un cadran : une bande éclairée, sa graduation, l'aiguille
      const y0 = 201
      g.fillStyle = '#0a1c1a'; g.fillRect(0, y0 - 3, W, H - y0 + 3)
      ;[['#fff2b8', 0], ['#ffe390', 12], ['#ffd06a', 26], ['#f7b848', 40]].forEach(([c, d]) => { g.fillStyle = c; g.fillRect(0, y0 + d, W, 14) })
      g.fillStyle = '#0a1c1a'; g.fillRect(0, y0 + 50, W, 8)
      g.fillStyle = '#13322f'; for (let x = 4, k = 0; x < W; x += 6, k++) g.fillRect(x, y0, k % 5 ? 1 : 2, k % 5 ? 3 : 6)
      const police = '46px C059BI', k = 222 / textWidth('Cadrantom', police)
      logo(g, textMask('Cadrantom', police, 8, 243, { scaleX: k }), { fill: [[0, '#1f7a70'], [0.45, '#17564f'], [0.7, '#0f3632']], outline: '#fff6d0', outlineR: 1 })
      g.fillStyle = '#7a120a'; g.fillRect(150, y0 - 3, 1, 12); g.fillStyle = ROUGE; g.fillRect(147, y0 - 3, 3, 12)
      idTab(g, 'TBP-018', '#ffd98a')
    },
  }
}

export const SCENES = { belotom, wolfenstom, lutom, mastommind, bataillotom, yamstom, motustom, puzzlotom, garoutom, undertom, teamtom, traitom, questom, centom, cadrantom, pyralinks }

// ============================================================ PYRALINKS (TBP-019)
// Le plateau : une grille de braises où deux chemins allumés relient les paires.
function pyralinks() {
  const scene = new THREE.Scene()
  setFog(7, 16, '#140c08')
  setLight({ dir: [-0.4, 0.8, 0.7], col: vif('#c88a58'), amb: vif('#3a2a22'), point: [0, 3.2, 1.2], pcol: vif('#7a3410'), range: 6 })

  // le foyer : un plan de suie brisée
  const suie = tex(64, 64, (g) => {
    noisePaint(['#1d1410', '#221813', '#180f0c'], 5)(g, 64, 64)
    g.fillStyle = '#120b08'; for (let k = 0; k < 14; k++) g.fillRect(rng(k + 1)() * 64 | 0, rng(k + 9)() * 64 | 0, 3, 1)
  })
  scene.add(mesh(new THREE.PlaneGeometry(20, 20, 12, 12), mat({ map: suie, repeat: [5, 5] }), [0, -0.12, -1], [-Math.PI / 2, 0, 0]))

  // la grille de braises éteintes
  const N = 5, PAS = 0.62
  const cendre = mat({ color: vif('#2a1e18') })
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x
    scene.add(mesh(G.box(PAS * 0.86, 0.1, PAS * 0.86), cendre, [(x - (N - 1) / 2) * PAS, 0, (y - (N - 1) / 2) * PAS]))
  }
  // un chemin allumé : des tampons de braise, du 4 en haut à droite au 4 en bas à gauche
  const chemin = (cases) => {
    for (const [x, y] of cases) {
      const px = (x - (N - 1) / 2) * PAS, pz = (y - (N - 1) / 2) * PAS
      scene.add(mesh(G.box(PAS * 0.86, 0.06, PAS * 0.86), mat({ color: vif('#e2703a'), emissive: 0.9 }), [px, 0.06, pz]))
    }
    // les liens qui sautent de case en case, un peu de feu au milieu
    for (let k = 0; k < cases.length - 1; k++) {
      const [ax, ay] = cases[k], [bx, by] = cases[k + 1]
      const px = ((ax - (N - 1) / 2) * PAS + (bx - (N - 1) / 2) * PAS) / 2
      const pz = ((ay - (N - 1) / 2) * PAS + (by - (N - 1) / 2) * PAS) / 2
      scene.add(mesh(G.box(0.16, 0.16, 0.16), mat({ color: vif('#ffb45e'), emissive: 1 }), [px, 0.1, pz]))
    }
  }
  chemin([[3, 0], [3, 1], [2, 1], [1, 1], [1, 2]])
  chemin([[0, 3], [1, 3], [1, 4], [2, 4]])
  chemin([[4, 4], [3, 4]])

  // les nombres posés au bout des chemins, gravés dans des disques
  const etiquettes = [
    ['4', 3, 0], ['4', 1, 2], ['3', 0, 3], ['3', 2, 4], ['2', 4, 4], ['2', 3, 4],
  ]
  for (const [t, x, y] of etiquettes) {
    const disque = tex(24, 24, (g) => {
      g.fillStyle = '#0d0806'; g.beginPath(); g.arc(12, 12, 11, 0, Math.PI * 2); g.fill()
      crispText(g, t, 12, 16, '10px PS2P', '#ffb45e')
    })
    scene.add(mesh(new THREE.CircleGeometry(0.2, 10), mat({ map: disque, emissive: 0.85 }), [(x - (N - 1) / 2) * PAS, 0.12, (y - (N - 1) / 2) * PAS], [-Math.PI / 2, 0, 0]))
  }

  // une étincelle qui monte, pour dire que ça vit
  for (const [x, y, s] of [[2.4, 1.1, 0.07], [-1.9, 1.7, 0.05], [0.7, 2.3, 0.06], [-2.6, 0.8, 0.05]]) {
    scene.add(mesh(G.box(s, s, s), mat({ color: vif('#ffb45e'), emissive: 1 }), [x, y, 0.4]))
  }

  const camera = cam(38, [2.6, 3.4, 3.6], [0, -0.1, -0.4], -0.03)
  return {
    scene, camera,
    bg: (g) => bands(g, ['#0d0806', '#140c08', '#1d120c']),
    overlay: (g) => {
      const y0 = 196
      g.fillStyle = '#0d0806'; g.fillRect(0, y0 - 3, W, H - y0 + 3)
      ;[['#ff8a3c', 0], ['#ff9a4e', 12], ['#ffb45e', 26], ['#ffc878', 40]].forEach(([c, d]) => { g.fillStyle = c; g.fillRect(0, y0 + d, W, 14) })
      g.fillStyle = '#0d0806'; g.fillRect(0, y0 + 50, W, 8)
      const police = '34px Michroma', k = 216 / textWidth('PYRALINKS', police)
      logo(g, textMask('PYRALINKS', police, 8, 240, { scaleX: k }), { fill: [[0, '#3a180c'], [0.4, '#7a2c12'], [0.75, '#c8501e']], outline: '#ffd9a0', outlineR: 1 })
      idTab(g, 'TBP-019', '#ffb45e')
    },
  }
}

// ============================================================ DÉCOR DU HUB (320×180)
function decor() {
  const scene = new THREE.Scene()
  setFog(40, 230, '#5fbfae')
  setLight({ dir: [-0.5, 0.5, -0.6], col: '#9fe0d0', amb: '#1c3a48', point: [0, 0, 0], pcol: '#000000', range: 1 })
  const sol = tex(32, 32, (g) => { g.fillStyle = '#06301e'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#0a3f28'; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16); g.fillStyle = '#5fe8a0'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 0, 1, 32) })
  scene.add(mesh(new THREE.PlaneGeometry(400, 400, 40, 40), mat({ map: sol, repeat: [100, 100] }), [0, 0, -150], [-Math.PI / 2, 0, 0]))
  // crêtes low-poly en trois plans, de plus en plus pâles avec la distance
  const R = rng(17)
  const crete = (z, hmax, col, seed) => {
    const r = rng(seed), n = 26, geo = new THREE.BufferGeometry(), v = []
    let prev = [-160, 0]
    for (let i = 1; i <= n; i++) {
      const x = -160 + i * (320 / n), y = (0.25 + r() * 0.75) * hmax * (Math.abs(x) < 30 ? 0.45 : 1)
      v.push(prev[0], 0, 0, x, 0, 0, x, y, 0, prev[0], 0, 0, x, y, 0, prev[0], prev[1], 0)
      prev = [x, y]
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals()
    const uv = new Float32Array(v.length / 3 * 2); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    // normales vers la caméra, légèrement penchées pour accrocher la lumière
    const nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, (r() - 0.5) * 0.8, 0.3 + r() * 0.5, 1)
    return mesh(geo, mat({ color: col, side: THREE.DoubleSide }), [0, 0, z])
  }
  scene.add(crete(-160, 30, '#3a7f9a', 3))
  scene.add(crete(-110, 18, '#1f5a6e', 5))
  scene.add(crete(-70, 8, '#0f3e3a', 9))
  // quelques monolithes au loin, pour la profondeur (rien au centre : le rack y vit)
  for (const [x, z, h] of [[-46, -60, 9], [-38, -85, 14], [52, -70, 11], [64, -95, 18], [-80, -100, 12], [30, -120, 8]]) scene.add(mesh(G.box(3, h, 3), mat({ color: '#2a7a80' }), [x, h / 2, z], [0, R() * 1.5, 0]))
  const camera = cam(50, [0, 6, 20], [0, 5.2, -40], 0)
  return {
    scene, camera,
    bg: (g) => {
      bands(g, ['#062038', '#0a3050', '#0f4466', '#165a7a', '#227a8e', '#3a9aa0', '#5fbfae', '#9fe0c8'], 0, Math.round(H * 0.56))
      const r = rng(4); g.fillStyle = '#bfefff'; for (let i = 0; i < 26; i++) g.fillRect(Math.floor(r() * W), Math.floor(r() * H * 0.25), 1, 1)
      // soleil bas en aplats concentriques (pas de halo flou)
      const sx = Math.round(W * 0.68), sy = Math.round(H * 0.4)
      for (const [rad, col] of [[22, '#7fd8c0'], [15, '#bff4dc'], [10, '#f2fff4']]) { g.fillStyle = col; for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y)); g.fillRect(sx - w, sy + y, w * 2, 1) } }
    },
    post: { amp: 1.4 },
    overlay: () => {},
  }
}
SCENES.decor = decor
