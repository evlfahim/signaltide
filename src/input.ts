/** Keyboard + pointer (mouse/touch) input for SignalTide. DOM-dependent. */
import type { Input } from './core/game'
import { WORLD } from './core/constants'

export interface PointerPos { y: number; x: number }

export interface InputHandle {
  input: Input
  getPointer: () => PointerPos | null
  dispose: () => void
}

export function createInput(canvas: HTMLCanvasElement): InputHandle {
  const input: Input = {}
  const keys = new Set<string>()

  const applyKeys = () => {
    input.up = keys.has('arrowup') || keys.has('w')
    input.down = keys.has('arrowdown') || keys.has('s')
    input.left = keys.has('arrowleft') || keys.has('a')
    input.right = keys.has('arrowright') || keys.has('d')
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      e.preventDefault()
      keys.add(k)
      applyKeys()
    }
  }
  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.key.toLowerCase())
    applyKeys()
  }

  let pointer: PointerPos | null = null
  const toWorld = (clientY: number, clientX: number): PointerPos => {
    const rect = canvas.getBoundingClientRect()
    return {
      y: ((clientY - rect.top) / rect.height) * WORLD.height,
      x: ((clientX - rect.left) / rect.width) * WORLD.width,
    }
  }
  const onPointerDown = (e: PointerEvent) => {
    canvas.setPointerCapture?.(e.pointerId)
    pointer = toWorld(e.clientY, e.clientX)
  }
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) return
    pointer = toWorld(e.clientY, e.clientX)
  }
  const onPointerUp = () => { pointer = null }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)

  return {
    input,
    getPointer: () => pointer,
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
    },
  }
}
