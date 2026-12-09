import { useSyncExternalStore } from 'react'
import { Howl } from 'howler'

/*
 * Feedback sensorial: un mini sonido (Howler.js) y una vibración corta en teléfonos que la
 * soportan (Android; iOS Safari no expone vibración). Solo se dispara por acciones del usuario,
 * así que cumple las reglas de autoplay de los navegadores. Se puede silenciar y se recuerda.
 */

type Nombre = 'tick' | 'mover' | 'plop'

const VOLUMEN: Record<Nombre, number> = { tick: 0.28, mover: 0.34, plop: 0.4 }
const sonidos: Partial<Record<Nombre, Howl>> = {}

// Escala pentatónica (Re mayor): cualquier orden de notas suena bien. Cada avance toca un grado
// vecino del anterior, como una melodía que se va armando sola al usar la página.
const PENTATONICA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2]
let grado = 2
let sentido = 1
function siguienteNota() {
  if (Math.random() < 0.3) sentido = -sentido
  grado += sentido * (Math.random() < 0.25 ? 2 : 1)
  if (grado > PENTATONICA.length - 1) {
    grado = PENTATONICA.length - 1
    sentido = -1
  } else if (grado < 0) {
    grado = 0
    sentido = 1
  }
  return PENTATONICA[grado]
}

let activo = true
try {
  activo = localStorage.getItem('feedback') !== 'off'
} catch {
  /* almacenamiento no disponible */
}

const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((f) => f())

function sonido(nombre: Nombre) {
  // se crea al primer uso para no descargar audio que quizá no se use
  return (sonidos[nombre] ??= new Howl({
    src: [`${import.meta.env.BASE_URL}sounds/${nombre}.wav`],
    volume: VOLUMEN[nombre],
  }))
}

export function feedback(nombre: Nombre, vibrarMs = 0) {
  if (!activo) return
  const s = sonido(nombre)
  const id = s.play()
  if (nombre === 'mover') s.rate(siguienteNota(), id)
  else if (nombre === 'tick') s.rate(PENTATONICA[Math.floor(Math.random() * 4)], id)
  else s.rate(0.92 + Math.random() * 0.16, id)
  // la vibración solo se permite después de un toque real del usuario
  if (vibrarMs && typeof navigator.vibrate === 'function' && navigator.userActivation?.hasBeenActive !== false) {
    navigator.vibrate(vibrarMs)
  }
}

export function alternarFeedback() {
  activo = !activo
  try {
    localStorage.setItem('feedback', activo ? 'on' : 'off')
  } catch {
    /* almacenamiento no disponible */
  }
  avisar()
  if (activo) feedback('tick', 8)
}

export function useFeedbackActivo() {
  return useSyncExternalStore(
    (cb) => {
      oyentes.add(cb)
      return () => oyentes.delete(cb)
    },
    () => activo,
  )
}
