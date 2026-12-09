import { useEffect, useState, type ReactNode } from 'react'
import { docencia, experiencia, habilidades, perfil, proyectos, type Item } from './data'
import Acuario from './Acuario'
import Orbita from './Orbita'
import SelectorExp from './SelectorExp'
import { alternarFeedback, feedback, useFeedbackActivo } from './feedback'
import { GitHubIcon, LinkedInIcon, MailIcon, MoonIcon, SunIcon, DownloadIcon, SoundOnIcon, SoundOffIcon } from './icons'

type Tema = 'light' | 'dark'

function temaInicial(): Tema {
  const actual = document.documentElement.dataset.theme
  if (actual === 'light' || actual === 'dark') return actual
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function useTema() {
  const [tema, setTema] = useState<Tema>(temaInicial)
  useEffect(() => {
    document.documentElement.dataset.theme = tema
    try {
      localStorage.setItem('tema', tema)
    } catch {
      /* almacenamiento no disponible */
    }
  }, [tema])
  return [tema, () => setTema((t) => (t === 'dark' ? 'light' : 'dark'))] as const
}

const secciones = [
  { id: 'experiencia', label: 'Experiencia' },
  { id: 'proyectos', label: 'Proyectos' },
  { id: 'docencia', label: 'Docencia' },
  { id: 'habilidades', label: 'Habilidades' },
  { id: 'contacto', label: 'Contacto' },
]

// Sección cuyo inicio ya pasó el tercio superior de la pantalla; al llegar al final, la última.
function useSeccionActiva(ids: string[]) {
  const [activa, setActiva] = useState<string | null>(null)
  useEffect(() => {
    const calcular = () => {
      const alFinal = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      if (alFinal) return setActiva(ids[ids.length - 1])
      let actual: string | null = null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= window.innerHeight / 3) actual = id
      }
      setActiva(actual)
    }
    calcular()
    window.addEventListener('scroll', calcular, { passive: true })
    window.addEventListener('resize', calcular)
    return () => {
      window.removeEventListener('scroll', calcular)
      window.removeEventListener('resize', calcular)
    }
  }, [ids])
  return activa
}

// Hace aparecer suavemente los elementos con clase .reveal cuando entran en pantalla.
function useReveal() {
  useEffect(() => {
    const elementos = document.querySelectorAll('.reveal')
    const observer = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            e.target.classList.add('visible')
            observer.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
    )
    elementos.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}

// Las tarjetas siguen al cursor: un resplandor que se desplaza y una leve inclinación 3D.
function useCursorVivo() {
  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let actual: HTMLElement | null = null
    const limpiar = (el: HTMLElement) => ['--mx', '--my', '--rx', '--ry'].forEach((v) => el.style.removeProperty(v))
    const mover = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>('.card, .exp-tab')
      if (actual && actual !== el) limpiar(actual)
      actual = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`)
      el.style.setProperty('--ry', `${((x - 0.5) * 7).toFixed(2)}deg`)
      el.style.setProperty('--rx', `${((0.5 - y) * 5).toFixed(2)}deg`)
    }
    document.addEventListener('pointermove', mover, { passive: true })
    return () => document.removeEventListener('pointermove', mover)
  }, [])
}

const idsSecciones = secciones.map((s) => s.id)

function Header() {
  const [tema, alternar] = useTema()
  const activa = useSeccionActiva(idsSecciones)
  const sonido = useFeedbackActivo()
  return (
    <header className="header">
      <div className="header-inner">
        <a href="#inicio" className="logo">
          BI
        </a>
        <nav className="nav">
          {secciones.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={activa === s.id ? 'active' : undefined}
              aria-current={activa === s.id ? 'true' : undefined}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <button
          className="icon-btn"
          onClick={alternarFeedback}
          aria-label={sonido ? 'Silenciar sonidos y vibración' : 'Activar sonidos y vibración'}
          aria-pressed={sonido}
          title={sonido ? 'Sonido activado' : 'Sonido desactivado'}
        >
          {sonido ? <SoundOnIcon /> : <SoundOffIcon />}
        </button>
        <button
          className="icon-btn"
          onClick={() => {
            feedback('tick', 8)
            alternar()
          }}
          aria-label={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={tema === 'dark' ? 'Modo claro' : 'Modo oscuro'}
        >
          {tema === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  )
}

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="section">
      <h2 className="section-title reveal">{titulo}</h2>
      {children}
    </section>
  )
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="tags">
      {tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}

function Tarjeta({ item, meta, animada = true }: { item: Item; meta?: string; animada?: boolean }) {
  const titulo = item.link ? (
    <a href={item.link} target="_blank" rel="noreferrer">
      {item.nombre} ↗
    </a>
  ) : (
    item.nombre
  )
  return (
    <article className={animada ? 'card reveal' : 'card'}>
      <div className="card-head">
        <h4>{titulo}</h4>
        {meta && <span className="meta">{meta}</span>}
      </div>
      <p>{item.descripcion}</p>
      <Tags tags={item.tags} />
    </article>
  )
}

function Hero() {
  return (
    <section id="inicio" className="hero">
      <p className="eyebrow">Hola, soy</p>
      <h1>{perfil.nombre}</h1>
      <p className="subtitle">
        {perfil.titulo} en la <span className="accent">{perfil.universidad}</span>.
      </p>
      <p className="lead">{perfil.resumen}</p>
      <p className="lead muted">{perfil.enfoque}</p>
      <div className="actions">
        <a className="btn btn-primary" href={perfil.cv} target="_blank" rel="noreferrer">
          <DownloadIcon /> Ver CV
        </a>
        <a className="btn" href={`mailto:${perfil.correo}`}>
          <MailIcon /> Escríbeme
        </a>
        <a className="icon-btn" href={perfil.github} target="_blank" rel="noreferrer" aria-label="GitHub">
          <GitHubIcon />
        </a>
        <a className="icon-btn" href={perfil.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
          <LinkedInIcon />
        </a>
      </div>
    </section>
  )
}

export default function App() {
  useReveal()
  useCursorVivo()
  return (
    <>
      <Acuario />
      <Header />
      <main className="container">
        <Hero />

        <Seccion id="experiencia" titulo="Experiencia">
          <SelectorExp
            experiencia={experiencia}
            renderItem={(i) => <Tarjeta key={i.nombre} item={i} animada={false} />}
          />
        </Seccion>

        <Seccion id="proyectos" titulo="Proyectos">
          <Orbita proyectos={proyectos} />
        </Seccion>

        <Seccion id="docencia" titulo="Docencia y liderazgo">
          <ul className="list">
            {docencia.map((d) => (
              <li key={d.curso} className="reveal">
                <div className="timeline-head">
                  <h3>
                    {d.rol ?? 'Ayudante'} · {d.curso}
                  </h3>
                  <span className="meta">{d.periodo}</span>
                </div>
                <p>{d.descripcion}</p>
              </li>
            ))}
          </ul>
        </Seccion>

        <Seccion id="habilidades" titulo="Habilidades">
          <dl className="skills">
            {habilidades.map((h) => (
              <div key={h.area} className="skill-row reveal">
                <dt>{h.area}</dt>
                <dd>
                  <Tags tags={h.items} />
                </dd>
              </div>
            ))}
          </dl>
        </Seccion>

        <Seccion id="contacto" titulo="Contacto">
          <p className="lead reveal">
            Busco oportunidades en gestión de proyectos de software, desarrollo backend e IA aplicada. Si te interesa conversar, escríbeme.
          </p>
          <a className="mail-link reveal" href={`mailto:${perfil.correo}`}>
            {perfil.correo}
          </a>
          <div className="actions reveal">
            <a className="btn" href={perfil.linkedin} target="_blank" rel="noreferrer">
              <LinkedInIcon /> LinkedIn
            </a>
            <a className="btn" href={perfil.github} target="_blank" rel="noreferrer">
              <GitHubIcon /> GitHub
            </a>
          </div>
        </Seccion>
      </main>
      <footer className="footer">
        © {new Date().getFullYear()} {perfil.nombre} · {perfil.ubicacion}
        <span className="footer-hint">Haz clic para dar de comer a los peces 🐟 · tócalos para saber qué koi son · acerca el cursor y se asoman</span>
      </footer>
    </>
  )
}
