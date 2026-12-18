<script setup>
import { computed, ref } from 'vue'
import {
  ClipboardCopy,
  FileUp,
  FileText,
  Import,
  Sparkles,
} from 'lucide-vue-next'
import { parseMarkdown, topicsOf, key } from '../utils/markdownParser'
const props = defineProps({ maps: Array })
const emit = defineEmits(['save', 'notify'])
const source = ref(''),
  target = ref('auto'),
  file = ref(null),
  showPrompt = ref(false)
const prompt =
  'Crea una ruta de aprendizaje para [habilidad y objetivo]. Devuelve solo Markdown sin bloques de código. Usa un único # Título de la habilidad. Divide la ruta en ## Módulos en orden de dificultad. Dentro de cada módulo usa ### Tema para cada concepto. Después de cada tema incluye > Objetivo práctico y una lista de subtareas concretas con - [ ]. Evita encabezados de otros niveles.'
const example =
  '# Mi habilidad\n\n## Primer módulo\n### Primer tema\n> Objetivo práctico\n- [ ] Completar un ejercicio'
const parsed = computed(() => {
  if (!source.value.trim()) return {}
  try {
    return { map: parseMarkdown(source.value) }
  } catch (e) {
    return { error: e.message }
  }
})
const match = computed(() =>
  props.maps.find((m) =>
    target.value === 'auto'
      ? key(m.title) === key(parsed.value.map?.title || '')
      : m.id === target.value,
  ),
)
async function upload(e) {
  try {
    const f = e.target.files[0]
    if (f) source.value = await f.text()
  } catch {
    emit('notify', 'No se pudo leer el archivo.')
  } finally {
    e.target.value = ''
  }
}
async function copy() {
  try {
    await navigator.clipboard.writeText(prompt)
    emit('notify', 'Prompt copiado al portapapeles.')
  } catch {
    showPrompt.value = true
  }
}
function dismiss() {
  if (!showPrompt.value) return false
  showPrompt.value = false
  return true
}
defineExpose({ dismiss })
</script>
<template>
  <div class="page-head">
    <div>
      <h1>Importar desde IA<span class="title-dot">.</span></h1>
      <p>Convierte una ruta en Markdown en tu próximo mapa de aprendizaje.</p>
    </div>
  </div>
  <div class="surface prompt-box">
    <Sparkles />
    <div>
      <h3>Prompt maestro para IA</h3>
      <p>
        Pídele a Claude, ChatGPT o Gemini una ruta con el formato compatible.
      </p>
    </div>
    <button class="secondary" @click="copy">
      <ClipboardCopy :size="15" /> Copiar prompt maestro para IA
    </button>
  </div>
  <textarea
    v-if="showPrompt"
    readonly
    :value="prompt"
    aria-label="Prompt para copiar"
    @focus="$event.target.select()"
  />
  <div class="two-col">
    <section class="surface pad">
      <div class="section-head">
        <h2>Markdown</h2>
        <button class="text-btn" @click="file.click()">
          <FileUp :size="16" /> Subir .md</button
        ><input
          ref="file"
          hidden
          type="file"
          accept=".md,.markdown,text/markdown,text/plain"
          @change="upload"
        />
      </div>
      <textarea
        v-model="source"
        class="mono import-area"
        :placeholder="example"
        aria-label="Markdown del mapa"
      /><label class="field-label" for="merge">Destino de importación</label
      ><select id="merge" v-model="target">
        <option value="auto">Detectar por título</option>
        <option v-for="m in maps" :value="m.id">
          Fusionar con {{ m.title }}
        </option>
      </select>
    </section>
    <section class="surface pad">
      <h2>Vista previa</h2>
      <div v-if="parsed.map" class="preview">
        <h3>{{ parsed.map.title }}</h3>
        <p class="muted">
          {{ parsed.map.modules.length }} módulos ·
          {{ topicsOf(parsed.map).length }} temas
        </p>
        <details v-for="m in parsed.map.modules" open>
          <summary>{{ m.title }}</summary>
          <div v-for="t in m.topics">
            <strong>{{ t.title }}</strong>
            <p v-if="t.description">{{ t.description }}</p>
            <small v-for="task in t.tasks"
              >{{ task.done ? '☑' : '☐' }} {{ task.title }}</small
            >
          </div>
        </details>
        <p class="muted" v-if="match">
          Se añadirán los contenidos nuevos a {{ match.title }}. Tu progreso y
          bitácora se conservan.
        </p>
        <button
          class="primary mt-3"
          @click="emit('save', parsed.map, match?.id)"
        >
          <Import :size="16" />{{ match ? 'Fusionar mapa' : 'Guardar mapa' }}
        </button>
      </div>
      <div v-else class="empty">
        <FileText />
        <p>
          {{ parsed.error || 'Pega tu Markdown para ver los módulos y temas.' }}
        </p>
      </div>
    </section>
  </div>
</template>
