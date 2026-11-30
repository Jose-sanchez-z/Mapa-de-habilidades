<script setup>
import { Braces, Network, Layers3 } from 'lucide-vue-next'
defineProps({ color: String, number: Number })
</script>
<template>
  <div class="route-art" :class="color" aria-hidden="true">
    <span class="route-number"
      >RUTA / {{ String(number).padStart(2, '0') }}</span
    >
    <span class="art-icon"
      ><component
        :is="{ purple: Braces, blue: Network, green: Layers3 }[color]"
        :size="25"
        :stroke-width="1.7"
    /></span>
    <svg
      viewBox="0 0 300 110"
      preserveAspectRatio="xMaxYMid slice"
      class="route-illustration"
      fill="none"
      stroke="currentColor"
    >
      <g
        v-if="color === 'purple'"
        transform="translate(195 52) rotate(-10)"
        stroke-linejoin="round"
      >
        <g
          v-for="i in 5"
          :key="i"
          :transform="'translate(' + -i * 3 + ' ' + i * 3 + ')'"
          :opacity="1 - i * 0.14"
        >
          <path
            d="m-25 -26 -34 24 34 25 6 -10 -21 -15 22 -16z M32 -26 65 -2 32 24 25 14 47 -2 25 -17z M9 -39 21 -39 -5 39 -16 39z"
            fill="var(--artbase)"
          />
        </g>
      </g>
      <g
        v-else-if="color === 'blue'"
        transform="translate(12 0)"
        stroke-width="1.25"
      >
        <path
          d="m119 68 41-43 37 38 39-39 36 34-45 35-30-30-37 23-41-18 41-43 76-1-9 69M160 25l0 61m37-23 75-5"
        />
        <g
          v-for="p in [
            [119, 68],
            [160, 25],
            [197, 63],
            [236, 24],
            [272, 58],
            [227, 93],
            [160, 86],
          ]"
          :key="p[0] + '-' + p[1]"
        >
          <circle :cx="p[0]" :cy="p[1]" r="6" fill="var(--artbase)" />
          <circle :cx="p[0]" :cy="p[1]" r="2" fill="currentColor" />
        </g>
      </g>
      <g v-else transform="translate(201 10)" stroke-linejoin="round">
        <g
          v-for="i in [3, 2, 1, 0]"
          :key="i"
          :transform="'translate(0 ' + i * 13 + ')'"
        >
          <path d="m-47 24 47-23 48 23-48 24z" fill="var(--artbase)" />
          <path d="m-47 24 0 5 47 24 48-25v-4M0 48v5" />
        </g>
        <path d="m-20 24 20-10 21 10-21 11z" />
      </g>
    </svg>
  </div>
</template>
