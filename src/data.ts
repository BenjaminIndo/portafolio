// Contenido de la página. Para actualizar la información basta con editar este archivo.

export const perfil = {
  nombre: 'Benjamín Indo Garrido',
  titulo: 'Estudiante de Ingeniería Civil en Computación',
  universidad: 'Universidad de Chile',
  ubicacion: 'Santiago, Chile',
  resumen:
    'Estudiante de 5º año. Lidero equipos y proyectos de software con clientes reales: levanto requerimientos, los traduzco en tareas desarrollables, documento, gestiono riesgos y presento avances. También desarrollo backend y fullstack, con foco en IA aplicada (LLMs, RAG, pipelines de datos).',
  enfoque:
    'Trabajo con especificaciones primero (propuesta, diseño y tareas) y agentes de código, siempre con revisión, tests y pull requests.',
  correo: 'benjamin.indo@ug.uchile.cl',
  linkedin: 'https://www.linkedin.com/in/benjaminIndo',
  github: 'https://github.com/BenjaminIndo',
  cv: 'cv.pdf',
}

export type Item = {
  nombre: string
  descripcion: string
  tags: string[]
  link?: string
}

export type Experiencia = {
  rol: string
  lugar: string
  periodo: string
  etiqueta?: string
  descripcion?: string
  items: Item[]
}

export const experiencia: Experiencia[] = [
  {
    rol: 'Coordinación del equipo y desarrollo',
    lugar: 'Sistema de Facturación · NIC Chile',
    periodo: 'ago. 2026 — dic. 2026',
    etiqueta: 'Proyecto académico con cliente real',
    items: [
      {
        nombre: 'Coordinación y relación con el cliente',
        descripcion:
          'Descompuse requerimientos en tarjetas de Jira y prioricé las entregas. Fui el contacto principal entre NIC Chile, los profesores y el equipo: dirigí las reuniones semanales, tomé minutas, presenté demos y una presentación de cierre.',
        tags: ['Jira', 'Requerimientos', 'Demos'],
      },
      {
        nombre: 'Documentación y gestión de riesgos',
        descripcion:
          'Mantuve el análisis del repositorio, el manual de contabilidad, las guías de despliegue y de reuniones y el informe de traspaso, y gestioné bloqueos como dependencias del cliente y permisos de base de datos.',
        tags: ['Documentación', 'Riesgos'],
      },
      {
        nombre: 'Envío de documentos tributarios al SII',
        descripcion:
          'Pantalla con estados y filtros, envío en segundo plano por lotes con pausa si el SII no responde, distinción entre reparos y rechazos y control para no reenviar sobres en proceso.',
        tags: ['Angular', 'SII', 'Procesos en segundo plano'],
      },
      {
        nombre: 'Notas de crédito y débito, roles y despliegue',
        descripcion:
          'Notas de crédito y débito (folio, PDF propio, filtros), login con tres roles, generación manual de DTE, envío por correo y archivo para Informat, con apoyo de agentes de IA y validando el código generado. Desplegué en el servidor de pruebas de NIC (Nginx, permisos de base de datos, rotación de secretos).',
        tags: ['Nginx', 'Roles', 'Despliegue'],
      },
    ],
  },
  {
    rol: 'Interno de Proyectos de IA',
    lugar: 'Oficina de Inteligencia Artificial, VTI · U. de Chile',
    periodo: 'jun. 2026 — actualidad',
    items: [
      {
        nombre: 'ICAI · Plataforma de Investigación, Creación Artística e Innovación',
        descripcion:
          'Diseñé e implementé un pipeline de 6 fases que convierte papers en PDF en datos consultables por un sistema de búsqueda con IA (RAG), idempotente y con reanudación tras fallos. Comparé modelos locales (Qwen en GPU, clúster HPC) y en la nube (OpenAI) con benchmarks reproducibles y decidí según calidad, costo y privacidad; evalué extractores de PDF (Docling vs. GROBID). Cada cambio se especifica por escrito, con ramas por issue, pull requests y tests.',
        tags: ['Python', 'PostgreSQL', 'Qdrant', 'Qwen', 'Docling'],
      },
      {
        nombre: 'ICAI · Recopilación de papers',
        descripcion:
          'Herramienta que recopila los papers de 12 investigadores desde fuentes académicas (OpenAlex, Semantic Scholar), con deduplicación por DOI.',
        tags: ['Python', 'OpenAlex', 'Semantic Scholar'],
      },
      {
        nombre: 'Análisis de reportes de teletrabajo',
        descripcion:
          'Análisis con LLMs, con privacidad por defecto y un mapa interactivo para usuarios no técnicos.',
        tags: ['LLMs', 'Embeddings', 'Privacidad'],
      },
      {
        nombre: 'docencIA · Prompts pedagógicos',
        descripcion:
          'Plataforma para docentes desarrollada de punta a punta.',
        tags: ['Django', 'PostgreSQL'],
      },
    ],
  },
  {
    rol: 'Desarrollador fullstack',
    lugar: 'Puente IA · App de aprendizaje adaptativo PAES (DEMRE)',
    periodo: '2026',
    items: [
      {
        nombre: 'App de aprendizaje adaptativo',
        descripcion:
          'Transformé un prototipo open source en una app con diagnóstico de Matemática, rutas de aprendizaje personalizadas y progreso por ruta.',
        tags: ['React Native', 'Expo', 'TypeScript', 'Supabase'],
      },
      {
        nombre: 'Registro, perfiles y despliegue',
        descripcion:
          'Implementé el registro con Clerk, la sincronización de perfiles en Supabase y el despliegue web en Vercel; levanté los requerimientos directamente con DEMRE.',
        tags: ['Clerk', 'Supabase', 'Vercel'],
      },
    ],
  },
  {
    rol: 'Practicante FullStack Developer',
    lugar: 'SAWA',
    periodo: 'ene. 2026 — mar. 2026',
    etiqueta: 'Backend y cloud',
    descripcion:
      'Optimicé consultas backend con SQLAlchemy (patrones N+1) y mejoré la integridad de datos en Google Cloud Storage con URLs firmadas, validación asincrónica e idempotencia. Rediseñé flujos de datos financieros con procesos batch y CronJobs en Kubernetes, reduciendo costos operacionales en $1.000.000 mensuales y eliminando esperas de hasta 90 segundos por solicitud. Desplegué releases a dev, QA y producción con CI y Kubernetes, y atendí requerimientos de usuarios no técnicos con consultas SQL, bajo Scrum.',
    items: [],
  },
]

export const proyectos: (Item & { año: string })[] = [
  {
    nombre: 'Eventos Beauchef',
    año: '2025',
    descripcion:
      'Gestión de eventos universitarios: usuarios, autenticación y roles, formulario de eventos y listado con filtros y estadísticas. Coordiné a 6 integrantes, distribuí el trabajo en Git/GitHub y diseñé mockups en Figma.',
    tags: ['Django', 'SQLite', 'JavaScript'],
  },
  {
    nombre: 'GameBoxd',
    año: '2025',
    descripcion:
      'Plataforma social para gamers. Implementé login y registro, los tests de integración del backend y componentes del frontend en React y Redux; equipo de 3, con ramas por issue y pull requests.',
    tags: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
  },
  {
    nombre: 'Clasificación de rendimiento estudiantil',
    año: '2025',
    descripcion: 'Modelos de clasificación para predecir la calificación final de estudiantes.',
    tags: ['Python', 'pandas', 'scikit-learn'],
  },
]

export const docencia: { rol?: string; curso: string; periodo: string; descripcion: string }[] = [
  {
    rol: 'Área de Sistemas',
    curso: 'Centro de Alumnos CaDCC 2027',
    periodo: '2027',
    descripcion: 'Integrante del Área de Sistemas del Centro de Alumnos de Computación.',
  },
  {
    curso: 'CC5003 · Desarrollo de Aplicaciones Web Reactivas',
    periodo: 'ago. 2026 — actualidad',
    descripcion: 'Examino laboratorios de live programming y evalúo los proyectos fullstack (React) de los estudiantes.',
  },
  {
    curso: 'CC3002 · Metodologías de Diseño y Programación',
    periodo: 'mar. 2026 — ago. 2026',
    descripcion: 'Corregí pruebas, tareas y controles, evaluando diseño orientado a objetos, patrones de diseño y testing.',
  },
]

export const habilidades: { area: string; items: string[] }[] = [
  {
    area: 'Gestión de proyectos',
    items: ['Jira', 'Scrum', 'Levantamiento de requerimientos', 'Minutas', 'Documentación', 'Presentaciones a clientes'],
  },
  {
    area: 'Desarrollo',
    items: ['Python', 'TypeScript', 'JavaScript', 'SQL', 'Django', 'React', 'Angular', 'Node.js', 'PostgreSQL', 'MongoDB', 'Git/GitHub'],
  },
  { area: 'IA y datos', items: ['LLMs (OpenAI, Qwen)', 'RAG', 'Embeddings', 'Qdrant', 'Benchmarking de modelos'] },
  { area: 'Infraestructura', items: ['Docker', 'Kubernetes', 'Google Cloud Platform', 'Vercel', 'CI/CD'] },
  { area: 'Idiomas', items: ['Español (nativo)', 'Inglés · TOEFL ITP 577 (B2)'] },
]
