<script setup>
import { computed, ref } from 'vue'
import {
  Mic,
  AudioLines,
  Square,
  Code2,
  MessageSquareText,
} from 'lucide-vue-next'
import { useVoiceTools } from '../composables/useVoiceTools'
import AudioClip from './AudioClip.vue'

const props = defineProps({ topic: Object, task: Object })
// Each keyed editor owns its target, including clips finalized after navigating back.
const { topic, task } = props
const entry = task ?? topic
const noteKey = task ? 'explanation' : 'note'
const codeKey = task ? 'codeNotes' : 'code'
const clips = task ? task.voiceNotes : topic.audio
const partial = ref('')
function touch() {
  entry.updatedAt = topic.updatedAt = Date.now()
}
function removeClip(index) {
  clips.splice(index, 1)
  touch()
}
const { mode, error, dictate, record, stop } = useVoiceTools(
  (text, final) => {
    if (final) {
      entry[noteKey] = [entry[noteKey].trimEnd(), text.trim()]
        .filter(Boolean)
        .join(' ')
      partial.value = ''
      touch()
    } else partial.value = text
  },
  (clip) => {
    clips.push(clip)
    touch()
  },
)
const explanation = computed({
  get: () => [entry[noteKey], partial.value].filter(Boolean).join(' '),
  set: (value) => {
    entry[noteKey] = value
    touch()
  },
})
</script>
<template>
  <h3>
    <MessageSquareText />{{
      task ? 'Lo que aprendí' : 'Explicación con mis palabras'
    }}
  </h3>
  <p v-if="task" class="muted mb-2">Explicación con mis palabras</p>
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
    v-for="(clip, i) in clips"
    :key="clip.id"
    :clip="clip"
    @remove="removeClip(i)"
  />
  <h3><Code2 />Código y errores comunes</h3>
  <textarea
    class="mono"
    v-model="entry[codeKey]"
    @input="touch"
    rows="5"
    placeholder="Guarda un snippet, un comando o un error frecuente…"
    aria-label="Código y errores comunes"
  />
</template>
