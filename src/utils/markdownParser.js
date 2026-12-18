export const levels = ['Pendiente', 'En estudio', 'Practicado', 'Dominado']
export const weights = [0, 30, 70, 100]
export const uid = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
export const key = (text) =>
  text
    .trim()
    .replace(/^[\d]+[.)]\s+/, '')
    .replace(/\s+/g, ' ')
    .normalize('NFKC')
    .toLocaleLowerCase('es')
export const topicsOf = (map) => map.modules.flatMap((module) => module.topics)
export function progress(topics) {
  return topics.length
    ? Math.round(
        topics.reduce((sum, topic) => sum + weights[topic.level], 0) /
          topics.length,
      )
    : 0
}
export function initTask(task) {
  task.explanation ??= ''
  task.voiceNotes ??= []
  task.codeNotes ??= ''
  task.updatedAt ??= 0
  return task
}
export function parseMarkdown(markdown) {
  let map, module, topic, fence
  for (const raw of markdown.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim()
    const delimiter = line.match(/^(`{3,}|~{3,})/)
    if (delimiter) {
      if (!fence) fence = delimiter[1]
      else if (delimiter[1].startsWith(fence)) fence = null
      continue
    }
    if (fence || !line) continue
    const heading = line.match(/^(#{1,3})\s+(.+?)\s*#*$/)
    if (heading) {
      const [, hashes, title] = heading
      if (hashes === '#') {
        if (map) throw Error('Usa un solo título principal (#) por mapa.')
        map = {
          id: uid(),
          title,
          modules: [],
          color: 'purple',
          createdAt: Date.now(),
        }
      } else if (hashes === '##' && map) {
        module = { id: uid(), title, topics: [] }
        map.modules.push(module)
        topic = null
      } else if (hashes === '###' && module) {
        topic = {
          id: uid(),
          title,
          description: '',
          tasks: [],
          level: 0,
          note: '',
          code: '',
          audio: [],
          masteredAt: null,
          reviews: [],
          updatedAt: 0,
        }
        module.topics.push(topic)
      } else
        throw Error(
          'Ordena los encabezados como # Habilidad, ## Módulo y ### Tema.',
        )
      continue
    }
    if (!topic) continue
    if (line.startsWith('>'))
      topic.description = [topic.description, line.replace(/^>\s?/, '')]
        .filter(Boolean)
        .join('\n')
    const task = line.match(/^[-*+]\s+(?:\[([ xX])\]\s*)?(.+)$/)
    if (task)
      topic.tasks.push(
        initTask({
          id: uid(),
          title: task[2].trim(),
          done: task[1]?.toLowerCase() === 'x',
        }),
      )
  }
  if (!map || !topicsOf(map).length)
    throw Error(
      'Incluye un título (#), un módulo (##) y al menos un tema (###).',
    )
  return map
}
export function mergeMap(existing, incoming) {
  for (const next of incoming.modules) {
    const module = existing.modules.find(
      (item) => key(item.title) === key(next.title),
    )
    if (!module) {
      existing.modules.push(next)
      continue
    }
    for (const candidate of next.topics) {
      const topic = module.topics.find(
        (item) => key(item.title) === key(candidate.title),
      )
      if (!topic) {
        module.topics.push(candidate)
        continue
      }
      if (!topic.description) topic.description = candidate.description
      for (const task of candidate.tasks) {
        if (!topic.tasks.some((item) => key(item.title) === key(task.title)))
          topic.tasks.push(task)
      }
    }
  }
  return existing
}
function appendNote(lines, label, text) {
  if (!text?.trim()) return
  // A fence longer than any in the note protects headings and checklists on import.
  let fence = '~~~'
  for (const [run] of text.matchAll(/~+/g)) {
    if (run.length >= fence.length) fence = run + '~'
  }
  lines.push(
    '',
    '  **' + label + '**',
    '',
    '  ' + fence,
    text.replace(/^/gm, '  '),
    '  ' + fence,
  )
}
export function exportMarkdown(map, audioUrls = new Map()) {
  const lines = ['# ' + map.title]
  for (const module of map.modules) {
    lines.push('', '## ' + module.title)
    for (const topic of module.topics) {
      lines.push('', '### ' + topic.title)
      if (topic.description)
        lines.push(...topic.description.split('\n').map((line) => '> ' + line))
      for (const task of topic.tasks) {
        lines.push('- [' + (task.done ? 'x' : ' ') + '] ' + task.title)
        appendNote(lines, 'Explicación con mis palabras', task.explanation)
        task.voiceNotes?.forEach((clip, i) => {
          const label =
            'Nota de voz ' + (i + 1) + ' (' + Math.round(clip.duration) + ' s)'
          const url = audioUrls.get(clip.id)
          lines.push('', '  ' + (url ? '[' + label + '](' + url + ')' : label))
        })
        appendNote(lines, 'Código y errores comunes', task.codeNotes)
      }
    }
  }
  return lines.join('\n') + '\n'
}
export function dueReviews(topic, now = Date.now()) {
  return topic.level === 3 && topic.masteredAt
    ? [7, 30].filter(
        (day) =>
          now >= topic.masteredAt + day * 86400000 &&
          !topic.reviews.includes(day),
      )
    : []
}
export function markLevel(topic, level) {
  if (level === topic.level) return
  topic.level = level
  topic.updatedAt = Date.now()
  topic.masteredAt = level === 3 ? topic.updatedAt : null
  topic.reviews = []
}
