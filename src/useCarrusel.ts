import { useCallback, useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { feedback } from './feedback'

/*
 * Lógica compartida de los carruseles. La posición `pos` va en unidades de "pasos" (1 = una
 * tarjeta) y se mueve con un resorte amortiguado simulado a mano: avanza, rebota suave y se asienta.
 * Incluye: avance automático opcional (se pausa al interactuar o fuera de pantalla), arrastre/swipe
 * táctil, teclado, y feedback (sonido + vibración) solo en acciones del usuario.
 */

const RIGIDEZ = 140
const AMORTIGUACION = 13
const PAUSA_TRAS_USO_MS = 12000

type Opciones = { auto?: boolean; cadaMs?: number }

export function useCarrusel(n: number, { auto = false, cadaMs = 4200 }: Opciones = {}) {
  const [pos, setPos] = useState(0)
  const [activo, setActivo] = useState(0)
  const [pausa, setPausa] = useState(false)
  const [visible, setVisible] = useState(true)
  const objetivo = useRef(0)
  const actual = useRef(0)
  const vel = useRef(0)
  const raf = useRef(0)
  const reducido = useRef(false)
  const pausadoHasta = useRef(0)
  const raiz = useRef<HTMLElement | null>(null)
  const inicioArrastre = useRef<{ x: number; y: number } | null>(null)
  const activoRef = useRef(0)

  const animar = useCallback(() => {
    if (raf.current) return
    let ultimo = performance.now()
    const tick = (ahora: number) => {
      const dt = Math.min(0.032, (ahora - ultimo) / 1000)
      ultimo = ahora
      vel.current += (-RIGIDEZ * (actual.current - objetivo.current) - AMORTIGUACION * vel.current) * dt
      actual.current += vel.current * dt
      if (Math.abs(actual.current - objetivo.current) < 0.0005 && Math.abs(vel.current) < 0.0005) {
        actual.current = objetivo.current
        vel.current = 0
        raf.current = 0
      } else {
        raf.current = requestAnimationFrame(tick)
      }
      setPos(actual.current)
    }
    raf.current = requestAnimationFrame(tick)
  }, [])

  const mover = useCallback(
    (pasos: number, manual = true) => {
      objetivo.current += pasos
      const k = Math.round(objetivo.current)
      activoRef.current = ((k % n) + n) % n
      setActivo(activoRef.current)
      if (manual) {
        pausadoHasta.current = Date.now() + PAUSA_TRAS_USO_MS
        feedback('mover', 10)
      }
      if (reducido.current) {
        actual.current = objetivo.current
        setPos(actual.current)
      } else {
        animar()
      }
    },
    [animar, n],
  )

  const irA = useCallback(
    (i: number) => {
      const d = ((((i - activoRef.current + n + n / 2) % n) + n) % n) - n / 2
      if (Math.round(d) !== 0) mover(Math.round(d))
    },
    [mover, n],
  )

  useEffect(() => {
    reducido.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    if (raiz.current) io.observe(raiz.current)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf.current)
      raf.current = 0
    }
  }, [])

  useEffect(() => {
    if (!auto || pausa || !visible || reducido.current) return
    const id = window.setInterval(() => {
      if (Date.now() >= pausadoHasta.current) mover(1, false)
    }, cadaMs)
    return () => window.clearInterval(id)
  }, [auto, pausa, visible, mover, cadaMs])

  // Props para el contenedor: pausa al apuntar/enfocar, teclado y swipe horizontal.
  const props = {
    ref: (el: HTMLElement | null) => {
      raiz.current = el
    },
    onMouseEnter: () => setPausa(true),
    onMouseLeave: () => setPausa(false),
    onFocus: () => setPausa(true),
    onBlur: () => setPausa(false),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') mover(1)
      if (e.key === 'ArrowLeft') mover(-1)
    },
  }
  const arrastre = {
    onPointerDown: (e: PointerEvent) => {
      inicioArrastre.current = { x: e.clientX, y: e.clientY }
    },
    onPointerUp: (e: PointerEvent) => {
      const ini = inicioArrastre.current
      inicioArrastre.current = null
      if (!ini) return
      const dx = e.clientX - ini.x
      const dy = e.clientY - ini.y
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) mover(dx < 0 ? 1 : -1)
    },
    onPointerCancel: () => {
      inicioArrastre.current = null
    },
  }

  return { pos, activo, mover, irA, props, arrastre }
}
