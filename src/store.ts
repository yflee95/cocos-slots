import { defineStore } from 'pinia'
import { bets, draw, games, opening, score } from './rules'

const key = 'lantern-arcade-v1'
function initial() {
  const base = {
    id: 0,
    credits: 10000,
    level: 1,
    free: 0,
    locked: [] as number[],
    win: 0,
    board: opening.slice(0, 15),
    hits: [] as number[],
    sound: true,
    fast: false,
    played: false,
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      saved &&
      games[saved.id] &&
      bets[saved.level] &&
      Number.isSafeInteger(saved.credits) &&
      saved.credits >= 0 &&
      Array.isArray(saved.board) &&
      saved.board.length === games[saved.id].cols * games[saved.id].rows &&
      saved.board.every((v: number) => Number.isInteger(v) && v >= 0 && v < 5)
    )
      return { ...base, ...saved } as typeof base
  } catch {}
  return base
}

export const useArcade = defineStore('arcade', {
  state: () => ({ ...initial(), held: -1, busy: false, auto: 0 }),
  getters: {
    game: (s) => games[s.id],
    bet: (s) => bets[s.level],
    canPlay(): boolean {
      return !this.busy && (this.free > 0 || this.credits >= this.bet)
    },
  },
  actions: {
    save() {
      const { busy, auto, held, ...session } = this.$state
      try {
        localStorage.setItem(key, JSON.stringify(session))
      } catch {}
    },
    choose(id: number) {
      if (this.busy || this.free || this.auto || this.id === id) return
      const { rows, cols } = games[id]
      this.$patch({
        id,
        held: -1,
        played: false,
        win: 0,
        hits: [],
        board: opening.slice(0, cols * rows),
      })
      this.save()
    },
    spin() {
      if (!this.canPlay) return
      const { cols } = this.game
      const still =
        this.held >= 0
          ? this.board.flatMap((_, i) => (i % cols === this.held ? [i] : []))
          : this.locked
      const before = [...this.board]
      const after = draw(this.id, before, still)
      const result = score(this.id, after, this.locked.length > 0)
      const cost = this.free ? 0 : this.bet
      const prize = result.multiple * this.bet
      this.busy = true
      this.credits -= cost
      this.win = 0
      this.hits = []
      this.held = -1
      if (this.auto > 0) this.auto--
      const free = Math.max(0, this.free - 1) + result.free
      const outcome = {
        board: after,
        free,
        win: prize,
        credits: this.credits + prize,
        hits: result.hits,
        locked: result.lock,
        played: true,
      }
      // Persist settlement before the first animation frame, even if the tab closes.
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            id: this.id,
            level: this.level,
            fast: this.fast,
            sound: this.sound,
            ...outcome,
          }),
        )
      } catch {}
      return {
        before,
        after,
        still,
        finish: () => {
          if (!this.busy) return
          this.$patch({ ...outcome, busy: false })
          if (!this.canPlay) this.auto = 0
          this.save()
        },
      }
    },
  },
})
