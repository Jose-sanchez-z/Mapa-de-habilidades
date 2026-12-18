import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parseMarkdown,
  mergeMap,
  topicsOf,
  markLevel,
  progress,
  dueReviews,
  exportMarkdown,
} from '../src/utils/markdownParser.js'
const source =
  '# Python\r\n## 1. Inicio\r\n### Tipos\r\n> Uno\r\n> Dos\r\n- [X] Practicar\r\n* Explicar'
test('interpreta Markdown y conserva objetivos y checklist al exportar', () => {
  const map = parseMarkdown('\uFEFF' + source + '\n```js\n# falso\n```')
  const [topic] = topicsOf(parseMarkdown(exportMarkdown(map)))
  assert.equal(topic.description, 'Uno\nDos')
  assert.deepEqual(
    topic.tasks.map((t) => [t.title, t.done]),
    [
      ['Practicar', true],
      ['Explicar', false],
    ],
  )
})
test('rechaza entradas sin jerarquía estudiable', () => {
  for (const bad of [
    '',
    '# Solo',
    '# Ruta\n### Sin módulo',
    source + '\n# Otra',
  ])
    assert.throws(() => parseMarkdown(bad))
})
test('la fusión incremental conserva evidencias y es idempotente', () => {
  const map = parseMarkdown(source),
    [topic] = topicsOf(map)
  topic.code = 'int(1)'
  topic.note = 'Mis notas'
  topic.audio.push({ blob: new Blob(['audio']) })
  markLevel(topic, 3)
  const incoming = parseMarkdown(
    '# Python\n## Inicio\n### TIPOS\n- Practicar\n- Otro\n### Listas\n## Segundo\n### Funciones',
  )
  mergeMap(map, incoming)
  mergeMap(map, incoming)
  assert.equal(map.modules.length, 2)
  assert.equal(topicsOf(map).length, 3)
  assert.equal(topic.tasks.length, 3)
  assert.equal(topic.tasks[0].done, true)
  assert.deepEqual(
    [topic.level, topic.code, topic.note, topic.audio.length],
    [3, 'int(1)', 'Mis notas', 1],
  )
})
test('pondera cada tema y agenda los repasos al día 7 y al 30', () => {
  assert.equal(progress([0, 1, 2, 3].map((level) => ({ level }))), 50)
  const [t] = topicsOf(parseMarkdown(source))
  markLevel(t, 3)
  const day = 86400000
  assert.deepEqual(dueReviews(t, t.masteredAt + 7 * day - 1), [])
  assert.deepEqual(dueReviews(t, t.masteredAt + 7 * day), [7])
  t.reviews.push(7)
  assert.deepEqual(dueReviews(t, t.masteredAt + 30 * day), [30])
  markLevel(t, 1)
  assert.deepEqual(dueReviews(t), [])
  assert.equal(t.masteredAt, null)
})

test('exporta las notas debajo de su subtarea sin modificar la jerarquía', () => {
  const map = parseMarkdown(source)
  const [topic] = topicsOf(map)
  const [task] = topic.tasks
  task.explanation = 'Aprendí a convertir un texto\n- [ ] ejemplo en la nota'
  task.codeNotes = '~~~\n# comentario\nprint(int("1"))\n~~~'
  task.voiceNotes.push({ id: 'clip', duration: 2 })
  const md = exportMarkdown(
    map,
    new Map([['clip', 'data:audio/webm;base64,YQ==']]),
  )
  assert.match(
    md,
    /Practicar[\s\S]*Aprendí[\s\S]*Nota de voz 1[\s\S]*data:audio\/webm;base64,YQ==[\s\S]*print\(int[\s\S]*Explicar/,
  )
  const [reimported] = topicsOf(parseMarkdown(md))
  assert.equal(reimported.description, topic.description)
  assert.deepEqual(
    reimported.tasks.map((t) => t.title),
    ['Practicar', 'Explicar'],
  )
  mergeMap(map, parseMarkdown(source))
  assert.equal(topic.tasks[0].voiceNotes[0].id, 'clip')
  assert.equal(topic.tasks[0].explanation, task.explanation)
})
