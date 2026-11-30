/** Interference system: noise bands, gusts, fade zones. Pure, deterministic. */
import { createRng, range, int } from './rng'
import { WORLD } from './constants'

export interface NoiseBand { x: number; w: number; strength: number; freq: number; phase: number }
export interface Gust { x: number; w: number; force: number }
export interface FadeZone { x: number; w: number }

export interface Interference {
  noiseBands: NoiseBand[]
  gusts: Gust[]
  fadeZones: FadeZone[]
}

export function buildInterference(seed: string): Interference {
  const rng = createRng(`${seed}:interference`)
  const noiseBands: NoiseBand[] = []
  const gusts: Gust[] = []
  const fadeZones: FadeZone[] = []

  const noiseCount = int(rng, 2, 4)
  for (let i = 0; i < noiseCount; i++) {
    noiseBands.push({
      x: range(rng, 180, WORLD.width - 260),
      w: range(rng, 60, 140),
      strength: range(rng, 120, 260),
      freq: range(rng, 4, 9),
      phase: range(rng, 0, Math.PI * 2),
    })
  }
  const gustCount = int(rng, 1, 3)
  for (let i = 0; i < gustCount; i++) {
    gusts.push({
      x: range(rng, 200, WORLD.width - 300),
      w: range(rng, 80, 160),
      force: range(rng, -0.45, 0.45), // fraction of forward speed
    })
  }
  const fadeCount = int(rng, 1, 2)
  for (let i = 0; i < fadeCount; i++) {
    fadeZones.push({
      x: range(rng, 220, WORLD.width - 320),
      w: range(rng, 70, 130),
    })
  }
  return { noiseBands, gusts, fadeZones }
}

export function inZone(x: number, zone: { x: number; w: number }): boolean {
  return x >= zone.x && x <= zone.x + zone.w
}

/** Vertical jitter applied inside a noise band (deterministic in time). */
export function noiseForce(band: NoiseBand, time: number): number {
  return Math.sin(time * band.freq + band.phase) * band.strength
}
