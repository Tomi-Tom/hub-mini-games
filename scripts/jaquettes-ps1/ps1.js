// Boîte à outils « PS1 pour de vrai » : shader à sommets aimantés, UV affines,
// éclairage par sommet, brouillard ; textures minuscules au plus-proche ;
// post-traitement 15 bits + tramage Bayer 4×4 ; logos tramés au pixel.
import * as THREE from '/node_modules/three/build/three.module.js'
export { THREE }

export let W = 240, H = 256
export function setSize(w, h) { W = w; H = h; L.uRes.value.set(w, h); if (renderer) { renderer.domElement.width = w; renderer.domElement.height = h; renderer.setSize(w, h, false) } }

// ---------- aléatoire déterministe ----------
export function rng(seed = 1) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

// ---------- couleurs ----------
export const hex = (c) => new THREE.Color(c)
export function shade(c, k) { const o = new THREE.Color(c); o.multiplyScalar(k); return '#' + o.getHexString() }

// ---------- textures minuscules ----------
export function tex(w, h, paint, { repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false
  paint(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter
  t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat)
  t.canvas = c
  return t
}
// bruit par pixel, palette restreinte
export function noisePaint(cols, seed = 3) {
  return (g, w, h) => { const r = rng(seed); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, 1, 1) } }
}
// les polices que la machine n'a pas : s'en servir est une erreur, pas un repli
export const policesAbsentes = new Set()
function verifiePolice(font) { for (const f of policesAbsentes) if (new RegExp(`\\b${f}\\b`).test(font)) throw new Error(`police absente de cette machine : ${f}`) }
// texte net au pixel sur une texture (seuil d'alpha)
export function crispText(g, text, x, y, font, color, align = 'center') {
  verifiePolice(font)
  const w = g.canvas.width, h = g.canvas.height
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const t = c.getContext('2d'); t.font = font; t.textAlign = align; t.textBaseline = 'middle'; t.fillStyle = '#fff'; t.fillText(text, x, y)
  const d = t.getImageData(0, 0, w, h).data
  g.fillStyle = color
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 120) g.fillRect(i, j, 1, 1)
}

// ---------- le matériau PS1 ----------
export const L = {
  uRes: { value: new THREE.Vector2(W, H) },
  uSnap: { value: 1.0 },
  uLightDirV: { value: new THREE.Vector3(0, 1, 0) },
  uLightCol: { value: new THREE.Color(1, 1, 1) },
  uAmb: { value: new THREE.Color(0.3, 0.3, 0.3) },
  uPointPosV: { value: new THREE.Vector3() },
  uPointCol: { value: new THREE.Color(0, 0, 0) },
  uPointRange: { value: 10 },
  uFogNear: { value: 5 }, uFogFar: { value: 30 },
  uFogCol: { value: new THREE.Color(0, 0, 0) },
}
export const lightWorld = { dir: new THREE.Vector3(0.3, 1, 0.4), point: new THREE.Vector3(0, 3, 0) }

const VS = /* glsl */`
uniform vec2 uRes; uniform float uSnap;
uniform vec3 uLightDirV; uniform vec3 uLightCol; uniform vec3 uAmb;
uniform vec3 uPointPosV; uniform vec3 uPointCol; uniform float uPointRange;
uniform float uFogNear; uniform float uFogFar;
uniform vec3 uColor; uniform float uEmissive; uniform vec2 uRep; uniform vec2 uOff;
varying vec3 vUvW; varying vec3 vCol; varying float vFog;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec4 clip = projectionMatrix * mv;
  // aimantation des sommets sur la grille de l'écran (le « tremblement » PS1)
  vec2 g = uRes * 0.5 * uSnap;
  clip.xy = floor(clip.xy / clip.w * g + 0.5) / g * clip.w;
  gl_Position = clip;
  vec3 n = normalize(normalMatrix * normal);
  vec3 lit = uAmb + uLightCol * max(dot(n, normalize(uLightDirV)), 0.0);
  vec3 Lp = uPointPosV - mv.xyz; float d = length(Lp);
  float att = clamp(1.0 - d / uPointRange, 0.0, 1.0);
  lit += uPointCol * max(dot(n, Lp / d), 0.0) * att * att;
  vCol = mix(lit, vec3(1.0), uEmissive) * uColor;
  vFog = clamp((-mv.z - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  // UV affines : on interpole uv*w et w puis on divise (pas de correction de perspective)
  vUvW = vec3((uv * uRep + uOff) * clip.w, clip.w);
}`
const FS = /* glsl */`
uniform sampler2D map; uniform float uHasMap; uniform float uAlphaTest; uniform vec3 uFogCol;
varying vec3 vUvW; varying vec3 vCol; varying float vFog;
void main(){
  vec4 t = vec4(1.0);
  if (uHasMap > 0.5) { t = texture2D(map, vUvW.xy / vUvW.z); if (t.a < uAlphaTest) discard; }
  vec3 c = t.rgb * vCol * 1.15;
  c = mix(c, uFogCol, vFog);
  gl_FragColor = vec4(c, 1.0);
}`

export function mat({ color = '#ffffff', map = null, emissive = 0, repeat = [1, 1], offset = [0, 0], alphaTest = 0.5, side = THREE.FrontSide, fog = true } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, side,
    uniforms: {
      ...L,
      uFogNear: fog ? L.uFogNear : { value: 1e5 }, uFogFar: fog ? L.uFogFar : { value: 1e5 + 1 },
      uColor: { value: new THREE.Color(color) }, uEmissive: { value: emissive },
      map: { value: map }, uHasMap: { value: map ? 1 : 0 }, uAlphaTest: { value: map ? alphaTest : 0 },
      uRep: { value: new THREE.Vector2(...repeat) }, uOff: { value: new THREE.Vector2(...offset) },
    },
  })
}

// ---------- géométries ----------
export const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  plane: (w, h) => new THREE.PlaneGeometry(w, h),
  cyl: (rt, rb, h, s = 8, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open),
  cone: (r, h, s = 6) => new THREE.ConeGeometry(r, h, s),
  ball: (r, s = 6, t = 4) => new THREE.SphereGeometry(r, s, t),
  facet: (geo) => { const g = geo.toNonIndexed(); g.computeVertexNormals(); return g },
}
export function mesh(geo, m, pos = [0, 0, 0], rot = [0, 0, 0], scale) {
  const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.rotation.set(...rot); if (scale) o.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale])); return o
}

// ---------- rendu ----------
let renderer
export function getRenderer() {
  if (!renderer) {
    const c = document.createElement('canvas'); c.width = W; c.height = H
    renderer = new THREE.WebGLRenderer({ canvas: c, antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false })
    renderer.setPixelRatio(1); renderer.setSize(W, H, false)
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  }
  return renderer
}
export function render3D(scene, camera) {
  const r = getRenderer()
  camera.updateMatrixWorld(); scene.updateMatrixWorld(true)
  const inv = camera.matrixWorldInverse
  L.uLightDirV.value.copy(lightWorld.dir).normalize().transformDirection(inv)
  L.uPointPosV.value.copy(lightWorld.point).applyMatrix4(inv)
  r.setClearColor(0x000000, 0); r.clear(); r.render(scene, camera)
  return r.domElement
}

// ---------- fonds en aplats (pas de dégradé lisse : des bandes) ----------
export function bands(g, cols, y0 = 0, y1 = H) {
  const n = cols.length; for (let i = 0; i < n; i++) { g.fillStyle = cols[i]; const a = Math.round(y0 + (y1 - y0) * i / n), b = Math.round(y0 + (y1 - y0) * (i + 1) / n); g.fillRect(0, a, W, b - a) }
}

// ---------- logos au pixel ----------
// Masque binaire d'un texte, dessiné à la taille réelle puis seuillé.
export function textMask(text, font, x, y, { align = 'left', skew = 0, scaleX = 1, rotate = 0, tracking = 0 } = {}) {
  verifiePolice(font)
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const t = c.getContext('2d'); t.font = font; t.textBaseline = 'alphabetic'; t.fillStyle = '#fff'
  t.translate(x, y); t.rotate(rotate); t.transform(scaleX, 0, -skew, 1, 0, 0)
  if (tracking) { t.letterSpacing = tracking + 'px' }
  t.textAlign = align; t.fillText(text, 0, 0)
  const d = t.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0
  return m
}
export function maskOr(...ms) { const o = new Uint8Array(W * H); for (const m of ms) for (let i = 0; i < o.length; i++) o[i] |= m[i]; return o }
export function dilate(m, r = 1, square = true) {
  const o = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!m[y * W + x]) continue
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (!square && Math.abs(i) + Math.abs(j) > r) continue
      const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) o[Y * W + X] = 1
    }
  }
  return o
}
export function shift(m, dx, dy) { const o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = x - dx, Y = y - dy; if (X >= 0 && Y >= 0 && X < W && Y < H) o[y * W + x] = m[Y * W + X] }; return o }
export function bbox(m) { let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } return { x0, y0, x1, y1 } }
// Peint un masque : couleur unie, ou bandes horizontales franches (chrome années 90)
export function paintMask(g, m, fill) {
  const img = g.getImageData(0, 0, W, H), d = img.data
  const b = bbox(m), hh = Math.max(1, b.y1 - b.y0 + 1)
  const parse = (c) => { const k = new THREE.Color(c); return [k.r * 255, k.g * 255, k.b * 255] }
  const stops = Array.isArray(fill) ? fill.map((s) => (Array.isArray(s) ? [s[0], parse(s[1])] : null)) : null
  const solid = stops ? null : parse(fill)
  for (let y = 0; y < H; y++) {
    let col = solid
    if (stops) { const f = (y - b.y0) / hh; col = stops[0][1]; for (const s of stops) if (f >= s[0]) col = s[1] }
    for (let x = 0; x < W; x++) { const i = y * W + x; if (!m[i]) continue; d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255 }
  }
  g.putImageData(img, 0, 0)
}
// Logo complet : extrusion en escalier, contour, remplissage en bandes, liseré
export function logo(g, m, { fill, outline = '#000', outlineR = 1, extrude = null, inline = null, shadow = null }) {
  if (shadow) paintMask(g, shift(dilate(m, outlineR), shadow.dx, shadow.dy), shadow.color)
  if (extrude) {
    const base = dilate(m, outlineR)
    for (let k = extrude.n; k >= 1; k--) paintMask(g, shift(base, Math.round(extrude.dx * k), Math.round(extrude.dy * k)), k === extrude.n ? (extrude.dark ?? extrude.color) : extrude.color)
  }
  if (outline) paintMask(g, dilate(m, outlineR), outline)
  paintMask(g, m, fill)
  if (inline) { // liseré clair sur le haut des lettres
    const e = new Uint8Array(W * H); for (let i = W; i < W * H; i++) e[i] = m[i] && !m[i - W] ? 1 : 0
    paintMask(g, e, inline)
  }
}
// petit texte au pixel (Press Start 2P à 8 px ou multiple)
export function pixelText(g, text, x, y, color, { size = 8, align = 'left', rotate = 0, font = '"PS2P"' } = {}) {
  if (!rotate) return paintMask(g, textMask(text, `${size}px ${font}`, x, y, { align }), color)
  // Texte vertical : on écrit à plat puis on fait pivoter le masque d'un quart
  // de tour, pixel par pixel. Pivoter le texte lui-même le lisse, et le seuil
  // mange alors des pixels (le 8 devenait un S).
  const plat = textMask(text, `${size}px ${font}`, 0, size, { align: 'left' })
  const out = new Uint8Array(W * H)
  for (let v = 0; v < size + 2; v++) for (let u = 0; u < W; u++) {
    if (!plat[v * W + u]) continue
    const X = x - size + v, Y = y - u
    if (X >= 0 && Y >= 0 && X < W && Y < H) out[Y * W + X] = 1
  }
  paintMask(g, out, color)
}

// ---------- le bandeau latéral « boîtier » ----------
export function spineBand(g, { id, color = '#0b0b0d', ink = '#e8e4da', accent = '#d22', width = 18 }) {
  g.fillStyle = color; g.fillRect(0, 0, width, H)
  g.fillStyle = ink; g.fillRect(width, 0, 1, H)
  // la marque, à la verticale, lue de bas en haut comme sur les boîtiers
  pixelText(g, 'TOMBP', 5 + 8, H - 10, ink, { rotate: -Math.PI / 2 })
  // losange de la marque
  for (let j = 0; j < 7; j++) { const w = 3 - Math.abs(3 - j); g.fillStyle = accent; g.fillRect(9 - w, 8 + j, w * 2 + 1, 1) }
  pixelText(g, id, 5 + 8, 108, accent, { rotate: -Math.PI / 2, size: 8 })
}

// ---------- post-traitement : 15 bits + tramage ordonné ----------
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export function ps1Post(g, { levels = 31, amp = 1 } = {}) {
  const img = g.getImageData(0, 0, W, H), d = img.data, step = 255 / levels
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, t = ((BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * step * amp
    for (let k = 0; k < 3; k++) { const v = Math.min(255, Math.max(0, d[o + k] + t)); d[o + k] = Math.round(Math.round(v / step) * step) }
    d[o + 3] = 255
  }
  g.putImageData(img, 0, 0)
}

// ---------- caméra ----------
export function cam(fov, pos, look, roll = 0) {
  const c = new THREE.PerspectiveCamera(fov, W / H, 0.1, 400)
  c.position.set(...pos); c.lookAt(...look); c.rotateZ(roll); return c
}
export function setFog(near, far, col) { L.uFogNear.value = near; L.uFogFar.value = far; L.uFogCol.value.set(col) }
export function setLight({ dir = [0.3, 1, 0.4], col = '#ffffff', amb = '#444444', point = [0, 3, 0], pcol = '#000000', range = 10 } = {}) {
  lightWorld.dir.set(...dir); L.uLightCol.value.set(col); L.uAmb.value.set(amb)
  lightWorld.point.set(...point); L.uPointCol.value.set(pcol); L.uPointRange.value = range
}
