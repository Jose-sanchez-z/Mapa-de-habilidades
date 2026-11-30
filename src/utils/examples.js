import { parseMarkdown, topicsOf } from './markdownParser'
const examples = [
  [
    'Python Backend',
    'purple',
    [
      [
        'Fundamentos de Python',
        'Variables y tipos',
        'Control de flujo',
        'Funciones y módulos',
        'Colecciones y diccionarios',
      ],
      [
        'Desarrollo de APIs',
        'Entornos virtuales',
        'Rutas con FastAPI',
        'Validación de datos',
        'Manejo de errores',
      ],
      [
        'Persistencia y pruebas',
        'Consultas SQL',
        'Modelos y relaciones',
        'Pruebas unitarias',
        'Publicación de la API',
      ],
    ],
  ],
  [
    'Estructuras de Datos',
    'blue',
    [
      ['Estructuras lineales', 'Arreglos y listas', 'Pilas', 'Colas'],
      [
        'Árboles y grafos',
        'Árboles binarios',
        'Recorrido en profundidad',
        'Búsqueda en anchura',
      ],
      [
        'Análisis',
        'Complejidad temporal',
        'Tablas hash',
        'Ordenamiento',
        'Selección de estructuras',
      ],
    ],
  ],
  [
    'Spring Boot & Security',
    'green',
    [
      [
        'Aplicaciones con Spring',
        'Inyección de dependencias',
        'Primer controlador',
        'Servicios y repositorios',
        'Validación de entradas',
      ],
      [
        'Seguridad de la aplicación',
        'Autenticación',
        'Roles y permisos',
        'Protección de endpoints',
        'Pruebas de autorización',
      ],
    ],
  ],
]
const states = [
  [3, 3, 3, 2, 2, 1, 0, 0, 0, 0, 0, 0],
  [3, 3, 2, 1, 0, 0, 0, 0, 0, 0],
  [3, 1, 0, 0, 0, 0, 0, 0],
]
export function seedMaps() {
  return examples.map(([title, color, modules], index) => {
    const md = ['# ' + title]
    for (const [name, ...topics] of modules) {
      md.push('## ' + name)
      for (const topic of topics)
        md.push(
          '### ' + topic,
          '> Aplica ' + topic.toLowerCase() + ' en un ejemplo propio.',
          '- Construir un ejemplo práctico',
          '- Explicar el resultado con mis palabras',
        )
    }
    const map = parseMarkdown(md.join('\n'))
    map.color = color
    topicsOf(map).forEach((topic, i) => {
      topic.level = states[index][i]
      if (topic.level) topic.updatedAt = Date.now() - (index + 1) * 86400000 + i
      if (topic.level === 3) {
        topic.masteredAt = topic.updatedAt
        topic.tasks.forEach((task) => {
          task.done = true
        })
      }
    })
    return map
  })
}
