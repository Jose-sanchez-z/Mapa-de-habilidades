<script setup>
import { ref } from 'vue'
import { Upload, Download } from 'lucide-vue-next'
import { encodeBackup, decodeBackup, download } from '../utils/storage'
const props = defineProps({ state: Object })
const emit = defineEmits(['restore', 'notify'])
const file = ref(null),
  pending = ref(null),
  busy = ref(false),
  error = ref('')
async function save() {
  busy.value = true
  error.value = ''
  try {
    await download(
      'skillmap-' + new Date().toISOString().slice(0, 10) + '.json',
      await encodeBackup(props.state),
      'application/json',
    )
  } catch {
    error.value = 'No se pudo exportar el respaldo.'
  } finally {
    busy.value = false
  }
}
async function read(e) {
  const f = e.target.files[0]
  if (!f) return
  busy.value = true
  pending.value = null
  error.value = ''
  try {
    pending.value = await decodeBackup(await f.text())
  } catch {
    error.value = 'El archivo no es un respaldo JSON válido de SkillMap.'
  } finally {
    busy.value = false
    e.target.value = ''
  }
}
function restore() {
  emit('restore', pending.value)
  pending.value = null
}
function dismiss() {
  if (!pending.value) return false
  pending.value = null
  return true
}
defineExpose({ dismiss })
</script>
<template>
  <div class="page-head">
    <div>
      <h1>Respaldo de datos<span class="title-dot">.</span></h1>
      <p>Guarda una copia completa de tus mapas, progreso y evidencias.</p>
    </div>
  </div>
  <div class="two-col">
    <div class="surface pad">
      <Download class="mb-4" />
      <h2>Exportar respaldo</h2>
      <p class="muted my-4">
        Descarga un archivo JSON con las notas, subtareas, fragmentos de código
        y grabaciones de todos tus mapas.
      </p>
      <button class="primary" :disabled="busy" @click="save">
        Exportar respaldo completo
      </button>
    </div>
    <div class="surface pad">
      <Upload class="mb-4" />
      <h2>Importar respaldo</h2>
      <p class="muted my-4">
        Selecciona un respaldo para restaurar tu espacio de aprendizaje en este
        dispositivo.
      </p>
      <button class="secondary" :disabled="busy" @click="file.click()">
        Seleccionar archivo JSON</button
      ><input
        ref="file"
        hidden
        type="file"
        accept=".json,application/json"
        @change="read"
      />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div v-if="pending" class="confirm">
        <p>
          Se reemplazarán tus {{ state.maps.length }} mapas actuales por los
          {{ pending.maps.length }} mapas del respaldo.
        </p>
        <div class="flex gap-2 mt-3">
          <button
            class="primary"
            @click="restore"
          >
            Restaurar respaldo</button
          ><button class="secondary" @click="pending = null">Cancelar</button>
        </div>
      </div>
    </div>
  </div>
</template>
