<script setup>
import { ref, computed, watch } from 'vue'
import { ChevronDown, ChevronRight, Layers3, Download } from 'lucide-vue-next'
import {
  topicsOf,
  progress,
  levels,
  dueReviews,
} from '../utils/markdownParser'
import { download, markdownWithAudio } from '../utils/storage'
const props = defineProps({ map: Object, maps: Array })
const emit = defineEmits(['open', 'select', 'notify', 'import'])
const filter = ref(0),
  expanded = ref([])
watch(
  () => props.map?.id,
  () => {
    filter.value = 0
    expanded.value = props.map?.modules.slice(0, 1).map((m) => m.id) || []
  },
  { immediate: true },
)
const groups = computed(() =>
  (props.map?.modules || [])
    .map((m) => ({
      ...m,
      shown: m.topics.filter(
        (t) =>
          filter.value === 0 ||
          (filter.value === 5
            ? dueReviews(t).length
            : t.level === filter.value - 1),
      ),
    }))
    .filter((m) => m.shown.length),
)
function toggle(id) {
  expanded.value = expanded.value.includes(id)
    ? expanded.value.filter((x) => x !== id)
    : [...expanded.value, id]
}
async function save() {
  try {
    await download(
      props.map.title + '.md',
      await markdownWithAudio(props.map),
      'text/markdown',
    )
  } catch {
    emit('notify', 'No se pudo exportar el mapa.')
  }
}
function selectFilter(index) {
  filter.value = index
  expanded.value = props.map.modules.map(m => m.id)
}
</script>
<template>
  <template v-if="map"
    ><div class="page-head">
      <div>
        <h1>Mapa de ruta<span class="title-dot">.</span></h1>
        <p>Explora los módulos y registra tu aprendizaje tema por tema.</p>
      </div>
      <button class="secondary" @click="save">
        <Download :size="16" /> Exportar Markdown
      </button>
    </div>
    <div class="surface route-summary" :class="map.color">
      <label class="field-label" for="map-select">Habilidad</label
      ><select
        id="map-select"
        :value="map.id"
        @change="emit('select', $event.target.value)"
      >
        <option v-for="m in maps" :value="m.id">{{ m.title }}</option>
      </select>
      <div class="progress-label">
        <span
          >{{ map.modules.length }} módulos ·
          {{ topicsOf(map).length }} temas</span
        ><strong>{{ progress(topicsOf(map)) }}%</strong>
      </div>
      <div class="track">
        <i :style="{ width: progress(topicsOf(map)) + '%' }" />
      </div>
    </div>
    <div class="filters">
      <button
        v-for="(name, i) in [
          'Todos',
          'Pendientes',
          'En estudio',
          'Practicados',
          'Dominados',
          'Para repasar',
        ]"
        :class="{ active: filter === i }"
        @click="selectFilter(i)"
      >
        {{ name }}
      </button>
    </div>
    <div class="module surface" v-for="m in groups" :key="m.id">
      <button
        class="module-title"
        :aria-expanded="expanded.includes(m.id)"
        @click="toggle(m.id)"
      >
        <Layers3 :size="19" /><strong>{{ m.title }}</strong
        ><span>{{ progress(m.topics) }}%</span
        ><component
          :is="expanded.includes(m.id) ? ChevronDown : ChevronRight"
          :size="17"
        />
      </button>
      <div v-if="expanded.includes(m.id)">
        <button
          class="topic-row"
          v-for="t in m.shown"
          :key="t.id"
          @click="emit('open', t, m.title)"
        >
          <span>{{ t.title }}</span
          ><small v-if="dueReviews(t).length" class="review-label"
            >Repaso sugerido</small
          ><small class="level-tag" :class="'l' + t.level"
            ><i />{{ levels[t.level] }}</small
          ><ChevronRight :size="15" />
        </button>
      </div>
    </div>
    <p v-if="!groups.length" class="empty">No hay temas con este filtro.</p>
  </template>
  <div v-else class="empty">
    <h2>Aún no tienes mapas</h2>
    <button class="primary mt-3" @click="emit('import')">Importar mapa</button>
  </div>
</template>
