<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import {
  LayoutDashboard,
  Route,
  FileInput,
  Crosshair,
  DatabaseBackup,
  Moon,
  Sun,
  PanelLeft,
  Check,
  Menu,
  CalendarDays,
} from 'lucide-vue-next'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import Dashboard from './components/Dashboard.vue'
import MapView from './components/MapView.vue'
import FocusView from './components/FocusView.vue'
import ImportView from './components/ImportView.vue'
import BackupView from './components/BackupView.vue'
import TopicPanel from './components/TopicPanel.vue'
import { db, snapshot } from './utils/storage'
import { initTask, mergeMap, topicsOf } from './utils/markdownParser'
import { seedMaps } from './utils/examples'
const items = [
  ['dashboard', 'Vista general', LayoutDashboard],
  ['map', 'Mapa de ruta', Route],
  ['import', 'Importar desde IA', FileInput],
  ['focus', 'Modo enfoque', Crosshair],
]
const state = ref(null),
  loadError = ref(''),
  saveError = ref(''),
  saving = ref(false),
  notice = ref(''),
  panel = ref(null),
  topicPanel = ref(null),
  dashboard = ref(null),
  importer = ref(null),
  backup = ref(null),
  menu = ref(false)
const page = ref('dashboard'),
  mapId = ref('')
let writeActive = false,
  dirty = false,
  timer
function notify(message) {
  notice.value = message
  clearTimeout(timer)
  timer = setTimeout(() => (notice.value = ''), 4200)
}
async function persist() {
  dirty = true
  if (writeActive) return
  writeActive = true
  saving.value = true
  try {
    while (dirty) {
      dirty = false
      await db.setItem('data', snapshot(state.value))
    }
    saveError.value = ''
  } catch {
    saveError.value =
      'No se pudo guardar en este dispositivo. Reintenta o exporta un respaldo.'
  } finally {
    writeActive = false
    saving.value = false
  }
}
watch(
  state,
  () => {
    if (state.value) {
      document.documentElement.dataset.theme = state.value.theme
      persist()
    }
  },
  { deep: true },
)
function syncRoute() {
  const [name, id] = location.hash.slice(1).split('/')
  page.value = [...items.map((i) => i[0]), 'backup'].includes(name)
    ? name
    : 'dashboard'
  if (id) mapId.value = id
  panel.value = null
  menu.value = false
  window.scrollTo(0, 0)
}
function go(name, id) {
  menu.value = false
  location.hash = name + (id ? '/' + id : '')
}
function androidBack() {
  if (panel.value) {
    if (topicPanel.value?.backToTopic()) return
    const { sourceMapId } = panel.value
    panel.value = null
    if (sourceMapId) go('map', sourceMapId)
    return
  }
  if (menu.value) {
    menu.value = false
    return
  }
  const picker = document.activeElement
  if (
    picker instanceof HTMLSelectElement &&
    (!CSS.supports('selector(:open)') || picker.matches(':open'))
  ) {
    picker.blur()
    return
  }
  if (
    dashboard.value?.dismiss() ||
    importer.value?.dismiss() ||
    backup.value?.dismiss()
  )
    return
  // A tab click updates the hash before the hashchange handler renders the page.
  if (
    page.value !== 'dashboard' ||
    (location.hash && location.hash !== '#dashboard')
  )
    go('dashboard')
  else App.minimizeApp()
}
let backListener
onMounted(async () => {
  if (Capacitor.getPlatform() === 'android')
    backListener = App.addListener('backButton', androidBack)
  syncRoute()
  window.addEventListener('hashchange', syncRoute)
  try {
    const data = (await db.getItem('data')) || {
      maps: seedMaps(),
      theme: 'dark',
    }
    for (const topic of data.maps.flatMap(topicsOf))
      topic.tasks.forEach(initTask)
    state.value = data
  } catch {
    loadError.value =
      'No se pudo abrir IndexedDB. Permite el almacenamiento del sitio y vuelve a cargar.'
  }
})
onBeforeUnmount(() => {
  backListener?.then((handle) => handle.remove())
  clearTimeout(timer)
  window.removeEventListener('hashchange', syncRoute)
})
const currentMap = computed(
  () =>
    state.value?.maps.find((m) => m.id === mapId.value) || state.value?.maps[0],
)
const currentTitle = computed(
  () => items.find((i) => i[0] === page.value)?.[1] || 'Respaldo de datos',
)
const openTopic = (topic, moduleTitle, sourceMapId) => {
  panel.value = { topic, moduleTitle, sourceMapId }
}
function importMap(map, id) {
  const existing = state.value.maps.find((m) => m.id === id)
  if (existing) mergeMap(existing, map)
  else {
    map.color = ['purple', 'blue', 'green'][state.value.maps.length % 3]
    state.value.maps.push(map)
  }
  notify(
    existing
      ? 'Mapa fusionado. Tu progreso se ha conservado.'
      : 'Mapa importado.',
  )
  go('map', existing?.id || map.id)
}
const today = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}).format(new Date())
function restoreBackup(next) {
  state.value = next
  notify('Respaldo importado.')
  go('dashboard')
}
</script>
<template>
  <div v-if="state" class="app-shell">
    <div class="mobile-shade" v-if="menu" @click="menu = false"></div>
    <aside :class="{ shown: menu }" @keydown.esc="menu = false">
      <button class="brand" @click="go('dashboard')">
        <img src="/icon.svg" width="36" height="36" alt="" /><span
          >SkillMap <b>TRACKER</b></span
        >
      </button>
      <div class="nav-caption">ESPACIO DE TRABAJO</div>
      <nav>
        <button
          v-for="[id, name, icon] in items"
          :class="{ active: page === id }"
          :aria-current="page === id ? 'page' : undefined"
          @click="go(id)"
        >
          <component :is="icon" :size="18" />{{ name }}<i v-if="page === id" />
        </button>
      </nav>
      <div class="side-bottom">
        <div class="nav-caption">PREFERENCIAS</div>
        <button :class="{ active: page === 'backup' }" @click="go('backup')">
          <DatabaseBackup :size="17" />Respaldo de datos
        </button>
        <button
          @click="state.theme = state.theme === 'dark' ? 'light' : 'dark'"
          role="switch"
          :aria-checked="state.theme === 'dark'"
        >
          <component :is="state.theme === 'dark' ? Moon : Sun" :size="17" />Modo
          oscuro
          <span class="switch" :class="{ on: state.theme === 'dark' }"
            ><i
          /></span>
        </button>
        <div class="local-status">
          <i />{{
            saving
              ? 'Guardando…'
              : saveError
                ? 'Error de guardado'
                : 'Almacenamiento local'
          }}
        </div>
      </div>
    </aside>
    <main>
      <header class="topbar">
        <button
          class="mobile-toggle icon-btn"
          aria-label="Abrir navegación"
          :aria-expanded="menu"
          @click="menu = !menu"
        >
          <Menu :size="20" /></button
        ><span class="crumb"
          ><PanelLeft :size="16" /> <b>/</b> Mi espacio <b>/</b>
          <strong>{{ currentTitle }}</strong></span
        ><span class="date"><CalendarDays :size="14" />{{ today }}</span>
      </header>
      <div class="content">
        <div v-if="saveError" class="error" role="alert">
          {{ saveError }}
          <button class="secondary" @click="persist">Reintentar</button>
        </div>
        <Dashboard
          ref="dashboard"
          v-if="page === 'dashboard'"
          :maps="state.maps"
          @import="go('import')"
          @open="(id) => go('map', id)"
          @focus="go('focus')"
        />
        <MapView
          v-if="page === 'map'"
          :maps="state.maps"
          :map="currentMap"
          @select="(id) => go('map', id)"
          @open="openTopic"
          @notify="notify"
          @import="go('import')"
        />
        <ImportView
          ref="importer"
          v-if="page === 'import'"
          :maps="state.maps"
          @save="importMap"
          @notify="notify"
        />
        <FocusView
          v-show="page === 'focus'"
          :maps="state.maps"
          @open="openTopic"
        />
        <BackupView
          ref="backup"
          v-if="page === 'backup'"
          :state="state"
          @restore="restoreBackup"
        />
      </div>
    </main>
    <nav class="bottom-tabs">
      <button
        v-for="[id, name, icon] in items"
        :class="{ active: page === id }"
        @click="go(id)"
      >
        <component :is="icon" :size="19" />{{
          {
            dashboard: 'Inicio',
            map: 'Mapa',
            import: 'Importar',
            focus: 'Enfoque',
          }[id]
        }}
      </button>
    </nav>
    <TopicPanel
      ref="topicPanel"
      v-if="panel"
      :key="panel.topic.id"
      :topic="panel.topic"
      :module-title="panel.moduleTitle"
      @close="panel = null"
    />
    <div v-if="notice" class="toast" role="status">
      <Check :size="16" />{{ notice }}
    </div>
  </div>
  <div v-else class="loading" role="status">
    {{ loadError || 'Abriendo SkillMap…' }}
  </div>
</template>
