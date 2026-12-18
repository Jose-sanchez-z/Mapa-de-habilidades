import test from 'node:test'
import assert from 'node:assert/strict'
import { parseMarkdown, topicsOf } from '../src/utils/markdownParser.js'
import { decodeBackup, encodeBackup } from '../src/utils/storage.js'

test('restaura subtareas antiguas con campos vacíos e independientes', async () => {
  const map = parseMarkdown('# A\n## B\n### C\n- Uno\n- Dos')
  const [topic] = topicsOf(map)
  topic.tasks = topic.tasks.map(({ id, title, done }) => ({ id, title, done }))
  const data = await decodeBackup(
    await encodeBackup({ maps: [map], theme: 'dark' }),
  )
  const [a, b] = topicsOf(data.maps[0])[0].tasks
  assert.deepEqual(
    [a.explanation, a.codeNotes, a.voiceNotes, a.updatedAt],
    ['', '', [], 0],
  )
  assert.notEqual(a.voiceNotes, b.voiceNotes)
})

test('valida y restaura las grabaciones de subtarea por separado', async () => {
  const map = parseMarkdown('# A\n## B\n### C\n- Uno')
  const [topic] = topicsOf(map)
  const clip = {
    id: 'voz',
    createdAt: 1,
    duration: 2,
    type: 'audio/webm',
    base64: 'YWJj',
  }
  topic.tasks[0].voiceNotes.push(clip)
  const restore = () =>
    decodeBackup(JSON.stringify({ version: 1, theme: 'dark', maps: [map] }))
  const data = await restore()
  const [restored] = topicsOf(data.maps[0])
  assert.deepEqual(restored.audio, [])
  assert.equal(await restored.tasks[0].voiceNotes[0].blob.text(), 'abc')
  clip.type = 'text/html'
  await assert.rejects(restore, /respaldo válido/)
})
