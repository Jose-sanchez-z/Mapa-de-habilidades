<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  X,
  Plus,
  Mic,
  AudioLines,
  Square,
  Code2,
  ListChecks,
  MessageSquareText,
  CheckCheck,
} from 'lucide-vue-next'
import {
  uid,
  levels,
  weights,
  markLevel,
  dueReviews,
} from '../utils/markdownParser'
import { useVoiceTools } from '../composables/useVoiceTools'
import AudioClip from './AudioClip.vue'
const props = defineProps({ topic: Object, moduleTitle: String })
const emit = defineEmits(['close'])
const task = ref(''),
  partial = ref(''),
  dialog = ref(null)
const topic = props.topic
function touch() {
  topic.updatedAt = Date.now()
}
function addTask() {
  if (task.value.trim()) {
    topic.tasks.push({ id: uid(), title: task.value.trim(), done: false })
    task.value = ''
    touch()
  }
}
const { mode, error, dictate, record, stop } = useVoiceTools(
  (text, final) => {
    if (final) {
      topic.note = [topic.note.trimEnd(), text.trim()].filter(Boolean).join(' ')
      partial.value = ''
      touch()
    } else partial.value = text
  },
  (clip) => {
    topic.audio.push(clip)
    touch()
  },
)
const explanation = computed({
  get: () => [topic.note, partial.value].filter(Boolean).join(' '),
  set: (value) => {
    topic.note = value
    touch()
  },
})
onMounted(() => {
  dialog.value.showModal()
  document.body.classList.add('dialog-open')
})
onBeforeUnmount(() => document.body.classList.remove('dialog-open'))
function reviewTopic() {
  topic.reviews.push(...dueReviews(topic))
  touch()
}
function removeClip(index) {
  topic.audio.splice(index, 1)
  touch()
}
</script>
<template>
  <dialog
    ref="dialog"
    class="detail-dialog"
    @cancel.prevent="emit('close')"
    @click="
      (e) => {
        if (
          e.target === dialog &&
          e.clientX < dialog.getBoundingClientRect().left
        )
          emit('close')
      }
    "
  >
    <div class="detail-head">
      <span class="eyebrow">{{ moduleTitle }}</span
      ><button
        class="icon-btn"
        aria-label="Cerrar detalle"
        @click="emit('close')"
      >
        <X :size="20" />
      </button>
    </div>
    <h2>{{ topic.title }}</h2>
    <p class="muted">{{ topic.description }}</p>
    <h3>Nivel de dominio</h3>
    <div class="level-grid">
      <button
        v-for="(name, i) in levels"
        :key="name"
        :class="['level', 'l' + i, { selected: topic.level === i }]"
        :aria-pressed="topic.level === i"
        @click="markLevel(topic, i)"
      >
        <i />{{ name }} <small>{{ weights[i] }}%</small>
      </button>
    </div>
    <button
      v-if="dueReviews(topic).length"
      class="secondary mt-3"
      @click="reviewTopic"
    >
      <CheckCheck :size="16" /> Registrar repaso sugerido
    </button>
    <h3><ListChecks />Subtareas</h3>
    <label v-for="item in topic.tasks" :key="item.id" class="check-row"
      ><input type="checkbox" v-model="item.done" @change="touch" /><span
        :class="{ done: item.done }"
        >{{ item.title }}</span
      ></label
    >
    <form class="inline-form" @submit.prevent="addTask">
      <input
        v-model="task"
        placeholder="Añadir una subtarea"
        aria-label="Nueva subtarea"
      /><button
        class="secondary"
        :disabled="!task.trim()"
        aria-label="Añadir subtarea"
      >
        <Plus :size="16" />
      </button>
    </form>
    <h3><MessageSquareText />Explicación con mis palabras</h3>
    <textarea
      v-model="explanation"
      :readonly="mode === 'dictating'"
      placeholder="¿Cómo se lo explicarías a otra persona?"
      aria-label="Explicación con mis palabras"
      rows="4"
    />
    <button
      class="secondary"
      :disabled="!['idle', 'dictating'].includes(mode)"
      @click="mode === 'dictating' ? stop() : dictate()"
    >
      <Mic :size="16" />{{
        mode === 'dictating' ? 'Detener dictado' : 'Dictar por voz'
      }}
    </button>
    <h3><AudioLines />Notas de voz</h3>
    <button
      class="secondary"
      :disabled="!['idle', 'recording'].includes(mode)"
      @click="mode === 'recording' ? stop() : record()"
    >
      <component :is="mode === 'recording' ? Square : Mic" :size="16" />{{
        mode === 'recording' ? 'Detener y guardar' : 'Grabar nota de voz'
      }}
    </button>
    <p class="error" role="alert" v-if="error">{{ error }}</p>
    <AudioClip
      v-for="(clip, i) in topic.audio"
      :key="clip.id"
      :clip="clip"
      @remove="removeClip(i)"
    />
    <h3><Code2 />Código y errores comunes</h3>
    <textarea
      class="mono"
      v-model="topic.code"
      @input="touch"
      rows="5"
      placeholder="Guarda un snippet, un comando o un error frecuente…"
      aria-label="Código y errores comunes"
    />
  </dialog>
</template>
