<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'
import {
  X,
  Plus,
  ArrowLeft,
  ChevronRight,
  FileText,
  ListChecks,
  CheckCheck,
} from 'lucide-vue-next'
import {
  uid,
  initTask,
  levels,
  weights,
  markLevel,
  dueReviews,
} from '../utils/markdownParser'
import NotesEditor from './NotesEditor.vue'
const props = defineProps({ topic: Object, moduleTitle: String })
const emit = defineEmits(['close'])
const task = ref(''),
  selected = ref(null),
  dialog = ref(null),
  returnButton = ref(null)
const topic = props.topic
function touch(item) {
  topic.updatedAt = Date.now()
  if (item) item.updatedAt = topic.updatedAt
}
function addTask() {
  if (task.value.trim()) {
    topic.tasks.push(
      initTask({ id: uid(), title: task.value.trim(), done: false }),
    )
    task.value = ''
    touch()
  }
}
let listScroll = 0
let opener
async function openTask(item, button) {
  opener = button
  listScroll = dialog.value.scrollTop
  selected.value = item
  await nextTick()
  if (!dialog.value) return
  dialog.value.scrollTop = 0
  returnButton.value.focus({ preventScroll: true })
}
function backToTopic() {
  if (!selected.value) return false
  selected.value = null
  nextTick(() => {
    if (!dialog.value) return
    dialog.value.scrollTop = listScroll
    opener.focus({ preventScroll: true })
  })
  return true
}
function back() {
  if (!backToTopic()) emit('close')
}
defineExpose({ backToTopic })
onMounted(() => {
  dialog.value.showModal()
  document.body.classList.add('dialog-open')
})
onBeforeUnmount(() => document.body.classList.remove('dialog-open'))
function reviewTopic() {
  topic.reviews.push(...dueReviews(topic))
  touch()
}
</script>
<template>
  <dialog
    ref="dialog"
    class="detail-dialog"
    @cancel.prevent="back"
    @click="
      (e) => {
        if (
          e.target === dialog &&
          e.clientX < dialog.getBoundingClientRect().left
        )
          back()
      }
    "
  >
    <template v-if="selected">
      <div class="detail-head justify-start gap-3">
        <button
          ref="returnButton"
          class="icon-btn"
          aria-label="Volver al tema"
          @click="back"
        >
          <ArrowLeft :size="20" />
        </button>
        <span class="eyebrow">{{ moduleTitle }} / {{ topic.title }}</span>
      </div>
      <h2>{{ selected.title }}</h2>
      <label class="check-row">
        <input
          type="checkbox"
          v-model="selected.done"
          @change="touch(selected)"
        />
        Completada
      </label>
    </template>
    <div v-show="!selected">
      <div class="detail-head">
        <span class="eyebrow">{{ moduleTitle }}</span><button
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
      <div v-for="item in topic.tasks" :key="item.id" class="check-row">
        <input
          type="checkbox"
          v-model="item.done"
          :aria-label="'Completar ' + item.title"
          @change="touch(item)"
        />
        <button class="task-link" @click="openTask(item, $event.currentTarget)">
          <span :class="{ done: item.done }">{{ item.title }}</span>
          <FileText
            v-if="
              item.explanation.trim() ||
              item.codeNotes.trim() ||
              item.voiceNotes.length
            "
            class="eyebrow"
            :size="15"
            role="img"
            aria-label="Notas guardadas"
          />
          <ChevronRight :size="16" class="muted" />
        </button>
      </div>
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
    </div>
    <NotesEditor
      :key="selected?.id ?? topic.id"
      :topic="topic"
      :task="selected"
    />
  </dialog>
</template>
