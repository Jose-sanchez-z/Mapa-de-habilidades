<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  ArrowUpRight,
  ListOrdered,
  History,
} from 'lucide-vue-next'
import { dueReviews } from '../utils/markdownParser'
const props = defineProps({ maps: Array })
defineEmits(['open'])
const now = ref(Date.now())
const all = computed(() =>
  props.maps.flatMap((map) =>
    map.modules.flatMap((module) =>
      module.topics.map((topic) => ({ topic, module, map })),
    ),
  ),
)
const pending = computed(() =>
  all.value.filter((x) => x.topic.level === 0).slice(0, 3),
)
const review = computed(() =>
  all.value.filter((x) => dueReviews(x.topic, now.value).length),
)
const phase = ref('Estudio'),
  remaining = ref(25 * 60),
  end = ref(0)
function tick() {
  now.value = Date.now()
  if (!end.value) return
  remaining.value = Math.max(0, Math.ceil((end.value - now.value) / 1000))
  if (!remaining.value)
    reset(phase.value === 'Estudio' ? 'Descanso' : 'Estudio')
}
function reset(value = phase.value) {
  end.value = 0
  phase.value = value
  remaining.value = (value === 'Estudio' ? 25 : 5) * 60
}
function toggle() {
  if (end.value) {
    tick()
    end.value = 0
  } else end.value = Date.now() + remaining.value * 1000
}
const interval = setInterval(tick, 500)
onBeforeUnmount(() => clearInterval(interval))
</script>
<template>
  <div>
    <div class="page-head">
      <div>
        <h1>Modo enfoque<span class="title-dot">.</span></h1>
        <p>Una selección de temas para tu próxima sesión de estudio.</p>
      </div>
    </div>
    <div class="focus-layout">
      <div>
        <section
          v-for="[title, items, icon] in [
            ['Próximos temas', pending, ListOrdered],
            ['Repaso sugerido', review, History],
          ]"
          class="surface pad mb-4"
        >
          <h2 class="flex items-center gap-3">
            <component :is="icon" :size="20" />{{ title }}
          </h2>
          <button
            class="focus-row"
            v-for="(item, i) in items"
            :key="item.topic.id"
            @click="$emit('open', item.topic, item.module.title, item.map.id)"
          >
            <b>{{ String(i + 1).padStart(2, '0') }}</b>
            <div>
              <small>{{ item.map.title }} · {{ item.module.title }}</small
              ><strong>{{ item.topic.title }}</strong>
            </div>
            <ArrowUpRight :size="16" />
          </button>
          <p v-if="!items.length" class="muted mt-4">
            {{
              title === 'Repaso sugerido'
                ? 'Tus repasos aparecerán a los 7 y 30 días de dominar un tema.'
                : 'Has completado todos los temas pendientes.'
            }}
          </p>
        </section>
      </div>
      <div class="surface pad timer">
        <Timer />
        <h2>Pomodoro</h2>
        <div class="filters">
          <button
            v-for="p in ['Estudio', 'Descanso']"
            :class="{ active: p === phase }"
            @click="reset(p)"
          >
            {{ p }}
          </button>
        </div>
        <output
          >{{ String(Math.floor(remaining / 60)).padStart(2, '0') }}:{{
            String(remaining % 60).padStart(2, '0')
          }}</output
        >
        <div class="flex gap-2 justify-center">
          <button class="primary" @click="toggle">
            <component :is="end ? Pause : Play" :size="15" />{{
              end ? 'Pausar' : 'Iniciar'
            }}</button
          ><button
            class="secondary"
            title="Reiniciar temporizador"
            @click="reset()"
          >
            <RotateCcw :size="16" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
