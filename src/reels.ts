import { art } from './assets'
import { initEngine } from './engine'
import { useArcade } from './store'
import { chime } from './audio'
import { watch } from 'vue'
import type { Node as CocosNode } from 'cc'

export async function createReels(canvas: HTMLCanvasElement) {
  const store = useArcade()
  const images = Array.from({ length: 25 }, (_, i) => {
    const img = new Image()
    img.src = art(i)
    return img
  })
  const [cc] = await Promise.all([
    initEngine(),
    Promise.all(images.map((img) => img.decode())),
  ])
  const ctx = canvas.getContext('2d')!
  const scene = cc.director.getScene()!
  type Roll = NonNullable<ReturnType<typeof store.spin>>
  type Strip = { node: CocosNode; symbols: number[]; distance: number }
  class Cabinet extends cc.Component {
    strips: Strip[] = []
    roll?: Roll
    dirty = true
    elapsed = 0
    rebuild() {
      this.node.destroyAllChildren()
      this.node.name = store.game.name
      this.strips = Array.from({ length: store.game.cols }, (_, i) => {
        const node = new cc.Node('Reel ' + (i + 1))
        this.node.addChild(node)
        node.setPosition(i, 0, 0)
        return { node, symbols: [], distance: 0 }
      })
      this.dirty = true
    }
    play(roll: Roll, done: () => void) {
      this.roll = roll
      this.elapsed = 0
      const { cols, rows } = store.game
      let remaining = cols
      const speed = store.fast ? 0.34 : 1
      this.strips.forEach((strip, c) => {
        const distance = 9 + c * 2
        strip.distance = distance
        strip.node.setPosition(c, 0, 0)
        strip.symbols = Array.from({ length: distance + rows }, (_, i) => {
          if (i < rows) return roll.after[i * cols + c]
          if (i >= distance) return roll.before[(i - distance) * cols + c]
          return Math.floor(Math.random() * 5)
        })
        cc.tween(strip.node)
          .to(
            (0.62 + c * 0.155) * speed,
            { position: new cc.Vec3(c, distance + 0.08, 0) },
            { easing: 'quadInOut' },
          )
          .to(
            0.11 * speed,
            { position: new cc.Vec3(c, distance, 0) },
            { easing: 'sineOut' },
          )
          .call(() => {
            if (store.sound) chime(270 + 45 * c, 0, 0.095)
            if (--remaining === 0) {
              this.roll = undefined
              this.elapsed = 0
              roll.finish()
              this.dirty = true
              if (
                store.sound &&
                (store.win || store.locked.length || store.hits.length)
              )
                [523, 659, 784, 1047].forEach((f, i) =>
                  chime(f, 0.085 * i, 0.32),
                )
              this.scheduleOnce(done, store.fast ? 0.28 : 0.8)
            }
          })
          .start()
      })
    }
    update(dt: number) {
      if (!this.dirty && !this.roll && (!store.hits.length || this.elapsed > 2))
        return
      this.elapsed += dt
      this.dirty = false
      const { cols, rows } = store.game
      const w = canvas.width / cols,
        h = canvas.height / rows
      const roll = this.roll
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const paint = (
        s: number,
        c: number,
        row: number,
        hit = false,
        dim = false,
      ) => {
        const x = (c + 0.5) * w,
          y = (row + 0.5) * h
        const pulse = hit
          ? Math.sin(Math.min(this.elapsed, 2) * Math.PI * 4)
          : 0
        const size = Math.min(w * 0.85, h * 0.87) * (1 + 0.048 * pulse)
        ctx.save()
        if (hit) {
          const glow = ctx.createRadialGradient(x, y, 0, x, y, h * 0.69)
          glow.addColorStop(0, '#ffbe38cc')
          glow.addColorStop(1, '#ffb02200')
          ctx.fillStyle = glow
          ctx.fillRect(x - w / 2, y - h / 2, w, h)
          ctx.strokeStyle = '#ffdd71'
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.roundRect(x - w * 0.48, y - h * 0.48, w * 0.96, h * 0.96, 20)
          ctx.stroke()
        }
        if (dim) ctx.globalAlpha = 0.53
        ctx.drawImage(
          images[store.id * 5 + s],
          x - size / 2,
          y - size / 2,
          size,
          size,
        )
        ctx.restore()
      }
      for (const strip of this.strips) {
        const c = strip.node.position.x
        if (roll) {
          const offset = strip.distance - strip.node.position.y
          ctx.save()
          ctx.beginPath()
          for (let r = 0; r < rows; r++)
            if (!roll.still.includes(r * cols + c)) ctx.rect(c * w, r * h, w, h)
          ctx.clip()
          for (
            let i = Math.floor(offset);
            i <= Math.ceil(offset) + rows - 1;
            i++
          )
            paint(strip.symbols[i] ?? 0, c, i - offset)
          ctx.restore()
        }
        for (let r = 0; r < rows; r++) {
          const i = r * cols + c
          if (roll && !roll.still.includes(i)) continue
          const hit = roll ? true : store.hits.includes(i)
          paint(
            store.board[i],
            c,
            r,
            hit,
            !roll && store.hits.length > 0 && !hit,
          )
        }
      }
    }
  }
  cc._decorator.ccclass('ArcadeCabinet')(Cabinet)
  const root = new cc.Node('Cabinet')
  scene.addChild(root)
  const cabinet = root.addComponent(Cabinet)
  cabinet.rebuild()
  watch(
    () => store.id,
    () => cabinet.rebuild(),
    { flush: 'sync' },
  )
  const observer = new ResizeObserver(() => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * 2))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * 2))
    cabinet.dirty = true
  })
  observer.observe(canvas)
  return (done: () => void) => {
    const round = store.spin()
    if (round) cabinet.play(round, done)
  }
}
