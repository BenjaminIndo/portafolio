import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { Experiencia, Item } from './data'
import { feedback } from './feedback'

/*
 * Selector de experiencia: todas las empresas a la vista como pestañas grandes (con solo 2 o 3 un
 * carrusel que desliza se siente vacío). La activa se resalta y debajo aparece lo que hice allí.
 * Las pestañas no se mueven al cambiar, así los controles siempre quedan en el mismo lugar.
 */

const dos = (n: number) => String(n).padStart(2, '0')

export default function SelectorExp({
  experiencia,
  renderItem,
}: {
  experiencia: Experiencia[]
  renderItem: (item: Item) => ReactNode
}) {
  const [activo, setActivo] = useState(0)
  const pestanas = useRef<(HTMLButtonElement | null)[]>([])
  const n = experiencia.length
  const e = experiencia[activo]

  const elegir = (i: number, enfocar = false) => {
    if (i === activo) return
    setActivo(i)
    feedback('mover', 10)
    if (enfocar) pestanas.current[i]?.focus()
  }

  const alTeclear = (ev: KeyboardEvent) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
      ev.preventDefault()
      elegir((activo + 1) % n, true)
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
      ev.preventDefault()
      elegir((activo - 1 + n) % n, true)
    }
  }

  return (
    <div className="exp">
      <div className="exp-tabs reveal" role="tablist" aria-label="Experiencia" onKeyDown={alTeclear}>
        {experiencia.map((x, i) => (
          <button
            key={x.rol + x.lugar}
            ref={(el) => {
              pestanas.current[i] = el
            }}
            role="tab"
            id={`exp-tab-${i}`}
            aria-selected={i === activo}
            aria-controls="exp-panel"
            tabIndex={i === activo ? 0 : -1}
            className={'exp-tab' + (i === activo ? ' activa' : '')}
            onClick={() => elegir(i)}
          >
            <span className="exp-fantasma" aria-hidden="true">
              {dos(i + 1)}
            </span>
            <span className="orbita-idx">{x.periodo}</span>
            <span className="exp-lugar">{x.lugar}</span>
            <span className="exp-rol">{x.rol}</span>
          </button>
        ))}
      </div>

      <div key={activo} id="exp-panel" role="tabpanel" aria-labelledby={`exp-tab-${activo}`} className="exp-detalle gt">
        <p className="gt-etiqueta">Lo que hice · {e.items.length ? `${e.items.length} proyectos` : 'Backend y cloud'}</p>
        {e.descripcion && <p className="exp-desc">{e.descripcion}</p>}
        {e.items.length > 0 && <div className="cards">{e.items.map((i) => renderItem(i))}</div>}
      </div>
    </div>
  )
}
