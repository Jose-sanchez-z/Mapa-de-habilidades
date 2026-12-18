<script setup>
import { computed, ref } from 'vue'
import {
  ArrowRight,
  ArrowUpRight,
  Layers3,
  ListTree,
  BadgeCheck,
  TrendingUp,
  Crosshair,
  Clock3,
  Plus,
  Search,
  X,
} from 'lucide-vue-next'
import { topicsOf, progress, dueReviews } from '../utils/markdownParser'
import TerrainArt from './TerrainArt.vue'
import RouteArt from './RouteArt.vue'
const props = defineProps({ maps: Array })
const emit = defineEmits(['open', 'focus', 'import'])
const all = computed(() => props.maps.flatMap(topicsOf))
const stats = computed(() => [
  [Layers3, 'Habilidades', props.maps.length, 'amber'],
  [ListTree, 'Temas totales', all.value.length, 'blue'],
  [
    BadgeCheck,
    'Dominados',
    all.value.filter((t) => t.level === 3).length,
    'green',
  ],
  [TrendingUp, 'Progreso global', progress(all.value) + '%', 'purple'],
])
const searching = ref(false),
  query = ref('')
const cards = computed(() =>
  props.maps
    .map((map, i) => {
      const topics = topicsOf(map)
      return {
        map,
        number: i + 1,
        pct: progress(topics),
        total: topics.length,
        mastered: topics.filter((t) => t.level === 3).length,
        pending: topics.filter((t) => !t.level).length,
        recent: topics
          .filter((t) => t.updatedAt)
          .sort((a, b) => b.updatedAt - a.updatedAt)[0],
      }
    })
    .filter((c) =>
      c.map.title.toLowerCase().includes(query.value.trim().toLowerCase()),
    ),
)
const nextCount = computed(() =>
  Math.min(3, all.value.filter((t) => !t.level).length),
)
const reviews = computed(
  () => all.value.filter((t) => dueReviews(t).length).length,
)
function toggleSearch() {
  searching.value = !searching.value
  query.value = ''
}
function dismiss() {
  if (!searching.value) return false
  toggleSearch()
  return true
}
defineExpose({ dismiss })
</script>
<template>
  <div class="page-head">
    <div>
      <h1>Panel de aprendizaje<span class="title-dot">.</span></h1>
      <p>Tu progreso, tus rutas y tu próxima sesión de estudio.</p>
    </div>
    <button class="primary" @click="emit('import')">
      <Plus :size="18" /> Importar mapa
    </button>
  </div>
  <section class="focus-banner">
    <TerrainArt />
    <div class="hero-shade"></div>
    <div class="hero-content">
      <div class="hero-kicker"><Crosshair :size="14" /> MODO ENFOQUE</div>
      <h2>¿Qué estudio hoy?</h2>
      <p>
        {{
          nextCount
            ? 'Tienes ' +
              nextCount +
              ' temas pendientes para tu próxima sesión.'
            : reviews
              ? 'Tienes temas listos para repasar.'
              : 'Organiza tu próxima sesión de estudio.'
        }}
      </p>
      <button class="hero-btn" @click="emit('focus')">
        Iniciar sesión de enfoque <ArrowRight :size="15" />
      </button>
    </div>
  </section>
  <div class="stat-grid">
    <div v-for="[icon, name, value, color] in stats" :key="name" class="stat">
      <div class="stat-icon" :class="color">
        <component :is="icon" :size="19" />
      </div>
      <div>
        <span>{{ name }}</span
        ><strong>{{ value }}</strong>
      </div>
    </div>
  </div>
  <section>
    <div class="section-head">
      <div class="section-name">
        <h2>Mis habilidades</h2>
        <span class="count">{{ maps.length }}</span>
      </div>
      <div class="search-wrap">
        <input
          v-if="searching"
          v-model="query"
          placeholder="Buscar habilidad"
          aria-label="Buscar habilidad"
          autofocus
        /><button
          class="icon-btn"
          :title="searching ? 'Cerrar búsqueda' : 'Buscar habilidad'"
          @click="toggleSearch"
        >
          <component :is="searching ? X : Search" :size="18" />
        </button>
      </div>
    </div>
    <div class="cards">
      <button
        v-for="c in cards"
        :key="c.map.id"
        class="map-card"
        :class="c.map.color"
        @click="emit('open', c.map.id)"
      >
        <RouteArt :color="c.map.color" :number="c.number" />
        <div class="card-body">
          <div class="card-title">
            <h3>{{ c.map.title }}</h3>
            <ArrowUpRight :size="17" />
          </div>
          <p class="meta">
            <Layers3 :size="13" /> {{ c.map.modules.length }} módulos <b>·</b>
            {{ c.total }} temas
          </p>
          <div class="progress-label">
            <span>Progreso</span><strong>{{ c.pct }}%</strong>
          </div>
          <div class="track"><i :style="{ width: c.pct + '%' }" /></div>
          <div class="card-counts">
            <span><i />{{ c.mastered }} dominados</span
            ><span>{{ c.pending }} pendientes</span>
          </div>
        </div>
        <div class="last">
          <Clock3 :size="13" /><span>{{
            c.recent ? 'Último: ' + c.recent.title : 'Sin actividad todavía'
          }}</span>
        </div>
      </button>
    </div>
    <p v-if="!cards.length" class="empty">
      No hay mapas que coincidan con tu búsqueda.
    </p>
  </section>
</template>
