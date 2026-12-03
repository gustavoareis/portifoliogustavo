'use client'

import { useEffect, useRef } from 'react'

// Campo de partículas "água-viva": pontos espalhados por amostragem de Poisson crescem perto de
// um anel que respira e segue o cursor. Cada partícula é uma pílula apontada para o centro do
// anel; ruído simplex desloca posições, ângulos e cores para o movimento parecer orgânico.
//
// Tudo é calculado em "unidades locais": o canvas tem meia altura = VIEW_HALF unidades.

const VIEW_HALF = 0.2257
const ZOOM = 1.25 // as posições finais se expandem a partir do centro (efeito do amortecimento)
const SPACING = 0.0187 // distância mínima entre partículas
const MIN_SPACING_PX = 13

const RING_RADIUS = 0.175
const RING_WIDTH = 0.107 // faixa larga
const RING_WIDTH_THIN = 0.05 // linha forte na borda
const RING_PUSH = 0.15 // empurra para fora as partículas da borda
const RING_FOLLOW_HOVER = 0.02
const RING_FOLLOW_IDLE = 0.01
const CURSOR_REACH = 0.875 // quanto o anel acompanha o cursor (1 = até em cima dele)

const PILL_SIZE = 2.4 // px por unidade de escala, para o anel com raio de referência
const REFERENCE_RING_PX = 352
const MIN_PILL_FACTOR = 0.8
const SIZE_LEVELS = 10
const COLOR_LEVELS = 8
const MAX_DPR = 2

type RGB = readonly [number, number, number]
const THEME: Record<'dark' | 'light', { c1: RGB; c2: RGB; alpha: number }> = {
  // Areia quente, a mesma família do ASCII do hero (COLOR_DARK / COLOR_LIGHT em AsciiBackground)
  dark: { c1: [236, 220, 196], c2: [190, 150, 108], alpha: 0.9 },
  light: { c1: [110, 82, 50], c2: [150, 108, 64], alpha: 0.9 },
}

// ── Ruído simplex 3D (algoritmo de Stefan Gustavson, domínio público) ──────────────────────
const GRAD3 = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1])
const PERM = new Uint8Array(512)
const PERM12 = new Uint8Array(512)
{
  const p = new Uint8Array(256)
  for (let i = 0; i < 256; i++) p[i] = i
  let seed = 1337
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647
    const j = seed % (i + 1)
    const tmp = p[i]
    p[i] = p[j]
    p[j] = tmp
  }
  for (let i = 0; i < 512; i++) {
    PERM[i] = p[i & 255]
    PERM12[i] = PERM[i] % 12
  }
}
const F3 = 1 / 3
const G3 = 1 / 6

function noise3(x: number, y: number, z: number): number {
  const s = (x + y + z) * F3
  const i = Math.floor(x + s)
  const j = Math.floor(y + s)
  const k = Math.floor(z + s)
  const t = (i + j + k) * G3
  const x0 = x - (i - t)
  const y0 = y - (j - t)
  const z0 = z - (k - t)
  let i1, j1, k1, i2, j2, k2
  if (x0 >= y0) {
    if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0 }
    else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1 }
    else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1 }
  } else {
    if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1 }
    else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1 }
    else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0 }
  }
  const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3
  const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3
  const x3 = x0 - 1 + 0.5, y3 = y0 - 1 + 0.5, z3 = z0 - 1 + 0.5
  const ii = i & 255, jj = j & 255, kk = k & 255
  let n = 0
  let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0
  if (t0 > 0) {
    const g = PERM12[ii + PERM[jj + PERM[kk]]] * 3
    t0 *= t0
    n += t0 * t0 * (GRAD3[g] * x0 + GRAD3[g + 1] * y0 + GRAD3[g + 2] * z0)
  }
  let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1
  if (t1 > 0) {
    const g = PERM12[ii + i1 + PERM[jj + j1 + PERM[kk + k1]]] * 3
    t1 *= t1
    n += t1 * t1 * (GRAD3[g] * x1 + GRAD3[g + 1] * y1 + GRAD3[g + 2] * z1)
  }
  let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2
  if (t2 > 0) {
    const g = PERM12[ii + i2 + PERM[jj + j2 + PERM[kk + k2]]] * 3
    t2 *= t2
    n += t2 * t2 * (GRAD3[g] * x2 + GRAD3[g + 1] * y2 + GRAD3[g + 2] * z2)
  }
  let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3
  if (t3 > 0) {
    const g = PERM12[ii + 1 + PERM[jj + 1 + PERM[kk + 1]]] * 3
    t3 *= t3
    n += t3 * t3 * (GRAD3[g] * x3 + GRAD3[g + 1] * y3 + GRAD3[g + 2] * z3)
  }
  return 32 * n
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

/** Amostragem de Poisson (Bridson): pontos bem distribuídos, sem cara de grade. */
function poisson(halfW: number, halfH: number, r: number): Float32Array {
  const cell = r / Math.SQRT2
  const cols = Math.ceil((halfW * 2) / cell)
  const rows = Math.ceil((halfH * 2) / cell)
  const grid = new Int32Array(cols * rows).fill(-1)
  const pts: number[] = []
  const active: number[] = []
  const add = (x: number, y: number) => {
    const idx = pts.length / 2
    pts.push(x, y)
    active.push(idx)
    grid[Math.floor((y + halfH) / cell) * cols + Math.floor((x + halfW) / cell)] = idx
  }
  add((Math.random() - 0.5) * halfW, (Math.random() - 0.5) * halfH)
  while (active.length) {
    const ai = Math.floor(Math.random() * active.length)
    const pi = active[ai]
    const px = pts[pi * 2]
    const py = pts[pi * 2 + 1]
    let found = false
    for (let k = 0; k < 20; k++) {
      const a = Math.random() * Math.PI * 2
      const d = r * (1 + Math.random() * 0.2)
      const x = px + Math.cos(a) * d
      const y = py + Math.sin(a) * d
      if (x < -halfW || x >= halfW || y < -halfH || y >= halfH) continue
      const gx = Math.floor((x + halfW) / cell)
      const gy = Math.floor((y + halfH) / cell)
      let ok = true
      for (let yy = Math.max(0, gy - 2); ok && yy <= Math.min(rows - 1, gy + 2); yy++) {
        for (let xx = Math.max(0, gx - 2); xx <= Math.min(cols - 1, gx + 2); xx++) {
          const o = grid[yy * cols + xx]
          if (o < 0) continue
          const dx = pts[o * 2] - x
          const dy = pts[o * 2 + 1] - y
          if (dx * dx + dy * dy < r * r) {
            ok = false
            break
          }
        }
      }
      if (ok) {
        add(x, y)
        found = true
        break
      }
    }
    if (!found) active.splice(ai, 1)
  }
  return Float32Array.from(pts)
}

const isDarkTheme = () => document.documentElement.classList.contains('dark')

export default function ParticleField({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let pxPerUnit = 1
    let pill = PILL_SIZE

    let count = 0
    let ref: Float32Array = new Float32Array(0) // posição de origem
    let pos: Float32Array = new Float32Array(0) // posição final do quadro anterior
    let scale: Float32Array = new Float32Array(0)

    let ringX = 0
    let ringY = 0
    let cursorX = 0
    let cursorY = 0
    let hovering = false
    let visible = false
    let rafId = 0
    let time = 0
    let last = 0
    let theme = THEME[isDarkTheme() ? 'dark' : 'light']

    // Lotes de desenho: um path por (tamanho, cor)
    const buckets: number[][] = Array.from({ length: SIZE_LEVELS * COLOR_LEVELS }, () => [])

    const setup = () => {
      width = canvas.offsetWidth
      height = canvas.offsetHeight
      if (!width || !height) return
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      pxPerUnit = height / 2 / VIEW_HALF
      pill = PILL_SIZE * Math.max(MIN_PILL_FACTOR, (RING_RADIUS * pxPerUnit) / REFERENCE_RING_PX)
      const spacing = Math.max(SPACING, MIN_SPACING_PX / pxPerUnit)

      // Pontos de origem cobrindo o canvas (com folga), já descontando a expansão final
      const halfW = (width / 2 / pxPerUnit / ZOOM) * 1.15
      const halfH = (height / 2 / pxPerUnit / ZOOM) * 1.15
      ref = poisson(halfW, halfH, spacing)
      count = ref.length / 2
      pos = Float32Array.from(ref)
      scale = new Float32Array(count)
    }

    const step = (dt: number) => {
      time += dt

      // Anel: segue o cursor devagar; sem cursor, passeia guiado por ruído
      const wx = noise3(time * 0.66 + 94.234, 0, 0)
      const wy = noise3(0, time * 0.75 + 21.028, 0)
      const follow = hovering ? RING_FOLLOW_HOVER : RING_FOLLOW_IDLE
      const tx = hovering ? cursorX * CURSOR_REACH + wx * 0.1 : wx * 0.2
      const ty = hovering ? cursorY * CURSOR_REACH + wy * 0.1 : wy * 0.1
      ringX += (tx - ringX) * follow
      ringY += (ty - ringY) * follow

      // Raio respira de forma irregular, como uma água-viva
      const R = RING_RADIUS + Math.sin(time) * 0.03 + Math.cos(time * 3) * 0.02
      const T = time * 0.5

      for (let i = 0; i < count; i++) {
        const cx = ref[i * 2]
        const cy = ref[i * 2 + 1]
        const dx = cx - ringX
        const dy = cy - ringY
        const dist = Math.sqrt(dx * dx + dy * dy)

        // Escala: faixa larga + linha forte na borda + interior + manchas de ruído
        let band = smoothstep(R - RING_WIDTH * 2, R, dist) - smoothstep(R, R + RING_WIDTH, dist)
        let thin = smoothstep(R - RING_WIDTH_THIN * 2, R, dist) - smoothstep(R, R + RING_WIDTH_THIN, dist)
        const inner = smoothstep(R + RING_WIDTH_THIN, R, dist)
        band *= band
        thin = thin * thin * thin
        let t = band + thin * 3 + inner * 0.4
        if (inner > 0) t += noise3(cx * 30 + 11.49, cy * 30 + 12.97, T) * inner * 0.5
        const nS = (noise3(cx * 2 + 18.49, cy * 2 + 72.97, T) + 1.5) * 0.5
        t += nS * nS * 0.6

        // Deslocamento orgânico
        const span = Math.min(dist, 1)
        const ddx = noise3(cx * 4 + 88.49, cy * 4 + 32.44, time * 0.175) * 0.03 + Math.sin(cx * 20 + T * 4) * 0.02 * span
        const ddy = noise3(cx * 4 + 50.9, cy * 4 + 120.95, time * 0.175) * 0.03 + Math.cos(cy * 20 + T * 3) * 0.02 * span

        // Borda empurrada para fora; o quadro anterior entra amortecido (rastro suave)
        const push = thin > 0 ? Math.pow(thin, 0.75) * RING_PUSH : 0
        const ox = (cx + ddx - ringX) * push
        const oy = (cy + ddy - ringY) * push
        pos[i * 2] = cx + ddx + (pos[i * 2] * 0.8 + ox) * 0.25
        pos[i * 2 + 1] = cy + ddy + (pos[i * 2 + 1] * 0.8 + oy) * 0.25

        scale[i] += (t - scale[i]) * 0.2
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (const b of buckets) b.length = 0

      const T = time * 0.5
      const halfW = width / 2
      const halfH = height / 2
      const maxScale = 4.5

      for (let i = 0; i < count; i++) {
        const s = scale[i]
        if (s < 0.1) continue
        const fx = pos[i * 2]
        const fy = pos[i * 2 + 1]
        const x = halfW + fx * pxPerUnit
        const y = halfH + fy * pxPerUnit
        const size = s * pill
        if (x < -size || x > width + size || y < -size || y > height + size) continue

        // Cor: ruído escolhe entre azul claro, azul forte e transparente
        const cn = (noise3(fx * 2 + 74.66, fy * 2 + 91.56, T) + 1) * 0.5
        const progress = smoothstep(0, 0.75, cn * cn)
        const colorLevel = Math.min(COLOR_LEVELS - 1, Math.floor(progress * COLOR_LEVELS))
        const sizeLevel = Math.min(SIZE_LEVELS - 1, Math.floor((Math.min(s, maxScale) / maxScale) * SIZE_LEVELS))

        // Pílula apontada para o centro do anel, com um desvio de ruído
        const angle =
          Math.atan2(fy - ringY, fx - ringX) + noise3(fx * 10 + 18.49, fy * 10 + 72.97, time * 0.85) * 0.5
        const half = size * 0.3
        const ux = Math.cos(angle) * half
        const uy = Math.sin(angle) * half
        buckets[sizeLevel * COLOR_LEVELS + colorLevel].push(x - ux, y - uy, x + ux, y + uy)
      }

      const { c1, c2, alpha } = theme
      ctx.lineCap = 'round'
      for (let sl = 0; sl < SIZE_LEVELS; sl++) {
        const s = ((sl + 0.5) / SIZE_LEVELS) * maxScale
        const lineWidth = Math.max(0.6, s * pill * 0.4)
        const sizeAlpha = smoothstep(0.1, 0.2, s)
        for (let cl = 0; cl < COLOR_LEVELS; cl++) {
          const seg = buckets[sl * COLOR_LEVELS + cl]
          if (!seg.length) continue
          const p = (cl + 0.5) / COLOR_LEVELS
          // 0 → 0.8: c1 → c2; 0.8 → 1: c2 some
          const m = Math.min(1, p / 0.8)
          const r = c1[0] + (c2[0] - c1[0]) * m
          const g = c1[1] + (c2[1] - c1[1]) * m
          const b = c1[2] + (c2[2] - c1[2]) * m
          const fade = p > 0.8 ? 1 - (p - 0.8) / 0.2 : 1
          const a = alpha * sizeAlpha * fade
          if (a < 0.02) continue
          ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`
          ctx.lineWidth = lineWidth
          ctx.beginPath()
          for (let k = 0; k < seg.length; k += 4) {
            ctx.moveTo(seg[k], seg[k + 1])
            ctx.lineTo(seg[k + 2], seg[k + 3])
          }
          ctx.stroke()
        }
      }
    }

    const loop = (now: number) => {
      rafId = 0
      if (!visible) return
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now
      step(dt)
      draw()
      rafId = requestAnimationFrame(loop)
    }

    const renderStill = () => {
      for (let k = 0; k < 40; k++) step(1 / 60)
      draw()
    }

    const startLoop = () => {
      if (reducedMotion) {
        renderStill()
        return
      }
      if (!rafId && visible) {
        last = 0
        rafId = requestAnimationFrame(loop)
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      hovering = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
      if (hovering) {
        // Converte para unidades locais, compensando a expansão final
        cursorX = (x - rect.width / 2) / pxPerUnit / ZOOM
        cursorY = (y - rect.height / 2) / pxPerUnit / ZOOM
      }
    }
    const onPointerLeave = () => {
      hovering = false
    }

    let resizeTimer: ReturnType<typeof setTimeout> | undefined
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        setup()
        if (reducedMotion) renderStill()
      }, 150)
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) startLoop()
    })
    intersection.observe(canvas)

    const themeObserver = new MutationObserver(() => {
      theme = THEME[isDarkTheme() ? 'dark' : 'light']
      if (reducedMotion) draw()
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    setup()

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(resizeTimer)
      intersection.disconnect()
      themeObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />
}
