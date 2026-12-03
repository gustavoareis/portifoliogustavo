'use client'

import { useEffect, useRef } from 'react'

const IMAGE_SRC = '/images/background.svg'

// Tamanho do caractere em relação ao desenho original (5×8 px, fonte 7px).
// 0.25 reproduz o visual do zoom de 25%: os caracteres viram uma trama fina e a figura fica nítida.
// Tudo é escrito direto num buffer de pixels (sem uma chamada de desenho por caractere);
// é isso que permite animar dezenas de milhares de caracteres por quadro.
const SCALE = 1

// Grade de caracteres
const CHARS = ' .:;+=*#%@'
const GLITCH_CHARS = '!$^&~|/\\<>?{}[]±≠∞█▓▒░'
const CHAR_W = 5 * SCALE
const CHAR_H = 8 * SCALE
const FONT = `${7 * SCALE}px "Courier New", monospace`
const MIN_ALPHA = 8

// Cores por tema (RGB)
type RGB = readonly [number, number, number]
const COLOR_DARK: RGB = [225, 210, 190]
const COLOR_LIGHT: RGB = [65, 48, 28]
const GLITCH_CYAN: RGB = [0, 220, 255]
const GLITCH_RED: RGB = [255, 30, 80]
const GLITCH_ALPHA = 0.32
// Opacidade máxima em repouso (caracteres mais densos); os mais leves ficam proporcionalmente mais fracos.
// Calibradas para reproduzir o brilho da versão original (0.38 / 0.85 com drawImage), já que a renderização
// por pixels deixa a tinta ~25% mais fraca. Podem passar de 1: a cobertura de cada pixel é limitada em 1.
const OPACITY_DARK = 0.26
const OPACITY_LIGHT = 0.7

// Física (em px CSS: o raio do efeito não depende do tamanho do caractere)
const REPULSE_RADIUS = 80
const REPULSE_STRENGTH = 10
const SPRING = 0.1
const DAMPING = 0.68
const GLITCH_RADIUS = 145
const ACTIVE_RADIUS = Math.max(REPULSE_RADIUS, GLITCH_RADIUS) + 20
const DISP_MAX = 35
const VELOCITY_EPSILON = 0.06
const OFFSET_EPSILON = 0.5 * SCALE

const ACTIVE_RADIUS_SQ = ACTIVE_RADIUS ** 2
const REPULSE_RADIUS_SQ = REPULSE_RADIUS ** 2
const GLITCH_RADIUS_SQ = GLITCH_RADIUS ** 2
const DISP_MAX_SQ = DISP_MAX ** 2

// Buckets pequenos: a busca cobre só o quadrado em volta do raio ativo
const GRID_CELL = 40
const RESIZE_DEBOUNCE_MS = 150
const MAX_DPR = 2

// Glifos rasterizados uma vez como máscara: os da imagem (sem o espaço) e, em seguida, os do glitch
const GLYPHS = [...Array.from(CHARS.slice(1)), ...Array.from(GLITCH_CHARS)]
const GLITCH_FIRST = CHARS.length - 1
const GLITCH_COUNT = GLYPHS.length - GLITCH_FIRST
const SLOT = 12 * SCALE
const PAD = 2 * SCALE

/** Estado das células em arrays tipados: centenas de milhares de células sem um objeto por célula. */
interface Cells {
  count: number
  homeX: Float32Array
  homeY: Float32Array
  x: Float32Array
  y: Float32Array
  vx: Float32Array
  vy: Float32Array
  density: Float32Array
  glyph: Int8Array // -1 = espaço (só aparece quando glitcha)
  glitch: Uint8Array
  glitchGlyph: Int8Array
  glitchOffsetX: Float32Array
  glitchTimer: Int16Array
  seenFrame: Int32Array
  listedFrame: Int32Array
  drawX: Float32Array
  drawAlpha: Float32Array
}

interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

const isDarkTheme = () => document.documentElement.classList.contains('dark')

/** Converte o canal alfa da imagem em uma grade de caracteres ASCII. */
function sampleCells(img: HTMLImageElement, width: number, height: number): Cells {
  const cols = Math.floor(width / CHAR_W)
  const rows = Math.floor(height / CHAR_H)
  const offscreen = document.createElement('canvas')
  offscreen.width = cols
  offscreen.height = rows
  const offCtx = offscreen.getContext('2d', { willReadFrequently: true })!

  // Equivalente a object-fit: cover, considerando que cada célula não é quadrada
  const imgAspect = (img.naturalWidth || img.width) / (img.naturalHeight || img.height)
  const canvasAspect = (cols * CHAR_W) / (rows * CHAR_H)
  let drawW: number, drawH: number, drawX: number, drawY: number
  if (imgAspect > canvasAspect) {
    drawH = rows
    drawW = rows * (CHAR_H / CHAR_W) * imgAspect
    drawX = (cols - drawW) / 2
    drawY = 0
  } else {
    drawW = cols
    drawH = (cols * (CHAR_W / CHAR_H)) / imgAspect
    drawX = 0
    drawY = (rows - drawH) / 2
  }
  offCtx.drawImage(img, drawX, drawY, drawW, drawH)
  const { data } = offCtx.getImageData(0, 0, cols, rows)

  let count = 0
  for (let p = 0; p < cols * rows; p++) if (data[p * 4 + 3] >= MIN_ALPHA) count++

  const cells: Cells = {
    count,
    homeX: new Float32Array(count),
    homeY: new Float32Array(count),
    x: new Float32Array(count),
    y: new Float32Array(count),
    vx: new Float32Array(count),
    vy: new Float32Array(count),
    density: new Float32Array(count),
    glyph: new Int8Array(count),
    glitch: new Uint8Array(count),
    glitchGlyph: new Int8Array(count),
    glitchOffsetX: new Float32Array(count),
    glitchTimer: new Int16Array(count),
    seenFrame: new Int32Array(count).fill(-1),
    listedFrame: new Int32Array(count).fill(-1),
    drawX: new Float32Array(count),
    drawAlpha: new Float32Array(count),
  }

  let i = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const alpha = data[(r * cols + c) * 4 + 3]
      if (alpha < MIN_ALPHA) continue
      const norm = alpha / 255
      cells.homeX[i] = cells.x[i] = c * CHAR_W
      cells.homeY[i] = cells.y[i] = r * CHAR_H
      cells.density[i] = norm
      cells.glyph[i] = Math.round(norm * (CHARS.length - 1)) - 1
      i++
    }
  }
  return cells
}

interface GlyphMasks {
  size: number // lado da máscara em px do dispositivo
  coverage: Float32Array // GLYPHS.length máscaras de size×size, cobertura 0..1
  // Versão esparsa e normalizada (pico = 1) para carimbar caracteres em movimento:
  // só os pixels com tinta do glifo g ficam em [start[g], start[g + 1])
  start: Int32Array
  dx: Int16Array
  dy: Int16Array
  ink: Float32Array
}

/** Rasteriza cada glifo uma vez e guarda só a cobertura (alfa), que independe da cor do tema. */
function buildGlyphMasks(dpr: number): GlyphMasks {
  const size = Math.ceil(SLOT * dpr)
  const atlas = document.createElement('canvas')
  atlas.width = size * GLYPHS.length
  atlas.height = size
  const actx = atlas.getContext('2d', { willReadFrequently: true })!
  actx.scale(dpr, dpr)
  actx.font = FONT
  actx.textBaseline = 'top'
  actx.fillStyle = '#000'
  for (let g = 0; g < GLYPHS.length; g++) actx.fillText(GLYPHS[g], (g * size) / dpr + PAD, PAD)

  const { data } = actx.getImageData(0, 0, atlas.width, atlas.height)
  const coverage = new Float32Array(GLYPHS.length * size * size)
  for (let g = 0; g < GLYPHS.length; g++) {
    for (let my = 0; my < size; my++) {
      for (let mx = 0; mx < size; mx++) {
        coverage[(g * size + my) * size + mx] = data[(my * atlas.width + g * size + mx) * 4 + 3] / 255
      }
    }
  }

  const start = new Int32Array(GLYPHS.length + 1)
  const dx: number[] = []
  const dy: number[] = []
  const ink: number[] = []
  for (let g = 0; g < GLYPHS.length; g++) {
    const base = g * size * size
    let peak = 0
    for (let k = 0; k < size * size; k++) peak = Math.max(peak, coverage[base + k])
    for (let k = 0; k < size * size; k++) {
      const v = coverage[base + k]
      if (peak === 0 || v < 0.02) continue
      dx.push(k % size)
      dy.push(Math.floor(k / size))
      ink.push(v / peak)
    }
    start[g + 1] = dx.length
  }
  return { size, coverage, start, dx: Int16Array.from(dx), dy: Int16Array.from(dy), ink: Float32Array.from(ink) }
}

/**
 * Monta os pixels da imagem em repouso sem uma chamada de desenho por célula: cada glifo é
 * espalhado no buffer com interpolação bilinear, preservando as posições fracionárias da grade.
 */
function renderStaticPixels(cells: Cells, masks: GlyphMasks, cw: number, ch: number, dpr: number, color: RGB, opacity: number) {
  const alpha = new Float32Array(cw * ch)
  const { size, coverage } = masks
  for (let i = 0; i < cells.count; i++) {
    const g = cells.glyph[i]
    if (g < 0) continue
    const strength = cells.density[i] * opacity
    const fx = (cells.homeX[i] - PAD) * dpr
    const fy = (cells.homeY[i] - PAD) * dpr
    const ix = Math.floor(fx)
    const iy = Math.floor(fy)
    const tx = fx - ix
    const ty = fy - iy
    const w00 = (1 - tx) * (1 - ty)
    const w10 = tx * (1 - ty)
    const w01 = (1 - tx) * ty
    const w11 = tx * ty
    const base = g * size * size
    for (let my = 0; my < size; my++) {
      const y = iy + my
      if (y < 0 || y + 1 >= ch) continue
      for (let mx = 0; mx < size; mx++) {
        const v = Math.min(1, coverage[base + my * size + mx] * strength)
        if (v === 0) continue
        const x = ix + mx
        if (x < 0 || x + 1 >= cw) continue
        // Composição "over", como o drawImage faria
        let o = y * cw + x
        alpha[o] += v * w00 * (1 - alpha[o])
        o += 1
        alpha[o] += v * w10 * (1 - alpha[o])
        o += cw
        alpha[o] += v * w11 * (1 - alpha[o])
        o -= 1
        alpha[o] += v * w01 * (1 - alpha[o])
      }
    }
  }

  const pixels = new Uint8ClampedArray(cw * ch * 4)
  const [r, gr, b] = color
  for (let p = 0; p < alpha.length; p++) {
    const a = alpha[p]
    if (a === 0) continue
    const o = p * 4
    pixels[o] = r
    pixels[o + 1] = gr
    pixels[o + 2] = b
    pixels[o + 3] = a * 255
  }
  return pixels
}

/** Fundo ASCII interativo: os caracteres fogem do cursor e "glitcham" perto dele. */
export default function AsciiBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    let image: HTMLImageElement | null = null
    let cells: Cells | null = null
    // Grade espacial em formato compacto: os índices das células do bucket b ficam em bucketItems[bucketStart[b]..bucketStart[b+1]]
    let bucketStart = new Int32Array(0)
    let bucketItems = new Int32Array(0)
    let gridCols = 0
    let gridRows = 0
    // Células fora de casa ou em glitch (lista do quadro atual e do próximo)
    let displaced = new Int32Array(0)
    let nextDisplaced = new Int32Array(0)
    let displacedCount = 0
    let nextCount = 0
    let toDraw = new Int32Array(0)
    let toDrawCount = 0
    // Pixels da imagem em repouso e do quadro na tela
    let cachePixels: Uint8ClampedArray | null = null
    let masks: GlyphMasks | null = null
    let masksDpr = 0
    let frame: ImageData | null = null
    let isDark = isDarkTheme()
    let dpr = 1
    let width = 0
    let height = 0
    let glitchShift = 1
    let rect = canvas.getBoundingClientRect()
    let rectStale = false
    let pointerActive = false
    let px = 0
    let py = 0
    let visible = true
    let frameId = 0
    let rafId = 0
    let resizeTimer: ReturnType<typeof setTimeout> | undefined
    // Área pintada no quadro anterior: precisa ser restaurada no próximo
    let prevBox: Box | null = null
    const box: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }

    const buildStaticImage = () => {
      if (!cells) return
      if (!masks || masksDpr !== dpr) {
        masks = buildGlyphMasks(dpr)
        masksDpr = dpr
      }
      const color = isDark ? COLOR_DARK : COLOR_LIGHT
      const opacity = isDark ? OPACITY_DARK : OPACITY_LIGHT
      cachePixels = renderStaticPixels(cells, masks, canvas.width, canvas.height, dpr, color, opacity)
      frame = new ImageData(new Uint8ClampedArray(cachePixels), canvas.width, canvas.height)
      ctx.putImageData(frame, 0, 0)
      prevBox = null
    }

    const buildCells = () => {
      if (!image) return
      const c = sampleCells(image, width, height)
      cells = c

      gridCols = Math.ceil(width / GRID_CELL) + 1
      gridRows = Math.ceil(height / GRID_CELL) + 1
      const buckets = gridCols * gridRows
      bucketStart = new Int32Array(buckets + 1)
      const bucketOf = new Int32Array(c.count)
      for (let i = 0; i < c.count; i++) {
        const b = Math.floor(c.homeY[i] / GRID_CELL) * gridCols + Math.floor(c.homeX[i] / GRID_CELL)
        bucketOf[i] = b
        bucketStart[b + 1]++
      }
      for (let b = 0; b < buckets; b++) bucketStart[b + 1] += bucketStart[b]
      bucketItems = new Int32Array(c.count)
      const cursor = bucketStart.slice(0, buckets)
      for (let i = 0; i < c.count; i++) bucketItems[cursor[bucketOf[i]]++] = i

      displaced = new Int32Array(c.count)
      nextDisplaced = new Int32Array(c.count)
      toDraw = new Int32Array(c.count)
      displacedCount = 0
      rectStale = true
      buildStaticImage()
    }

    const setup = () => {
      if (canvas.offsetWidth === 0 || canvas.offsetHeight === 0) return
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      width = canvas.offsetWidth
      height = canvas.offsetHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      glitchShift = Math.max(1, Math.round(2.5 * SCALE * dpr))

      if (image) {
        buildCells()
        return
      }
      const img = new Image()
      img.onload = () => {
        image = img
        buildCells()
      }
      img.src = IMAGE_SRC
    }

    const extendBox = (x0: number, y0: number, x1: number, y1: number) => {
      if (x0 < box.x0) box.x0 = x0
      if (y0 < box.y0) box.y0 = y0
      if (x1 > box.x1) box.x1 = x1
      if (y1 > box.y1) box.y1 = y1
    }

    const updateCell = (c: Cells, i: number) => {
      if (c.seenFrame[i] === frameId) return
      c.seenFrame[i] = frameId

      const homeX = c.homeX[i]
      const homeY = c.homeY[i]
      let x = c.x[i]
      let y = c.y[i]
      let vx = c.vx[i]
      let vy = c.vy[i]
      let glitch = c.glitch[i]

      const cdx = x - px
      const cdy = y - py
      const dist2 = pointerActive ? cdx * cdx + cdy * cdy : Infinity
      const active = dist2 < ACTIVE_RADIUS_SQ
      const moving =
        Math.abs(vx) > VELOCITY_EPSILON ||
        Math.abs(vy) > VELOCITY_EPSILON ||
        Math.abs(x - homeX) > OFFSET_EPSILON ||
        Math.abs(y - homeY) > OFFSET_EPSILON

      // Em repouso e longe do cursor: sai da lista de deslocadas
      if (!active && !moving && !glitch) return

      // Mola de volta para casa
      vx += (homeX - x) * SPRING
      vy += (homeY - y) * SPRING

      // Repulsão do cursor (sqrt só dentro do raio)
      if (dist2 < REPULSE_RADIUS_SQ && dist2 > 0) {
        const dist = Math.sqrt(dist2)
        const force = (1 - dist / REPULSE_RADIUS) ** 2 * REPULSE_STRENGTH
        vx += (cdx / dist) * force
        vy += (cdy / dist) * force
      }

      vx *= DAMPING
      vy *= DAMPING
      x += vx
      y += vy

      // Glitch: mais provável quanto mais perto do cursor
      if (dist2 < GLITCH_RADIUS_SQ) {
        const proximity = 1 - Math.sqrt(dist2) / GLITCH_RADIUS
        let timer = c.glitchTimer[i] - 1
        if (timer <= 0) {
          if (!glitch && Math.random() < 0.01 + proximity * 0.1) {
            glitch = 1
            c.glitchOffsetX[i] = (Math.random() - 0.5) * 9 * SCALE
            c.glitchGlyph[i] = GLITCH_FIRST + Math.floor(Math.random() * GLITCH_COUNT)
            timer = Math.floor(4 + Math.random() * 8)
          } else if (glitch && Math.random() < 0.18 + proximity * 0.12) {
            glitch = 0
            c.glitchOffsetX[i] = 0
            timer = Math.floor(6 + Math.random() * 14)
          }
        }
        c.glitchTimer[i] = timer
      } else {
        glitch = 0
        c.glitchOffsetX[i] = 0
        c.glitchTimer[i] = 0
      }

      const stillMoving =
        Math.abs(vx) > VELOCITY_EPSILON ||
        Math.abs(vy) > VELOCITY_EPSILON ||
        Math.abs(x - homeX) > OFFSET_EPSILON ||
        Math.abs(y - homeY) > OFFSET_EPSILON

      if (stillMoving || glitch) {
        if (c.listedFrame[i] !== frameId) {
          c.listedFrame[i] = frameId
          nextDisplaced[nextCount++] = i
        }
      } else if (!active) {
        // Só encaixa em casa fora do raio ativo, para preservar o equilíbrio da repulsão
        x = homeX
        y = homeY
        vx = 0
        vy = 0
      }

      c.x[i] = x
      c.y[i] = y
      c.vx[i] = vx
      c.vy[i] = vy
      c.glitch[i] = glitch

      // Em casa e sem glitch: a imagem em repouso já mostra esta célula
      const offsetX = x - homeX
      const offsetY = y - homeY
      if (Math.abs(offsetX) < OFFSET_EPSILON && Math.abs(offsetY) < OFFSET_EPSILON && !glitch) return
      if (c.glyph[i] < 0 && !glitch) return

      const dispDist2 = offsetX * offsetX + offsetY * offsetY
      const dispT = dispDist2 >= DISP_MAX_SQ ? 1 : Math.sqrt(dispDist2) / DISP_MAX
      const opacity = c.density[i] * (isDark ? OPACITY_DARK : OPACITY_LIGHT) + dispT * 0.6
      const drawX = x + (glitch ? c.glitchOffsetX[i] : 0)
      c.drawAlpha[i] = Math.min(1, glitch ? opacity + 0.5 : opacity)
      c.drawX[i] = drawX
      toDraw[toDrawCount++] = i

      const spread = glitch ? glitchShift / dpr : 0
      extendBox(
        Math.min(drawX - spread, homeX) - PAD - 1,
        Math.min(y, homeY) - PAD - 1,
        Math.max(drawX + spread, homeX) + SLOT + 1,
        Math.max(y, homeY) + SLOT + 1
      )
    }

    // Carimba o glifo g (em px do dispositivo) por cima do que já está no buffer
    const stamp = (data: Uint8ClampedArray, cw: number, ch: number, g: number, left: number, top: number, color: RGB, alpha: number) => {
      const m = masks!
      const ix = Math.round(left)
      const iy = Math.round(top)
      const [r, gr, b] = color
      for (let k = m.start[g]; k < m.start[g + 1]; k++) {
        const x = ix + m.dx[k]
        const y = iy + m.dy[k]
        if (x < 0 || y < 0 || x >= cw || y >= ch) continue
        const a = alpha * m.ink[k]
        const o = (y * cw + x) * 4
        const keep = (data[o + 3] / 255) * (1 - a)
        const oa = a + keep
        data[o] = (r * a + data[o] * keep) / oa
        data[o + 1] = (gr * a + data[o + 1] * keep) / oa
        data[o + 2] = (b * a + data[o + 2] * keep) / oa
        data[o + 3] = oa * 255
      }
    }

    const render = () => {
      rafId = 0
      const c = cells
      if (!visible || !c || !frame || !cachePixels) return

      frameId++
      toDrawCount = 0
      nextCount = 0
      box.x0 = box.y0 = Infinity
      box.x1 = box.y1 = -Infinity

      // Só as células cuja casa está perto do cursor
      if (pointerActive) {
        const gxMin = Math.max(0, Math.floor((px - ACTIVE_RADIUS) / GRID_CELL))
        const gxMax = Math.min(gridCols - 1, Math.floor((px + ACTIVE_RADIUS) / GRID_CELL))
        const gyMin = Math.max(0, Math.floor((py - ACTIVE_RADIUS) / GRID_CELL))
        const gyMax = Math.min(gridRows - 1, Math.floor((py + ACTIVE_RADIUS) / GRID_CELL))
        for (let gy = gyMin; gy <= gyMax; gy++) {
          for (let gx = gxMin; gx <= gxMax; gx++) {
            const b = gy * gridCols + gx
            for (let k = bucketStart[b]; k < bucketStart[b + 1]; k++) updateCell(c, bucketItems[k])
          }
        }
      }

      // Células ainda voltando para casa que não estavam perto do cursor
      for (let k = 0; k < displacedCount; k++) updateCell(c, displaced[k])
      const swap = displaced
      displaced = nextDisplaced
      nextDisplaced = swap
      displacedCount = nextCount

      const curBox: Box | null = box.x1 > box.x0 ? { ...box } : null
      const dirty =
        curBox && prevBox
          ? {
              x0: Math.min(curBox.x0, prevBox.x0),
              y0: Math.min(curBox.y0, prevBox.y0),
              x1: Math.max(curBox.x1, prevBox.x1),
              y1: Math.max(curBox.y1, prevBox.y1),
            }
          : curBox ?? prevBox

      if (dirty) {
        const cw = frame.width
        const ch = frame.height
        const data = frame.data
        const X0 = Math.max(0, Math.floor(dirty.x0 * dpr))
        const Y0 = Math.max(0, Math.floor(dirty.y0 * dpr))
        const X1 = Math.min(cw, Math.ceil(dirty.x1 * dpr))
        const Y1 = Math.min(ch, Math.ceil(dirty.y1 * dpr))

        if (X1 > X0 && Y1 > Y0) {
          // 1. Restaura a área suja a partir da imagem em repouso
          for (let yy = Y0; yy < Y1; yy++) {
            const start = (yy * cw + X0) * 4
            data.set(cachePixels.subarray(start, start + (X1 - X0) * 4), start)
          }

          // 2. Apaga a casa de quem saiu dela
          const homeW = Math.ceil(CHAR_W * dpr)
          const homeH = Math.ceil(CHAR_H * dpr)
          for (let k = 0; k < toDrawCount; k++) {
            const i = toDraw[k]
            const hx = Math.floor(c.homeX[i] * dpr)
            const hy = Math.floor(c.homeY[i] * dpr)
            const xEnd = Math.min(cw, hx + homeW)
            for (let yy = hy; yy < Math.min(ch, hy + homeH); yy++) data.fill(0, (yy * cw + hx) * 4, (yy * cw + xEnd) * 4)
          }

          // 3. Desenha as células deslocadas; quem está em glitch troca de caractere e ganha a aberração ciano/vermelho
          const color = isDark ? COLOR_DARK : COLOR_LIGHT
          for (let k = 0; k < toDrawCount; k++) {
            const i = toDraw[k]
            const left = (c.drawX[i] - PAD) * dpr
            const top = (c.y[i] - PAD) * dpr
            if (c.glitch[i]) {
              const g = c.glitchGlyph[i]
              stamp(data, cw, ch, g, left - glitchShift, top, GLITCH_CYAN, GLITCH_ALPHA)
              stamp(data, cw, ch, g, left + glitchShift, top, GLITCH_RED, GLITCH_ALPHA)
              stamp(data, cw, ch, g, left, top, color, c.drawAlpha[i])
            } else {
              stamp(data, cw, ch, c.glyph[i], left, top, color, c.drawAlpha[i])
            }
          }

          ctx.putImageData(frame, 0, 0, X0, Y0, X1 - X0, Y1 - Y0)
        }
      }

      prevBox = curBox

      // Nada se mexendo e cursor fora: o loop para até o próximo movimento
      if (pointerActive || displacedCount > 0 || prevBox) wake()
    }

    function wake() {
      if (!rafId && visible && cells) rafId = requestAnimationFrame(render)
    }

    const updatePointer = (clientX: number, clientY: number) => {
      if (!visible || reducedMotion.matches) return
      if (rectStale) {
        rect = canvas.getBoundingClientRect()
        rectStale = false
      }
      const x = clientX - rect.left
      const y = clientY - rect.top
      const inside = x >= 0 && x <= rect.width && y >= 0 && y <= rect.height
      if (!inside && !pointerActive) return
      pointerActive = inside
      px = x
      py = y
      wake()
    }

    const releasePointer = () => {
      if (!pointerActive) return
      pointerActive = false
      wake()
    }

    const onMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY)
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) updatePointer(e.touches[0].clientX, e.touches[0].clientY)
    }
    const onScroll = () => {
      rectStale = true
      releasePointer()
    }
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(setup, RESIZE_DEBOUNCE_MS)
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    })
    intersection.observe(canvas)

    // Troca de tema: refaz a imagem em repouso uma vez, sem checar a cada quadro
    const themeObserver = new MutationObserver(() => {
      const dark = isDarkTheme()
      if (dark === isDark) return
      isDark = dark
      buildStaticImage()
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    setup()

    const root = document.documentElement
    window.addEventListener('mousemove', onMouseMove, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', releasePointer)
    root.addEventListener('mouseleave', releasePointer)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(resizeTimer)
      intersection.disconnect()
      themeObserver.disconnect()
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', releasePointer)
      root.removeEventListener('mouseleave', releasePointer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
}
