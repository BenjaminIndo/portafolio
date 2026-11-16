import { useEffect, useRef, useState } from 'react'
import type { Item } from './data'
import { useCarrusel } from './useCarrusel'

/*
 * Órbita de proyectos: un anillo de tarjetas que se detiene, avanza una, rebota suave
 * y se asienta; la tarjeta activa (a las 3 en punto) crece y su detalle aparece al lado.
 * Los detalles de todos los proyectos se apilan en la misma celda de la grilla (solo se ve el activo),
 * así el bloque siempre mide lo que el más largo y los controles nunca cambian de lugar.
 */

type Proyecto = Item & { año: string }

const dos = (n: number) => String(n).padStart(2, '0')

export default function Orbita({ proyectos }: { proyectos: Proyecto[] }) {
  const n = proyectos.length
  const { pos, activo, mover, irA, props, arrastre } = useCarrusel(n, { auto: true })
  const caja = useRef<HTMLDivElement>(null)
  const [lado, setLado] = useState(420)

  useEffect(() => {
    const el = caja.current
    if (!el) return
    const medir = () => setLado(el.clientWidth)
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const R = lado * 0.3

  return (
    <div className="orbita" {...props}>
      <div className="orbita-textos reveal" aria-live="polite">
        {proyectos.map((p, i) => (
          <div key={p.nombre} className={'orbita-texto' + (i === activo ? ' on' : '')} aria-hidden={i !== activo}>
            <p className="gt-etiqueta">
              Proyecto {dos(i + 1)} / {dos(n)} · {p.año}
            </p>
            <h3 className="gt-rol">
              {p.link ? (
                <a href={p.link} target="_blank" rel="noreferrer" tabIndex={i === activo ? 0 : -1}>
                  {p.nombre} ↗
                </a>
              ) : (
                p.nombre
              )}
            </h3>
            <p className="orbita-desc">{p.descripcion}</p>
            <ul className="tags">
              {p.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="orbita-lado reveal">
        <div ref={caja} className="orbita-anillo" {...arrastre}>
          <svg className="orbita-guia" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="30" className="orbita-marcas" />
            <circle cx="50" cy="50" r="30" className="orbita-linea" />
          </svg>
          <div className="orbita-centro" aria-hidden="true">
            <span>{dos(activo + 1)}</span>
            <small>/ {dos(n)}</small>
          </div>
          {proyectos.map((q, i) => {
            const a = ((i - pos) * 2 * Math.PI) / n
            const c = Math.cos(a)
            const cerca = Math.max(0, c)
            const escala = 0.62 + 0.75 * cerca ** 3
            const luz = ((c + 1) / 2) ** 1.5
            return (
              <button
                key={q.nombre}
                className={'orbita-card' + (i === activo ? ' activa' : '')}
                style={{
                  transform: `translate(${lado / 2 + R * c}px, ${lado / 2 + R * Math.sin(a)}px) translate(-50%, -50%) scale(${escala})`,
                  opacity: 0.4 + 0.6 * luz,
                  zIndex: Math.round(c * 10 + 10),
                }}
                onClick={() => irA(i)}
                aria-label={`Ver proyecto: ${q.nombre}`}
                aria-current={i === activo ? 'true' : undefined}
              >
                <span className="orbita-idx">{dos(i + 1)}</span>
                <span className="orbita-nombre">{q.nombre}</span>
                <span className="orbita-anio">{q.año}</span>
              </button>
            )
          })}
        </div>
        <div className="orbita-controles">
          <button className="icon-btn" onClick={() => mover(-1)} aria-label="Proyecto anterior">
            ←
          </button>
          <span className="gt-etiqueta">
            {dos(activo + 1)} / {dos(n)}
          </span>
          <button className="icon-btn" onClick={() => mover(1)} aria-label="Proyecto siguiente">
            →
          </button>
        </div>
      </div>
    </div>
  )
}
