export const games = [
  {
    name: 'Lucky Neko',
    type: '5 paylines',
    cols: 5,
    rows: 3,
    symbols: ['Lantern', 'Blossom', 'Coin', 'Fan', 'Lucky cat'],
    hint: '3+ lucky cats award 3 free spins',
    rules:
      'Match from the left on any row, V or inverted V. Three, four or five matching symbols pay 3×, 7× or 15× per line. Three or more cats anywhere award three free spins at the same bet. Free spins can trigger more free spins.',
  },
  {
    name: 'Pirate Cove',
    type: 'Hold & respin',
    cols: 5,
    rows: 3,
    symbols: ['Anchor', 'Crab', 'Bottle', 'Shell', 'Chest'],
    hint: '2+ chests lock for a free respin',
    rules:
      'Land two or more treasure chests anywhere to lock them for one free respin. The final chest count pays once. Collect 2, 3, 4, 5 or 6+ chests for 1×, 2×, 4×, 8× or 16×. Other symbols do not pay.',
  },
  {
    name: 'Sun Temple',
    type: '243 ways',
    cols: 5,
    rows: 3,
    symbols: ['Scarab', 'Lotus', 'Ankh', 'Eye', 'Pharaoh'],
    hint: 'Match across reels in any row',
    rules:
      'Start at the left and match the same symbol on consecutive reels in any row. Every way across the longest run pays. Three reels pay 0.5×, four pay 1× and five pay 2×. Two copies on each of three reels make eight ways.',
  },
  {
    name: 'Cherry Drive',
    type: 'Pick a hold',
    cols: 3,
    rows: 3,
    symbols: ['Cherries', 'Lemon', 'Grapes', 'Melon', 'Bell'],
    hint: 'Tap a reel to hold it for the next spin',
    rules:
      'Match three symbols on any row or diagonal for 4× per line. Three bells on a line pay 12×. Before each spin, tap any one reel to keep it in place. Tap it again to release it.',
  },
  {
    name: 'Star Drift',
    type: 'Cluster wins',
    cols: 5,
    rows: 4,
    symbols: ['Planet', 'Rocket', 'Crystal', 'Star', 'Alien'],
    hint: 'Connect 4+ matching symbols',
    rules:
      'Connect identical symbols horizontally or vertically. Groups of 4, 5, 6 or 7+ pay 1×, 2×, 4× or 8× each. Each group pays once. Diagonal connections do not count.',
  },
]
export const bets = [2, 10, 20, 50, 100, 200]
export const opening = [
  0, 1, 4, 3, 2, 3, 2, 0, 1, 4, 1, 0, 3, 2, 0, 2, 3, 1, 0, 4,
]
export type Result = {
  multiple: number
  hits: number[]
  free: number
  lock: number[]
}
export function draw(
  id: number,
  old: number[],
  locked: number[],
  random = Math.random,
) {
  const { cols, rows } = games[id]
  return Array.from({ length: rows * cols }, (_, i) => {
    if (locked.includes(i)) return old[i]
    const n = random()
    const special = [0.06, 0.1, 0.2, 0.15, 0.2][id]
    return n >= 1 - special ? 4 : Math.floor((n * 4) / (1 - special))
  })
}
export function score(id: number, board: number[], respin = false): Result {
  const { cols, rows } = games[id]
  const hits = new Set<number>()
  const special = board.flatMap((s, i) => (s === 4 ? [i] : []))
  let multiple = 0,
    free = 0,
    lock: number[] = []
  function win(indices: number[], value: number) {
    indices.forEach((i) => hits.add(i))
    multiple += value
  }
  if (id === 0 || id === 3) {
    const lines = [
      [0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1],
      [2, 2, 2, 2, 2],
      [0, 1, 2, 1, 0],
      [2, 1, 0, 1, 2],
    ]
    for (const line of lines) {
      const run = [line[0] * cols]
      for (let c = 1; c < cols; c++) {
        const i = line[c] * cols + c
        if (board[i] !== board[run[0]]) break
        run.push(i)
      }
      if (run.length >= 3)
        win(
          run,
          id === 3
            ? board[run[0]] === 4
              ? 12
              : 4
            : [0, 0, 0, 3, 7, 15][run.length],
        )
    }
    if (id === 0 && special.length >= 3) {
      free = 3
      win(special, 0)
    }
  } else if (id === 1 && special.length >= 2) {
    if (!respin) {
      lock = special
      free = 1
      win(lock, 0)
    } else win(special, [0, 0, 1, 2, 4, 8, 16][Math.min(6, special.length)])
  } else if (id === 2) {
    for (let s = 0; s < 5; s++) {
      const run: number[] = []
      let ways = 1,
        c = 0
      for (; c < cols; c++) {
        const group = board.flatMap((v, i) =>
          i % cols === c && v === s ? [i] : [],
        )
        if (!group.length) break
        ways *= group.length
        run.push(...group)
      }
      if (c >= 3) win(run, ways * [0, 0, 0, 0.5, 1, 2][c])
    }
  } else if (id === 4) {
    const seen = new Set<number>()
    for (let start = 0; start < rows * cols; start++) {
      if (seen.has(start)) continue
      const group = [start]
      seen.add(start)
      for (const i of group) {
        for (const n of [
          i - cols,
          i + cols,
          i % cols ? i - 1 : -1,
          i % cols === cols - 1 ? -1 : i + 1,
        ]) {
          if (!seen.has(n) && board[n] === board[start]) {
            seen.add(n)
            group.push(n)
          }
        }
      }
      if (group.length >= 4) win(group, 2 ** Math.min(3, group.length - 4))
    }
  }
  return { multiple, hits: [...hits], free, lock }
}
