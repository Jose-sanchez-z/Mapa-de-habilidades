import { Capacitor } from '@capacitor/core'
import localforage from 'localforage'
import { toRaw } from 'vue'
import { exportMarkdown, initTask, topicsOf } from './markdownParser.js'
export const db = localforage.createInstance({
  name: 'skillmap-tracker',
  storeName: 'workspace',
  driver: localforage.INDEXEDDB,
})
export function snapshot(state) {
  return structuredClone(toRaw(state))
}
const base64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
export async function markdownWithAudio(map) {
  const urls = new Map()
  for (const topic of topicsOf(map)) {
    for (const task of topic.tasks) {
      for (const clip of task.voiceNotes ?? []) {
        const mime = clip.blob.type.split(';')[0]
        urls.set(
          clip.id,
          'data:' + mime + ';base64,' + (await base64(clip.blob)),
        )
      }
    }
  }
  return exportMarkdown(map, urls)
}
function clipsOf(topic) {
  return topic.audio.concat(
    topic.tasks.flatMap((task) => task.voiceNotes ?? []),
  )
}
export async function encodeBackup(state) {
  const copy = snapshot(state)
  for (const topic of copy.maps.flatMap(topicsOf)) {
    for (const clip of clipsOf(topic)) {
      clip.type = clip.blob.type
      clip.base64 = await base64(clip.blob)
      delete clip.blob
    }
  }
  return JSON.stringify({ version: 1, ...copy }, null, 2)
}
export async function decodeBackup(raw) {
  const data = JSON.parse(raw)
  const ids = new Set()
  function check(ok) {
    if (!ok) throw Error('El archivo no es un respaldo válido de SkillMap.')
  }
  function entity(item) {
    check(item && typeof item.id === 'string' && item.id && !ids.has(item.id))
    ids.add(item.id)
    check(typeof item.title === 'string' && item.title.trim())
  }
  check(
    data.version === 1 &&
      Array.isArray(data.maps) &&
      ['dark', 'light'].includes(data.theme),
  )
  for (const map of data.maps) {
    entity(map)
    check(
      Array.isArray(map.modules) &&
        ['purple', 'blue', 'green'].includes(map.color),
    )
    for (const module of map.modules) {
      entity(module)
      check(Array.isArray(module.topics))
      for (const topic of module.topics) {
        entity(topic)
        check(
          Number.isInteger(topic.level) && topic.level >= 0 && topic.level <= 3,
        )
        check(
          ['note', 'code', 'description'].every(
            (k) => typeof topic[k] === 'string',
          ),
        )
        check(
          Array.isArray(topic.tasks) &&
            Array.isArray(topic.audio) &&
            Array.isArray(topic.reviews) &&
            topic.reviews.every((d) => [7, 30].includes(d)),
        )
        check(
          Number.isFinite(topic.updatedAt) &&
            (topic.masteredAt === null || Number.isFinite(topic.masteredAt)),
        )
        for (const task of topic.tasks) {
          entity(task)
          initTask(task)
          check(
            typeof task.done === 'boolean' &&
              typeof task.explanation === 'string' &&
              typeof task.codeNotes === 'string' &&
              Number.isFinite(task.updatedAt) &&
              Array.isArray(task.voiceNotes),
          )
        }
        for (const clip of clipsOf(topic)) {
          check(
            typeof clip.id === 'string' &&
              !ids.has(clip.id) &&
              Number.isFinite(clip.duration) &&
              clip.duration >= 0 &&
              Number.isFinite(clip.createdAt),
          )
          ids.add(clip.id)
          check(
            typeof clip.type === 'string' &&
              /^audio\/[\w.+-]+(?:;.*)?$/i.test(clip.type) &&
              typeof clip.base64 === 'string',
          )
          clip.blob = new Blob(
            [Uint8Array.from(atob(clip.base64), (char) => char.charCodeAt(0))],
            { type: clip.type },
          )
          delete clip.base64
        }
      }
    }
  }
  return { theme: data.theme, maps: data.maps }
}
export async function download(name, data, type) {
  name = name.replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 180)
  if (Capacitor.isNativePlatform()) {
    const { Filesystem, Directory, Encoding } =
      await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')
    const { uri } = await Filesystem.writeFile({
      path: name,
      data,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    })
    await Share.share({ files: [uri], title: name })
    return
  }
  const url = URL.createObjectURL(new Blob([data], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
