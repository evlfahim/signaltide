/**
 * DOM-free host adapter.
 * A host (browser extension, game shell, CLI) implements HostAdapter to
 * render the pure core state; this module provides a reference in-memory
 * renderer that can be driven from any environment.
 */
import { createGame, type Game, type Input, type GameEvent, type GameState } from '../core'

export interface HostAdapter {
  /** Called once per frame with the current state and events. */
  render(state: GameState, events: GameEvent[]): void
  /** Called when the game reaches a terminal status. */
  onGameOver?(state: GameState): void
}

export interface HostOptions {
  seed: string
  adapter: HostAdapter
  /** Called each frame with the latest input (host-provided). */
  getInput?: () => Input
}

/**
 * DOM-free game host: owns the loop-independent stepping logic.
 * The host calls host.tick(dt) from its own rAF/interval/timer.
 */
export class SignalTideHost {
  readonly game: Game
  private adapter: HostAdapter
  private getInput?: () => Input
  private over = false

  constructor(opts: HostOptions) {
    this.game = createGame(opts.seed)
    this.adapter = opts.adapter
    this.getInput = opts.getInput
  }

  get state(): GameState {
    return this.game.state
  }

  tick(dt: number, input?: Input): GameEvent[] {
    if (this.over) return []
    const events = this.game.step(input ?? this.getInput?.() ?? {}, dt)
    this.adapter.render(this.game.state, events)
    if (this.game.state.status !== 'playing' && !this.over) {
      this.over = true
      this.adapter.onGameOver?.(this.game.state)
    }
    return events
  }
}

/** In-memory adapter useful for tests and headless hosts. */
export class MemoryAdapter implements HostAdapter {
  frames: { state: GameState; events: GameEvent[] }[] = []
  gameOver: GameState | null = null
  render(state: GameState, events: GameEvent[]): void {
    this.frames.push({ state, events })
  }
  onGameOver(state: GameState): void {
    this.gameOver = state
  }
}
