'use client'

import { useEffect, useRef } from 'react'

const IMAGE_SRC = '/images/background.svg'

// Grade de caracteres
const CHARS = ' .:;+=*#%@'
const GLITCH_CHARS = '!$^&~|/\\<>?{}[]±≠∞█▓▒░'
const CHAR_W = 5
const CHAR_H = 8
const FONT = '7px "Courier New", monospace'
const MIN_ALPHA = 8

// Cores por tema (prefixo rgba sem a opacidade)
const COLOR_DARK = 'rgba(225,210,190,'
const COLOR_LIGHT = 'rgba(65,48,28,'
const GLITCH_CYAN = 'rgba(0,220,255,0.32)'
const GLITCH_RED = 'rgba(255,30,80,0.32)'

// Física
const REPULSE_RADIUS = 80
const REPULSE_STRENGTH = 10
const SPRING = 0.1
const DAMPING = 0.68
const GLITCH_RADIUS = 145
const ACTIVE_RADIUS = Math.max(REPULSE_RADIUS, GLITCH_RADIUS) + 20
const DISP_MAX = 35
const VELOCITY_EPSILON = 0.06
const OFFSET_EPSILON = 0.5

const ACTIVE_RADIUS_SQ = ACTIVE_RADIUS ** 2
const REPULSE_RADIUS_SQ = REPULSE_RADIUS ** 2
const GLITCH_RADIUS_SQ = GLITCH_RADIUS ** 2
const DISP_MAX_SQ = DISP_MAX ** 2

// Buckets um pouco maiores que o raio ativo: a busca só percorre 2x2 ou 3x3 buckets
const GRID_CELL = ACTIVE_RADIUS + 10
// Limite de fillText por quadro; a física continua rodando para todas as células
const DRAW_BUDGET = 1200
const RESIZE_DEBOUNCE_MS = 150
const NO_POINTER = { x: -99999, y: -99999 }

interface Cell {
  char: string
  baseOpDark: number
  baseOpLight: number
  homeX: number
  homeY: number
  x: number
  y: number
  vx: number
  vy: number
  glitchChar: string
  glitchActive: boolean
  glitchOffsetX: number
  glitchTimer: number
  lastFrame: number
}

const randomGlitchChar = () => GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]
const isDarkTheme = () => document.documentElement.classList.contains('dark')

function isMoving(cell: Cell) {
  return (
    Math.abs(cell.vx) > VELOCITY_EPSILON ||
    Math.abs(cell.vy) > VELOCITY_EPSILON ||
    Math.abs(cell.x - cell.homeX) > OFFSET_EPSILON ||
    Math.abs(cell.y - cell.homeY) > OFFSET_EPSILON
  )
}

/** Converte o canal alfa da imagem em uma grade de caracteres ASCII. */
function sampleCells(img: HTMLImageElement, width: number, height: number): Cell[] {
  const cols = Math.floor(width / CHAR_W)
  const rows = Math.floor(height / CHAR_H)
  const offscreen = document.createElement('canvas')
  offscreen.width = cols
  offscreen.height = rows
  const offCtx = offscreen.getContext('2d')!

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

  const cells: Cell[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const alpha = data[(r * cols + c) * 4 + 3]
      if (alpha < MIN_ALPHA) continue
      const norm = alpha / 255
      const char = CHARS[Math.round(norm * (CHARS.length - 1))]
      cells.push({
        char,
        baseOpDark: norm * 0.2,
        baseOpLight: norm * 0.7,
        homeX: c * CHAR_W,
        homeY: r * CHAR_H,
        x: c * CHAR_W,
        y: r * CHAR_H,
        vx: 0,
        vy: 0,
        glitchChar: char,
        glitchActive: false,
        glitchOffsetX: 0,
        glitchTimer: 0,
        lastFrame: -1,
      })
    }
  }
  return cells
}

/** Fundo ASCII interativo: os caracteres fogem do cursor e "glitcham" perto dele. */
export default function AsciiBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    let image: HTMLImageElement | null = null
    let cells: Cell[] = []
    let grid: Cell[][] = []
    let gridCols = 0
    let gridRows = 0
    // Células fora de casa ou em glitch: evita percorrer todas a cada quadro
    let displaced = new Set<Cell>()
    let staticCache: HTMLCanvasElement | null = null
    let cachedDark: boolean | null = null
    let canvasShowsCache = false
    let rect = canvas.getBoundingClientRect()
    let pointer = NO_POINTER
    let visible = true
    let frameId = 0
    let drawBudget = DRAW_BUDGET
    let rafId = 0
    let resizeTimer: ReturnType<typeof setTimeout> | undefined

    // Desenha todas as células em repouso num canvas separado, reaproveitado a cada quadro
    const buildStaticCache = (isDark: boolean) => {
      const cache = document.createElement('canvas')
      cache.width = canvas.width
      cache.height = canvas.height
      const cacheCtx = cache.getContext('2d')!
      cacheCtx.font = FONT
      cacheCtx.textBaseline = 'top'
      const color = isDark ? COLOR_DARK : COLOR_LIGHT
      for (const cell of cells) {
        cacheCtx.fillStyle = `${color}${isDark ? cell.baseOpDark : cell.baseOpLight})`
        cacheCtx.fillText(cell.char, cell.homeX, cell.homeY)
      }
      staticCache = cache
      cachedDark = isDark
      canvasShowsCache = false
    }

    const buildCells = () => {
      if (!image) return
      cells = sampleCells(image, canvas.width, canvas.height)

      gridCols = Math.ceil(canvas.width / GRID_CELL) + 1
      gridRows = Math.ceil(canvas.height / GRID_CELL) + 1
      grid = Array.from({ length: gridCols * gridRows }, () => [])
      for (const cell of cells) {
        const gx = Math.floor(cell.homeX / GRID_CELL)
        const gy = Math.floor(cell.homeY / GRID_CELL)
        grid[gy * gridCols + gx].push(cell)
      }

      displaced = new Set()
      rect = canvas.getBoundingClientRect()
      buildStaticCache(isDarkTheme())
    }

    const setup = () => {
      if (canvas.offsetWidth === 0 || canvas.offsetHeight === 0) return
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight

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

    const updateCell = (cell: Cell, mx: number, my: number, isDark: boolean, color: string) => {
      if (cell.lastFrame === frameId) return
      cell.lastFrame = frameId

      const cdx = cell.x - mx
      const cdy = cell.y - my
      const dist2 = cdx * cdx + cdy * cdy
      const active = dist2 < ACTIVE_RADIUS_SQ

      if (!active && !isMoving(cell) && !cell.glitchActive) {
        displaced.delete(cell)
        return
      }

      // Mola de volta para casa
      cell.vx += (cell.homeX - cell.x) * SPRING
      cell.vy += (cell.homeY - cell.y) * SPRING

      // Repulsão do cursor (sqrt só dentro do raio)
      if (dist2 < REPULSE_RADIUS_SQ && dist2 > 0) {
        const dist = Math.sqrt(dist2)
        const force = (1 - dist / REPULSE_RADIUS) ** 2 * REPULSE_STRENGTH
        cell.vx += (cdx / dist) * force
        cell.vy += (cdy / dist) * force
      }

      cell.vx *= DAMPING
      cell.vy *= DAMPING
      cell.x += cell.vx
      cell.y += cell.vy

      // Glitch: mais provável quanto mais perto do cursor
      if (dist2 < GLITCH_RADIUS_SQ) {
        const proximity = 1 - Math.sqrt(dist2) / GLITCH_RADIUS
        cell.glitchTimer--
        if (cell.glitchTimer <= 0) {
          if (!cell.glitchActive && Math.random() < 0.01 + proximity * 0.1) {
            cell.glitchActive = true
            cell.glitchChar = randomGlitchChar()
            cell.glitchOffsetX = (Math.random() - 0.5) * 9
            cell.glitchTimer = Math.floor(4 + Math.random() * 8)
          } else if (cell.glitchActive && Math.random() < 0.18 + proximity * 0.12) {
            cell.glitchActive = false
            cell.glitchOffsetX = 0
            cell.glitchTimer = Math.floor(6 + Math.random() * 14)
          }
        }
      } else {
        cell.glitchActive = false
        cell.glitchOffsetX = 0
        cell.glitchTimer = 0
      }

      const offsetX = cell.x - cell.homeX
      const offsetY = cell.y - cell.homeY

      if (isMoving(cell) || cell.glitchActive) {
        displaced.add(cell)
      } else {
        // Só encaixa em casa fora do raio ativo, para preservar o equilíbrio da repulsão
        if (!active) {
          cell.x = cell.homeX
          cell.y = cell.homeY
          cell.vx = 0
          cell.vy = 0
        }
        displaced.delete(cell)
      }

      // Em casa e sem glitch: o cache estático já desenha esta célula
      const atHome = Math.abs(offsetX) < OFFSET_EPSILON && Math.abs(offsetY) < OFFSET_EPSILON
      if (atHome && !cell.glitchActive) return
      if (drawBudget <= 0) return
      drawBudget--

      const dispDist2 = offsetX * offsetX + offsetY * offsetY
      const dispT = dispDist2 >= DISP_MAX_SQ ? 1 : Math.sqrt(dispDist2) / DISP_MAX
      const opacity = (isDark ? cell.baseOpDark : cell.baseOpLight) + dispT * 0.6
      const char = cell.glitchActive ? cell.glitchChar : cell.char
      const drawX = cell.x + (cell.glitchActive ? cell.glitchOffsetX : 0)

      ctx.clearRect(cell.homeX, cell.homeY, CHAR_W + 1, CHAR_H + 1)

      if (cell.glitchActive) {
        ctx.fillStyle = GLITCH_CYAN
        ctx.fillText(char, drawX - 2.5, cell.y)
        ctx.fillStyle = GLITCH_RED
        ctx.fillText(char, drawX + 2.5, cell.y)
      }

      const mainOpacity = cell.glitchActive ? Math.min(1, opacity + 0.5) : opacity
      ctx.fillStyle = `${color}${Math.trunc(mainOpacity * 1000) / 1000})`
      ctx.fillText(char, drawX, cell.y)
    }

    const render = () => {
      rafId = requestAnimationFrame(render)
      if (!visible || !cells.length || !staticCache) return

      const isDark = isDarkTheme()
      if (cachedDark !== isDark) buildStaticCache(isDark)

      const { x: mx, y: my } = pointer
      const pointerActive = pointer !== NO_POINTER

      // Nada se mexendo: basta mostrar o cache (uma vez)
      if (!pointerActive && displaced.size === 0) {
        if (!canvasShowsCache) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(staticCache!, 0, 0)
          canvasShowsCache = true
        }
        return
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(staticCache!, 0, 0)
      canvasShowsCache = false
      ctx.font = FONT
      ctx.textBaseline = 'top'

      const color = isDark ? COLOR_DARK : COLOR_LIGHT
      frameId++
      drawBudget = DRAW_BUDGET

      // Só as células cuja casa está perto do cursor
      if (pointerActive) {
        const gxMin = Math.max(0, Math.floor((mx - ACTIVE_RADIUS) / GRID_CELL))
        const gxMax = Math.min(gridCols - 1, Math.floor((mx + ACTIVE_RADIUS) / GRID_CELL))
        const gyMin = Math.max(0, Math.floor((my - ACTIVE_RADIUS) / GRID_CELL))
        const gyMax = Math.min(gridRows - 1, Math.floor((my + ACTIVE_RADIUS) / GRID_CELL))
        for (let gy = gyMin; gy <= gyMax; gy++) {
          for (let gx = gxMin; gx <= gxMax; gx++) {
            const bucket = grid[gy * gridCols + gx]
            if (bucket) for (const cell of bucket) updateCell(cell, mx, my, isDark, color)
          }
        }
      }

      // Células ainda voltando para casa que não estavam perto do cursor
      displaced.forEach((cell) => updateCell(cell, mx, my, isDark, color))
    }

    const updatePointer = (clientX: number, clientY: number) => {
      const x = clientX - rect.left
      const y = clientY - rect.top
      const inside = x >= 0 && x <= rect.width && y >= 0 && y <= rect.height
      pointer = inside ? { x, y } : NO_POINTER
    }

    const onMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY)
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) updatePointer(e.touches[0].clientX, e.touches[0].clientY)
    }
    const onTouchEnd = () => {
      pointer = NO_POINTER
    }
    const onScroll = () => {
      rect = canvas.getBoundingClientRect()
      pointer = NO_POINTER
    }
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(setup, RESIZE_DEBOUNCE_MS)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    observer.observe(canvas)

    setup()
    render()

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(resizeTimer)
      observer.disconnect()
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
}
