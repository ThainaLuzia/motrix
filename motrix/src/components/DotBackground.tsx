import { useEffect, useRef } from 'react'

/** Espaçamento da grade (igual ao antigo background-size do :root). */
const GAP = 22
/** Raio de influência do cursor, em px. */
const RADIUS = 140
/** Deslocamento máximo de um ponto empurrado pelo cursor, em px. */
const PUSH = 10
/** Suavização do movimento (0–1; maior = mais rápido). */
const EASE = 0.16

const BASE_ALPHA = 0.08
const ACCENT = [192, 132, 252] // --accent (#c084fc)

// Posição do mouse compartilhada por todas as instâncias (há uma no :root e outra na 2ª tela da transição).
const pointer = { x: -9999, y: -9999 }
let listeners = 0

function onMove(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  pointer.x = event.clientX
  pointer.y = event.clientY
}
function onLeave() {
  pointer.x = -9999
  pointer.y = -9999
}

/**
 * Fundo pontilhado fixo na viewport. Os pontos perto do cursor se afastam dele e acendem
 * na cor de destaque, voltando ao lugar quando o mouse sai.
 */
export default function DotBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    if (listeners++ === 0) {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
      window.addEventListener('blur', onLeave)
    }

    let cols = 0
    let rows = 0
    // Deslocamento atual (dx, dy) e intensidade (0–1) de cada ponto.
    let offset = new Float32Array(0)
    let glow = new Float32Array(0)
    let frame = 0
    let dirty = true

    function resize() {
      const dpr = window.devicePixelRatio || 1
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(w / GAP) + 1
      rows = Math.ceil(h / GAP) + 1
      offset = new Float32Array(cols * rows * 2)
      glow = new Float32Array(cols * rows)
      dirty = true
    }

    function tick() {
      frame = requestAnimationFrame(tick)

      const interactive = !reduceMotion.matches
      const px = interactive ? pointer.x : -9999
      const py = interactive ? pointer.y : -9999
      let moving = false

      // Atualiza só a vizinhança do cursor + pontos que ainda estão voltando ao lugar.
      for (let j = 0; j < rows; j++) {
        const y = GAP / 2 + j * GAP
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i
          const x = GAP / 2 + i * GAP
          const dx = x - px
          const dy = y - py
          const distSq = dx * dx + dy * dy

          let tx = 0
          let ty = 0
          let tg = 0
          if (distSq < RADIUS * RADIUS) {
            const dist = Math.sqrt(distSq) || 1
            const f = 1 - dist / RADIUS
            const strength = f * f
            tx = (dx / dist) * PUSH * strength
            ty = (dy / dist) * PUSH * strength
            tg = f
          } else if (offset[k * 2] === 0 && offset[k * 2 + 1] === 0 && glow[k] === 0) {
            continue
          }

          const ox = offset[k * 2] + (tx - offset[k * 2]) * EASE
          const oy = offset[k * 2 + 1] + (ty - offset[k * 2 + 1]) * EASE
          const g = glow[k] + (tg - glow[k]) * EASE
          const settled = Math.abs(ox - tx) < 0.01 && Math.abs(oy - ty) < 0.01 && Math.abs(g - tg) < 0.002
          offset[k * 2] = settled ? tx : ox
          offset[k * 2 + 1] = settled ? ty : oy
          glow[k] = settled ? tg : g
          if (!settled) moving = true
        }
      }

      if (!moving && !dirty) return
      dirty = false
      draw()
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Pontos em repouso: um único path.
      ctx.fillStyle = `rgba(255, 255, 255, ${BASE_ALPHA})`
      ctx.beginPath()
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i
          if (glow[k] > 0.001) continue
          ctx.rect(GAP / 2 + i * GAP - 1, GAP / 2 + j * GAP - 1, 2, 2)
        }
      }
      ctx.fill()

      // Pontos ativos: cor e tamanho interpolados até o destaque.
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i
          const g = glow[k]
          if (g <= 0.001) continue
          const r = Math.round(255 + (ACCENT[0] - 255) * g)
          const gr = Math.round(255 + (ACCENT[1] - 255) * g)
          const b = Math.round(255 + (ACCENT[2] - 255) * g)
          const a = BASE_ALPHA + (0.75 - BASE_ALPHA) * g
          const size = 1 + 0.8 * g
          ctx.fillStyle = `rgba(${r}, ${gr}, ${b}, ${a})`
          ctx.beginPath()
          ctx.arc(GAP / 2 + i * GAP + offset[k * 2], GAP / 2 + j * GAP + offset[k * 2 + 1], size, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    resize()
    window.addEventListener('resize', resize)
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      if (--listeners === 0) {
        window.removeEventListener('pointermove', onMove)
        document.documentElement.removeEventListener('pointerleave', onLeave)
        window.removeEventListener('blur', onLeave)
      }
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: -1,
        pointerEvents: 'none',
      }}
    />
  )
}
