/** Canvas renderer for SignalTide. DOM-dependent; core stays pure. */
import { WORLD, type GameState } from '../core/game'

export interface RenderOptions {
  reducedMotion?: boolean
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private dpr = 1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    this.resize()
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect()
    const cssW = Math.max(320, rect.width || WORLD.width)
    const cssH = Math.max(200, rect.height || WORLD.height)
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.canvas.width = Math.round(cssW * this.dpr)
    this.canvas.height = Math.round(cssH * this.dpr)
  }

  private scale(): { sx: number; sy: number } {
    return { sx: this.canvas.width / WORLD.width, sy: this.canvas.height / WORLD.height }
  }

  draw(state: GameState, opts: RenderOptions = {}): void {
    const { ctx } = this
    const { sx, sy } = this.scale()
    ctx.setTransform(sx, 0, 0, sy, 0, 0)
    // Background
    ctx.fillStyle = '#0b1020'
    ctx.fillRect(0, 0, WORLD.width, WORLD.height)

    // Interference zones
    for (const z of state.interference.fadeZones) {
      ctx.fillStyle = 'rgba(120, 90, 200, 0.12)'
      ctx.fillRect(z.x, WORLD.wall, z.w, WORLD.height - WORLD.wall * 2)
    }
    for (const g of state.interference.gusts) {
      ctx.fillStyle = 'rgba(60, 160, 200, 0.10)'
      ctx.fillRect(g.x, WORLD.wall, g.w, WORLD.height - WORLD.wall * 2)
    }
    for (const b of state.interference.noiseBands) {
      ctx.fillStyle = 'rgba(220, 90, 90, 0.10)'
      ctx.fillRect(b.x, WORLD.wall, b.w, WORLD.height - WORLD.wall * 2)
    }

    // Channel walls
    ctx.fillStyle = '#1c2540'
    ctx.fillRect(0, 0, WORLD.width, WORLD.wall)
    ctx.fillRect(0, WORLD.height - WORLD.wall, WORLD.width, WORLD.wall)
    ctx.strokeStyle = '#3a4a7a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, WORLD.wall); ctx.lineTo(WORLD.width, WORLD.wall)
    ctx.moveTo(0, WORLD.height - WORLD.wall); ctx.lineTo(WORLD.width, WORLD.height - WORLD.wall)
    ctx.stroke()

    // Receiver band
    const ry = state.receiver
    ctx.fillStyle = 'rgba(80, 220, 140, 0.25)'
    ctx.fillRect(ry.x - 6, ry.y - ry.h / 2, 12, ry.h)
    ctx.strokeStyle = '#50dc8c'
    ctx.lineWidth = 3
    ctx.strokeRect(ry.x - 6, ry.y - ry.h / 2, 12, ry.h)

    // Obstacles
    for (const o of state.obstacles) {
      ctx.fillStyle = '#2a3358'
      ctx.fillRect(o.x, o.y, o.w, o.h)
      ctx.strokeStyle = '#4a5a8a'
      ctx.lineWidth = 2
      ctx.strokeRect(o.x, o.y, o.w, o.h)
    }

    // Signal
    const s = state.signal
    const blink = s.invuln > 0 && !opts.reducedMotion && Math.floor(state.time * 12) % 2 === 0
    if (!blink) {
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = '#ffd166'
      ctx.fill()
      ctx.strokeStyle = '#fff2c4'
      ctx.lineWidth = 2
      ctx.stroke()
      // Trail
      if (!opts.reducedMotion) {
        ctx.beginPath()
        ctx.moveTo(s.x - 34, s.y)
        ctx.lineTo(s.x - s.r, s.y)
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)'
        ctx.lineWidth = 4
        ctx.stroke()
      }
    }
  }
}
