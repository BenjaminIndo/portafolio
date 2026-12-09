import { useEffect, useRef } from 'react'
import { feedback } from './feedback'

/*
 * Acuario de koi en píxeles.
 *
 * La pantalla es una grilla de celdas. Cada koi es una forma procedural que se "muestrea"
 * celda por celda: para cada celda se pregunta "¿está dentro del cuerpo?, ¿de qué color es
 * la mancha en este punto?". El resultado se dibuja en un buffer de un píxel por celda y se
 * escala sin suavizado, lo que da los bloques. Cada cuadro: mover, dibujar, repetir.
 * Los peces lejanos son más chicos, más lentos y más tenues (así una pantalla plana finge profundidad).
 *
 * Adaptado (solo koi, en TypeScript, con fondo transparente) de
 * https://github.com/Pawan-webdeveloper/Ascii-Animals-extension
 * MIT License, Copyright (c) 2026 Pawan-webdeveloper.
 */

type Rgb = [number, number, number]

type Variante = { nombre: string; base: Rgb; parche: Rgb; umbral: number; oscuro?: Rgb }

type Koi = {
  x: number
  y: number
  z: number
  semilla: number
  pal: Variante
  fase: number
  tasa: number
  velMul: number
  rumbo: number
  objetivo: number
  proxRumbo: number
  fade: number
  amp: number
  siguienteBocado: number
  ultimaEstela: number
  susto: number // segundos que le quedan huyendo de un clic
  sx: number
  sy: number
}

type Etiqueta = { e: Koi; texto: string; edad: number }

type Comida = { x: number; y: number; vx: number; vy: number; edad: number; vida: number; tono: number; comida?: boolean }
type Onda = { x: number; y: number; edad: number; dur: number; maxR: number; color: Rgb }

const TAU = Math.PI * 2
const CELDA = 6 // px CSS por celda (más chico = peces más pequeños y detallados)
const RADIO = 13 // alcance del koi en celdas
const VELOCIDAD = 4.4
const GIRO = 1.1
const PROFUNDIDAD = 0.6
const ALCANCE = 220 // px CSS a los que los peces notan la comida
const NIVEL = 0.9 // opacidad general, para que el texto de la página siga legible
const ESTELA = '~-~='
const BLANCO: Rgb = [240, 244, 255]

const VARIANTES: Variante[] = [
  { nombre: 'Kohaku', base: [236, 232, 226], parche: [214, 48, 36], umbral: 0.5 },
  { nombre: 'Sanke', base: [236, 232, 226], parche: [205, 45, 35], umbral: 0.55, oscuro: [30, 30, 34] },
  { nombre: 'Yamabuki Ogon', base: [244, 196, 44], parche: [250, 150, 30], umbral: 0.72 },
  { nombre: 'Orenji Ogon', base: [240, 118, 38], parche: [255, 172, 72], umbral: 0.68 },
  { nombre: 'Platinum Ogon', base: [214, 220, 228], parche: [176, 186, 202], umbral: 0.6 },
]

const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const rand = (a = 0, b = 1) => a + Math.random() * (b - a)
const sq = (x: number) => x * x
const mezcla = (c1: Rgb, c2: Rgb, t: number): Rgb => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]
const difAngulo = (a: number, b: number) => {
  let d = (a - b) % TAU
  if (d > Math.PI) d -= TAU
  if (d < -Math.PI) d += TAU
  return d
}
const elipse = (u: number, v: number, cu: number, cv: number, ru: number, rv: number) => sq((u - cu) / ru) + sq((v - cv) / rv)

function hash2(i: number, j: number, s: number) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function ruido(x: number, y: number, s: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const sx = xf * xf * (3 - 2 * xf)
  const sy = yf * yf * (3 - 2 * yf)
  const a = hash2(xi, yi, s)
  const b = hash2(xi + 1, yi, s)
  const c = hash2(xi, yi + 1, s)
  const d = hash2(xi + 1, yi + 1, s)
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy)
}

// Salida del muestreo (se reutiliza para no crear objetos en cada celda).
const salida = { r: 0, g: 0, b: 0, a: 1, brillo: 0 }
function marca(c: Rgb, a = 1, brillo = 0, k = 1) {
  salida.r = c[0] * k
  salida.g = c[1] * k
  salida.b = c[2] * k
  salida.a = a
  salida.brillo = brillo
  return true
}

/*
 * Forma del koi en unidades del sprite: +u apunta hacia donde mira, v es el lado.
 * Cuerpo (más ancho cerca de la cabeza), ojo, aleta pectoral y cola que ondula.
 */
function muestrear(u: number, v: number, e: Koi) {
  if (u < -12.6 || u > 8.4) return false
  const P = e.pal
  const cola = clamp((8 - u) / 20, 0, 1)
  const vv = v - e.amp * Math.sin(e.fase - u * 0.34) * cola * cola * 1.6
  const av = Math.abs(vv)
  let hw = 0
  if (u > 3.6) hw = 3.0 * Math.sqrt(Math.max(0, 1 - sq((u - 3.6) / 4.7)))
  else if (u > -8) hw = 0.75 + 2.25 * Math.pow((u + 8) / 11.6, 1.25)
  if (av < hw) {
    if (u > 5.5 && u < 6.9 && av > hw - 1.15 && av < hw - 0.2) return marca([22, 22, 26]) // ojo
    const n = ruido(u * 0.3 + e.semilla * 7, vv * 0.42, e.semilla)
    let c = n > P.umbral ? P.parche : P.base
    if (P.oscuro && ruido(u * 0.45, vv * 0.5 + 9, e.semilla + 3) > 0.68) c = P.oscuro
    const k = hw - av < 0.65 ? 0.78 : av < 0.5 ? 1.05 : 1
    return marca(c, 1, 0.2, k)
  }
  const aleta = mezcla(P.base, BLANCO, 0.25)
  if (u > 0.2 && u < 3.4 && elipse(u + (av - hw) * 0.45, av, 1.6, hw + 1.1, 1.3, 1.3) < 1) return marca(aleta, 0.55)
  if (u <= -7.4) {
    const t = -7.4 - u
    const fw = 0.55 + t * 0.72
    if (av < fw && !(t > 3.7 && av < (t - 3.7) * 1.1)) return marca(aleta, 0.62)
  }
  return false
}

function iniciar(canvas: HTMLCanvasElement, animar: boolean) {
  const ctx = canvas.getContext('2d')
  const bajo = document.createElement('canvas') // un píxel por celda
  const bajoCtx = bajo.getContext('2d')
  if (!ctx || !bajoCtx) return () => {}

  let dpr = 1
  let W = 0
  let H = 0
  let celda = CELDA
  let cols = 0
  let filas = 0
  let imagen: ImageData
  let buf = new Uint32Array(0)
  let ocup = new Int16Array(0)
  let estelaVida = new Float32Array(0)
  let estelaChar = new Uint8Array(0)
  const entes: Koi[] = []
  const comidas: Comida[] = []
  const ondas: Onda[] = []
  const etiquetas: Etiqueta[] = []
  const puntero = { x: 0, y: 0, t: -1e9, v: 0, ultimaOnda: 0 } // cursor (solo mouse/lápiz)
  let semillaN = 1
  let tiempo = 0
  let ultimo = 0
  let raf = 0

  const escalaDe = (e: Koi) => lerp(1 - PROFUNDIDAD * 0.62, 1.12, e.z)

  function nuevo(): Koi {
    const rumbo = rand(0, TAU)
    return {
      x: rand(0, W),
      y: rand(0, H),
      z: Math.pow(Math.random(), 0.85),
      semilla: (semillaN++ * 2654435761) >>> 16,
      pal: VARIANTES[(Math.random() * VARIANTES.length) | 0],
      fase: rand(0, TAU),
      tasa: rand(0.85, 1.15),
      velMul: rand(0.75, 1.25),
      rumbo,
      objetivo: rumbo,
      proxRumbo: 0,
      fade: 1,
      amp: 0,
      siguienteBocado: 0,
      ultimaEstela: -1,
      susto: 0,
      sx: 0,
      sy: 0,
    }
  }

  function redimensionar() {
    dpr = window.devicePixelRatio || 1
    W = Math.round(window.innerWidth * dpr)
    H = Math.round(window.innerHeight * dpr)
    celda = Math.max(4, Math.round(CELDA * dpr))
    cols = Math.ceil(W / celda) + 1
    filas = Math.ceil(H / celda) + 1
    canvas.width = W
    canvas.height = H
    bajo.width = cols
    bajo.height = filas
    imagen = bajoCtx!.createImageData(cols, filas)
    buf = new Uint32Array(imagen.data.buffer)
    const n = cols * filas
    ocup = new Int16Array(n)
    estelaVida = new Float32Array(n)
    estelaChar = new Uint8Array(n)

    const area = (window.innerWidth * window.innerHeight) / (1440 * 900)
    const quiero = Math.max(4, Math.round(12 * clamp(area, 0.35, 2.2)))
    while (entes.length < quiero) entes.push(nuevo())
    entes.length = quiero
  }

  // ---------- simulación ----------
  function avanzar(dt: number) {
    tiempo += dt

    // la comida se separa un poco, queda flotando y se disuelve
    for (const f of comidas) {
      f.edad += dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.vx *= Math.pow(0.12, dt)
      f.vy *= Math.pow(0.12, dt)
    }
    for (let i = comidas.length - 1; i >= 0; i--) if (comidas[i].edad > comidas[i].vida || comidas[i].comida) comidas.splice(i, 1)
    for (const o of ondas) o.edad += dt
    while (ondas.length && ondas[0].edad > ondas[0].dur) ondas.shift()
    for (const l of etiquetas) l.edad += dt
    while (etiquetas.length && etiquetas[0].edad > 1.8) etiquetas.shift()
    const punteroVivo = performance.now() - puntero.t < 1500

    const alcance = ALCANCE * dpr
    for (const e of entes) {
      e.amp = 1.3 * (0.35 + 0.5)
      e.fase += dt * 5 * e.tasa * 0.8

      // rumbo perezoso: cada tanto elige otra dirección
      if (tiempo >= e.proxRumbo) {
        e.objetivo = -Math.PI / 2 + rand(-1, 1) * Math.PI * 0.9
        e.proxRumbo = tiempo + rand(2.5, 6)
      }
      let dx = Math.cos(e.objetivo)
      let dy = Math.sin(e.objetivo)
      const k = escalaDe(e)
      const alc = RADIO * k * celda
      let boost = 1
      let giroMul = 1
      let apiñado = 1.6

      if (e.susto > 0) {
        // asustado por un clic: sale disparado, lejos del punto tocado
        e.susto -= dt
        const ax = e.x - e.sx
        const ay = e.y - e.sy
        const d = Math.hypot(ax, ay) || 1
        const f = Math.min(1, e.susto)
        dx += (ax / d) * 5 * f
        dy += (ay / d) * 5 * f
        boost *= 1 + 2.6 * f
        giroMul *= 2.5
      } else if (punteroVivo && !comidas.length) {
        // el cursor: si se mueve tranquilo, los peces se acercan curiosos; si es brusco, se alejan
        const px = puntero.x - e.x
        const py = puntero.y - e.y
        const d = Math.hypot(px, py)
        const lim = ALCANCE * dpr * 1.1
        if (d > 0 && d < lim) {
          if (puntero.v > 900) {
            dx -= (px / d) * 3
            dy -= (py / d) * 3
            boost *= 1.8
            giroMul *= 2
          } else if (d > 5 * k * celda) {
            const w = (1 - d / lim) * 1.6
            dx += (px / d) * w
            dy += (py / d) * w
          }
        }
      }

      // comida más cercana dentro del alcance: nadar hacia ella
      if (comidas.length) {
        const hx = e.x + Math.cos(e.rumbo) * 6.5 * k * celda
        const hy = e.y + Math.sin(e.rumbo) * 6.5 * k * celda
        let mejor: Comida | null = null
        let mejorD = alcance * 2.6
        for (const f of comidas) {
          if (f.comida) continue
          const d = Math.hypot(f.x - hx, f.y - hy)
          if (d < mejorD) {
            mejorD = d
            mejor = f
          }
        }
        if (mejor) {
          const cerca = clamp(1 - mejorD / alcance, 0, 1)
          const lejos = mejorD > alcance
          dx += ((mejor.x - hx) / (mejorD || 1)) * (lejos ? 2.2 : 3 + 5 * cerca)
          dy += ((mejor.y - hy) / (mejorD || 1)) * (lejos ? 2.2 : 3 + 5 * cerca)
          boost = lejos ? 3.2 : 3.6 + 3.0 * cerca
          giroMul = lejos ? 2.2 : 2.6 + 3.5 * cerca
          apiñado = lejos ? 0.8 : 0.35
          if (mejorD < 3.5 * k * celda) boost *= 0.45
          if (mejorD < (1.3 * k + 0.8) * celda && mejor.edad > 0.4 && tiempo >= e.siguienteBocado) {
            mejor.comida = true
            e.siguienteBocado = tiempo + rand(0.5, 0.9)
            ondas.push({ x: mejor.x, y: mejor.y, edad: 0, dur: 0.7, maxR: 2.5, color: [170, 200, 230] })
            e.proxRumbo = tiempo + rand(0.4, 1.4)
          }
        }
      }

      // no apilarse con otros peces de la misma profundidad
      for (const o of entes) {
        if (o === e || Math.abs(o.z - e.z) > 0.35) continue
        const ox = e.x - o.x
        const oy = e.y - o.y
        const d = Math.hypot(ox, oy)
        const lim = (alc + RADIO * escalaDe(o) * celda) * 0.75
        if (d > 0 && d < lim) {
          const w = (1 - d / lim) * apiñado
          dx += (ox / d) * w
          dy += (oy / d) * w
        }
      }

      const deseado = Math.atan2(dy, dx)
      const giro = GIRO * giroMul * dt
      e.rumbo += clamp(difAngulo(deseado, e.rumbo), -giro, giro)

      const paralaje = 0.55 + 0.45 * e.z
      const vel = VELOCIDAD * e.velMul * paralaje * boost * celda * k * 0.6
      e.x += Math.cos(e.rumbo) * vel * dt
      e.y += Math.sin(e.rumbo) * vel * dt

      // al salir por un borde, reaparece por el opuesto
      const m = alc + 4 * celda
      if (e.x < -m) {
        e.x = W + m
        e.y = rand(0, H)
      } else if (e.x > W + m) {
        e.x = -m
        e.y = rand(0, H)
      }
      if (e.y < -m) {
        e.y = H + m
        e.x = rand(0, W)
      } else if (e.y > H + m) {
        e.y = -m
        e.x = rand(0, W)
      }
    }
  }

  // ---------- dibujo ----------
  function rasterizar(e: Koi, orden: number) {
    const k = escalaDe(e)
    const cx = e.x / celda
    const cy = e.y / celda
    const rad = RADIO * k
    const i0 = Math.max(0, Math.floor(cx - rad))
    const i1 = Math.min(cols - 1, Math.ceil(cx + rad))
    const j0 = Math.max(0, Math.floor(cy - rad))
    const j1 = Math.min(filas - 1, Math.ceil(cy + rad))
    if (i0 > i1 || j0 > j1) return
    const cs = Math.cos(e.rumbo) / k
    const sn = Math.sin(e.rumbo) / k
    const brillo = lerp(0.38, 1, e.z) * NIVEL

    for (let j = j0; j <= j1; j++) {
      const dy = j + 0.5 - cy
      for (let i = i0; i <= i1; i++) {
        const dx = i + 0.5 - cx
        const u = dx * cs + dy * sn
        const v = -dx * sn + dy * cs
        if (!muestrear(u, v, e)) continue
        const a = salida.a * e.fade * brillo
        if (a <= 0.01) continue
        const jit = 0.86 + 0.28 * hash2(i, j, e.semilla)
        let r = salida.r * jit
        let g = salida.g * jit
        let b = salida.b * jit
        if (salida.brillo && hash2(i, j, e.semilla ^ 77) < salida.brillo * 0.18) {
          r = lerp(r, 245, 0.65)
          g = lerp(g, 248, 0.65)
          b = lerp(b, 255, 0.65)
        }
        r = clamp(r, 0, 255)
        g = clamp(g, 0, 255)
        b = clamp(b, 0, 255)
        // "over": el pez de adelante se mezcla con lo que ya hay en la celda
        const idx = j * cols + i
        const p = buf[idx]
        const pa = (p >>> 24) / 255
        const oa = a + pa * (1 - a)
        const w = pa * (1 - a)
        r = (r * a + (p & 255) * w) / oa
        g = (g * a + ((p >>> 8) & 255) * w) / oa
        b = (b * a + ((p >>> 16) & 255) * w) / oa
        buf[idx] = (((oa * 255) | 0) << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0)
        if (salida.a > 0.5) ocup[idx] = orden
      }
    }
  }

  function dejarEstela(e: Koi) {
    const k = escalaDe(e)
    const i = Math.floor(e.x / celda + Math.cos(e.rumbo) * -10 * k)
    const j = Math.floor(e.y / celda + Math.sin(e.rumbo) * -10 * k)
    if (i < 0 || j < 0 || i >= cols || j >= filas) return
    const idx = j * cols + i
    if (idx === e.ultimaEstela) return
    e.ultimaEstela = idx
    if (Math.random() > 0.75) return
    estelaVida[idx] = lerp(0.35, 0.9, e.z)
    estelaChar[idx] = (Math.random() * ESTELA.length) | 0
  }

  function pintar(dt: number) {
    const claro = document.documentElement.dataset.theme === 'light'
    buf.fill(0)
    ocup.fill(-1)

    const ordenados = entes.slice().sort((a, b) => a.z - b.z)
    for (let n = 0; n < ordenados.length; n++) {
      rasterizar(ordenados[n], n)
      dejarEstela(ordenados[n])
    }
    // comida: una celda que flota por encima de los peces
    const comidaCol: Rgb = [204, 126, 58]
    for (const f of comidas) {
      const i = Math.floor(f.x / celda)
      const j = Math.floor(f.y / celda)
      if (i < 0 || j < 0 || i >= cols || j >= filas) continue
      const a = clamp(f.edad / 0.18, 0, 1) * clamp((f.vida - f.edad) / 2.5, 0, 1)
      if (a <= 0.02) continue
      const idx = j * cols + i
      buf[idx] =
        (((a * 255) | 0) << 24) |
        (clamp(comidaCol[2] * f.tono, 0, 255) << 16) |
        (clamp(comidaCol[1] * f.tono, 0, 255) << 8) |
        clamp(comidaCol[0] * f.tono, 0, 255)
      ocup[idx] = 32000
    }

    bajoCtx!.putImageData(imagen, 0, 0)
    ctx!.clearRect(0, 0, W, H)
    ctx!.imageSmoothingEnabled = false
    ctx!.drawImage(bajo, 0, 0, cols * celda, filas * celda)

    ctx!.font = `600 ${Math.round(celda * 1.02)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
    ctx!.textAlign = 'center'
    ctx!.textBaseline = 'middle'
    const mitad = celda / 2
    const tono = claro ? '70,100,130' : '150,175,210'

    // estela que se desvanece bajo los peces
    const decae = dt / 1.8
    for (let idx = 0; idx < estelaVida.length; idx++) {
      const l = estelaVida[idx]
      if (l <= 0) continue
      const nl = l - decae
      estelaVida[idx] = nl
      if (nl <= 0.02 || ocup[idx] >= 0) continue
      ctx!.fillStyle = `rgba(${tono},${(nl * 0.55).toFixed(3)})`
      ctx!.fillText(ESTELA[estelaChar[idx] % ESTELA.length], (idx % cols) * celda + mitad, ((idx / cols) | 0) * celda + mitad)
    }

    // ondas al tocar el agua
    for (const o of ondas) {
      const p = clamp(o.edad / o.dur, 0, 1)
      const radio = 0.6 + o.maxR * (1 - Math.pow(1 - p, 2.2))
      const alfa = Math.pow(1 - p, 1.3) * 0.8
      if (alfa <= 0.02) continue
      const n = Math.max(8, Math.ceil(TAU * radio * 1.15))
      const visto = new Set<number>()
      ctx!.fillStyle = `rgba(${claro ? tono : `${o.color[0]},${o.color[1]},${o.color[2]}`},${alfa.toFixed(3)})`
      for (let q = 0; q < n; q++) {
        const ang = (q / n) * TAU
        const i = Math.floor(o.x / celda + Math.cos(ang) * radio)
        const j = Math.floor(o.y / celda + Math.sin(ang) * radio)
        const key = i * 65536 + j
        if (visto.has(key) || i < 0 || j < 0 || i >= cols || j >= filas) continue
        visto.add(key)
        ctx!.fillText('~', i * celda + mitad, j * celda + mitad)
      }
    }

    // nombre del koi tocado
    ctx!.font = `600 ${Math.round(11 * dpr)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
    for (const l of etiquetas) {
      const a = clamp(Math.min(l.edad / 0.15, (1.8 - l.edad) / 0.5), 0, 1)
      ctx!.fillStyle = claro ? `rgba(29,29,27,${a.toFixed(3)})` : `rgba(236,235,230,${a.toFixed(3)})`
      ctx!.fillText(l.texto.toUpperCase(), l.e.x, l.e.y - RADIO * escalaDe(l.e) * celda * 0.6)
    }
  }

  function bucle(ahora: number) {
    const dt = ultimo ? clamp((ahora - ultimo) / 1000, 0, 0.05) : 0.016
    ultimo = ahora
    avanzar(dt)
    pintar(dt)
    if (animar) raf = requestAnimationFrame(bucle)
  }

  function alHacerClic(ev: MouseEvent) {
    if (!animar) return
    if ((ev.target as Element | null)?.closest('a, button, input, textarea, select, summary')) return
    if (window.getSelection()?.toString()) return
    const x = ev.clientX * dpr
    const y = ev.clientY * dpr

    // ¿tocaste un pez? se asusta y muestra qué koi es
    for (const e of entes.slice().sort((a, b) => b.z - a.z)) {
      const k = escalaDe(e)
      const dx = x / celda - e.x / celda
      const dy = y / celda - e.y / celda
      const cs = Math.cos(e.rumbo)
      const sn = Math.sin(e.rumbo)
      const u = (dx * cs + dy * sn) / k
      const v = (-dx * sn + dy * cs) / k
      const tocado = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => muestrear(u + a, v + b, e))
      if (tocado) {
        e.susto = 1.4
        e.sx = x
        e.sy = y
        etiquetas.push({ e, texto: e.pal.nombre, edad: 0 })
        while (etiquetas.length > 6) etiquetas.shift()
        ondas.push({ x, y, edad: 0, dur: 0.7, maxR: 3, color: [150, 185, 220] })
        feedback('tick', 12)
        return
      }
    }

    feedback('plop', 8)
    const n = 6 + ((Math.random() * 4) | 0)
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU)
      const r = Math.sqrt(Math.random()) * 2.6 * celda
      const s = rand(0.3, 1.2) * celda
      comidas.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * s, vy: Math.sin(a) * s, edad: 0, vida: rand(14, 18), tono: rand(0.85, 1.12) })
    }
    while (comidas.length > 80) comidas.shift()
    ondas.push({ x, y, edad: 0, dur: 1.3, maxR: 7, color: [150, 185, 220] })
  }

  function alMoverPuntero(ev: PointerEvent) {
    if (!animar || ev.pointerType === 'touch') return
    const ahora = performance.now()
    const x = ev.clientX * dpr
    const y = ev.clientY * dpr
    const v = puntero.t > 0 ? (Math.hypot(x - puntero.x, y - puntero.y) / Math.max(8, ahora - puntero.t)) * 1000 : 0
    puntero.v = lerp(puntero.v, v, 0.35)
    puntero.x = x
    puntero.y = y
    puntero.t = ahora
    // un cursor que se mueve deja ondas en el agua
    if (puntero.v > 350 && ahora - puntero.ultimaOnda > 260) {
      puntero.ultimaOnda = ahora
      ondas.push({ x, y, edad: 0, dur: 0.7, maxR: 2.6, color: [150, 185, 220] })
    }
  }

  redimensionar()
  if (animar) {
    raf = requestAnimationFrame((t) => {
      ultimo = t
      raf = requestAnimationFrame(bucle)
    })
  } else {
    // Movimiento reducido: dejar nadar un momento y mostrar una imagen fija.
    for (let i = 0; i < 240; i++) avanzar(1 / 30)
    pintar(0)
  }

  const alRedimensionar = () => {
    redimensionar()
    if (!animar) pintar(0)
  }
  window.addEventListener('resize', alRedimensionar)
  window.addEventListener('click', alHacerClic)
  window.addEventListener('pointermove', alMoverPuntero, { passive: true })
  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', alRedimensionar)
    window.removeEventListener('click', alHacerClic)
    window.removeEventListener('pointermove', alMoverPuntero)
  }
}

export default function Acuario() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return iniciar(canvas, !reducido)
  }, [])
  return <canvas ref={ref} className="acuario" aria-hidden="true" />
}
