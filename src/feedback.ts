import { useSyncExternalStore } from 'react'
import { Howl } from 'howler'

/*
 * Feedback sensorial: un mini sonido (Howler.js) y una vibración corta en teléfonos que la
 * soportan (Android; iOS Safari no expone vibración). Solo se dispara por acciones del usuario,
 * así que cumple las reglas de autoplay de los navegadores. Se puede silenciar y se recuerda.
 */

type Nombre = 'tick' | 'mover' | 'plop'

const VOLUMEN: Record<Nombre, number> = { tick: 0.35, mover: 0.3, plop: 0.4 }
const sonidos: Partial<Record<Nombre, Howl>> = {}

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
  sonido(nombre).play()
  if (vibrarMs && typeof navigator.vibrate === 'function') navigator.vibrate(vibrarMs)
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
