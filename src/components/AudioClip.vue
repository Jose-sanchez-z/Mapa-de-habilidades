<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { Play, Pause, Trash2 } from 'lucide-vue-next'
const props = defineProps({ clip: Object })
defineEmits(['remove'])
const url = URL.createObjectURL(props.clip.blob)
const player = ref(null),
  position = ref(0),
  playing = ref(false),
  error = ref('')
const clock = (seconds) =>
  Math.floor(seconds / 60) +
  ':' +
  String(Math.floor(seconds % 60)).padStart(2, '0')
async function toggle() {
  if (playing.value) player.value.pause()
  else {
    try {
      await player.value.play()
      error.value = ''
    } catch {
      error.value =
        'Este dispositivo no puede reproducir el formato de esta nota.'
    }
  }
}
onBeforeUnmount(() => {
  player.value?.pause()
  URL.revokeObjectURL(url)
})
function rewind() {
  playing.value = false
  position.value = 0
}
</script>
<template>
  <div class="audio-clip">
    <span>{{ new Date(clip.createdAt).toLocaleDateString('es-CO') }}</span>
    <audio
      ref="player"
      :src="url"
      preload="metadata"
      @timeupdate="position = $event.currentTarget.currentTime"
      @play="playing = true"
      @pause="playing = false"
      @ended="rewind"
    />
    <button
      class="icon-btn"
      :aria-label="playing ? 'Pausar nota' : 'Reproducir nota'"
      @click="toggle"
    >
      <component :is="playing ? Pause : Play" :size="15" />
    </button>
    <input
      type="range"
      min="0"
      :max="clip.duration"
      step="0.05"
      :value="position"
      aria-label="Progreso de la nota de voz"
      @input="player.currentTime = Number($event.target.value)"
    />
    <small>{{ clock(position) }} / {{ clock(clip.duration) }}</small>
    <button
      class="icon-btn"
      title="Eliminar nota de voz"
      @click="$emit('remove')"
    >
      <Trash2 :size="16" />
    </button>
    <p v-if="error" role="alert">{{ error }}</p>
  </div>
</template>
