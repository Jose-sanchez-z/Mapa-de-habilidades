<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
const canvas = ref(null)
let observer
function draw() {
  const el = canvas.value,
    rect = el.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const dpr = Math.min(devicePixelRatio, 2)
  el.width = rect.width * dpr
  el.height = rect.height * dpr
  const c = el.getContext('2d'),
    w = 660,
    h = 238
  c.scale(el.width / w, el.height / h)
  let seed = 483
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 70; i++) {
    c.fillStyle = 'rgba(255,217,161,' + (random() * 0.4 + 0.1) + ')'
    c.fillRect(random() * w, random() * h, 1.5, 1.5)
  }
  const peaks = [
    [0.48, 0.51, 132, 0.22, 0.44],
    [0.72, 0.62, 102, 0.2, 0.43],
    [0.28, 0.6, 76, 0.16, 0.34],
    [0.93, 0.66, 62, 0.22, 0.36],
    [0.6, 0.24, 55, 0.21, 0.29],
  ]
  function point(x, z) {
    const u = x / 48,
      v = z / 26
    let height = 0
    for (const [cx, cz, a, s, t] of peaks)
      height = Math.max(
        height,
        a * Math.max(0, 1 - Math.hypot((u - cx) / s, (v - cz) / t)),
      )
    height +=
      (Math.sin(u * 33 + v * 14) * 5 +
        Math.sin(u * 68 - v * 19) * 2.5 +
        Math.sin(u * 15 - v * 31) * 3) *
      Math.min(1, height / 20)
    return [u * 705 - 55 + (v - 0.5) * 65, 155 + v * 120 - height]
  }
  function tri(a, b, d) {
    const slope = (b[1] - a[1]) / (b[0] - a[0] || 1)
    const light = Math.min(
      1,
      Math.max(0.02, 0.28 - slope * 0.36 + random() * 0.16),
    )
    c.beginPath()
    c.moveTo(...a)
    c.lineTo(...b)
    c.lineTo(...d)
    c.closePath()
    c.fillStyle =
      'rgb(' +
      [22 + light * 106, 25 + light * 65, 25 + light * 19].map(Math.round) +
      ')'
    c.fill()
    c.lineWidth = 0.58
    c.strokeStyle = 'rgba(231,175,84,' + (0.14 + light * 0.42) + ')'
    c.stroke()
  }
  for (let z = 0; z < 26; z++)
    for (let x = 0; x < 48; x++) {
      const a = point(x, z),
        b = point(x + 1, z),
        d = point(x, z + 1),
        e = point(x + 1, z + 1)
      tri(a, b, d)
      tri(d, e, b)
    }
  const route = [
    [11, 21],
    [15, 18],
    [19, 18],
    [18, 16],
    [21, 15],
    [22, 14],
    [23, 13],
  ]
  c.beginPath()
  route.forEach(([x, z], i) => {
    const p = point(x, z)
    i ? c.lineTo(...p) : c.moveTo(...p)
  })
  c.strokeStyle = '#ffc15b'
  c.lineWidth = 2.2
  c.setLineDash([4, 3])
  c.stroke()
  c.setLineDash([])
  for (const i of [0, 2, 4, 6]) {
    const p = point(...route[i])
    c.beginPath()
    c.arc(...p, 3.4, 0, Math.PI * 2)
    c.fillStyle = '#ffcb74'
    c.fill()
  }
  const [px, py] = point(23, 13)
  c.strokeStyle = '#ffd184'
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(px, py)
  c.lineTo(px, py - 22)
  c.stroke()
  c.fillStyle = '#ffba50'
  c.beginPath()
  c.moveTo(px + 1, py - 22)
  c.lineTo(px + 14, py - 18)
  c.lineTo(px + 1, py - 13)
  c.fill()
}
onMounted(() => {
  observer = new ResizeObserver(draw)
  observer.observe(canvas.value)
  draw()
})
onBeforeUnmount(() => observer?.disconnect())
</script>
<template><canvas ref="canvas" class="terrain" aria-hidden="true" /></template>
