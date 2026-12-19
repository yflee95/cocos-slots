<script setup lang="ts">
import { ref, computed, onMounted, watchEffect } from 'vue'
import {
  LayoutGrid,
  Volume2,
  VolumeX,
  Info,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCw,
  Repeat2,
  Zap,
  X,
  Check,
  Coins,
  Square,
} from 'lucide-vue-next'
import { bets, games } from './rules'
import { useArcade } from './store'
import { createReels } from './reels'
import { unlock, chime } from './audio'

import { asset, art, background } from './assets'
const s = useArcade()
const logo = computed(() => asset('art/logo' + (s.id || '') + '.webp'))
const board = ref<HTMLCanvasElement>()
const modal = ref<HTMLDialogElement>()
const page = ref('')
const ready = ref(false)
const failed = ref(false)
const full = ref(false)
const blocked = computed(() => s.busy || !!s.auto || !!s.free)
const format = (n: number) => n.toLocaleString('en-US')
let play: Awaited<ReturnType<typeof createReels>>
function show(name: string) {
  s.auto = 0
  page.value = name
  modal.value?.showModal()
}
function close() {
  modal.value?.close()
  page.value = ''
}
function tap() {
  if (!s.sound) return
  unlock()
  chime(660, 0, 0.07, 0.025)
}
function hold(column: number) {
  s.held = s.held === column ? -1 : column
  tap()
}
function choose(index: number) {
  s.choose(index)
  close()
  tap()
}
function refill() {
  s.credits += 10000
  s.save()
  close()
}
function spin() {
  if (!ready.value || s.busy || page.value) return
  if (!s.canPlay) {
    show('Credits')
    return
  }
  tap()
  play(() => {
    if (s.auto > 0 && !s.busy && !page.value) spin()
  })
}
function startAuto(n: number) {
  close()
  s.auto = n
  spin()
}
function change(delta: number) {
  if (blocked.value || !bets[s.level + delta]) return
  s.level += delta
  s.save()
  tap()
}
function toggle(flag: 'sound' | 'fast') {
  s[flag] = !s[flag]
  if (!s.busy) s.save()
  tap()
}
async function fullscreen() {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
const supportsFull = document.fullscreenEnabled
const message = computed(() => {
  if (s.busy) return 'Good luck!'
  if (s.locked.length)
    return s.locked.length + ' chests locked  ·  Free respin!'
  if (s.win)
    return (
      'You won ' +
      format(s.win) +
      ' credits!' +
      (s.free
        ? '  ·  ' + s.free + (s.free === 1 ? ' free spin' : ' free spins')
        : '')
    )
  if (s.free)
    return s.free === 1
      ? '1 free spin remaining'
      : s.free + ' free spins remaining'
  if (s.held >= 0) return 'Reel ' + (s.held + 1) + ' held for the next spin'
  if (!s.canPlay)
    return s.credits < 2
      ? 'Refill your free credits'
      : 'Lower your bet or refill credits'
  return s.game.hint
})
watchEffect(() => {
  document.title = s.game.name + ' · Lantern Arcade'
})
onMounted(async () => {
  document.addEventListener(
    'fullscreenchange',
    () => (full.value = !!document.fullscreenElement),
  )
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) s.auto = 0
  })
  window.addEventListener('keydown', (e) => {
    if (
      e.code === 'Space' &&
      !page.value &&
      !e.repeat &&
      !(e.target instanceof HTMLButtonElement)
    ) {
      e.preventDefault()
      if (s.auto) s.auto = 0
      else spin()
    }
  })
  try {
    play = await createReels(board.value!)
    ready.value = true
  } catch (error) {
    failed.value = true
    console.error(error)
  }
})
</script>

<template>
  <main
    :class="'theme' + s.id"
    :style="{
      '--bg': background(s.id),
      '--cols': s.game.cols,
      '--rows': s.game.rows,
    }"
  >
    <div class="world" :key="s.id"></div>
    <div class="sparks" aria-hidden="true">
      <i
        v-for="i in 22"
        :key="i"
        :style="{
          left: ((i * 37) % 100) + '%',
          top: ((i * 53) % 100) + '%',
          animationDelay: -i * 0.71 + 's',
        }"
      ></i>
    </div>
    <header>
      <button class="pill" @click="show('Games')"><LayoutGrid /> Games</button>
      <div class="tools">
        <button aria-label="How to play" @click="show('How to play')">
          <Info />
        </button>
        <button
          :aria-label="s.sound ? 'Mute' : 'Enable sound'"
          @click="toggle('sound')"
        >
          <Volume2 v-if="s.sound" /><VolumeX v-else />
        </button>
        <button v-if="supportsFull" aria-label="Fullscreen" @click="fullscreen">
          <Minimize v-if="full" /><Maximize v-else />
        </button>
      </div>
    </header>
    <section class="stage">
      <h1 class="logo"><img :src="logo" :alt="s.game.name" /></h1>
      <div class="frame">
        <div class="rim">
          <div class="window">
            <div class="reel" v-for="col in s.game.cols" :key="col"></div>
            <canvas
              ref="board"
              :aria-label="s.board.map((v) => s.game.symbols[v]).join(', ')"
            ></canvas>
            <template v-if="s.id === 3">
              <button
                v-for="i in 3"
                :key="i"
                class="hold"
                :aria-label="'Hold reel ' + i"
                :aria-pressed="s.held === i - 1"
                :disabled="blocked"
                :style="{ left: ((i - 1) * 100) / 3 + '%' }"
                @click="hold(i - 1)"
              >
                <span v-if="s.held === i - 1">HELD</span>
              </button>
            </template>
            <div v-if="!ready" class="loading">
              {{ failed ? 'Could not load game' : 'Loading…'
              }}<button
                v-if="failed"
                @click="$el.ownerDocument.location.reload()"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
        <b v-for="n in 4" :key="n" :class="'corner c' + n"></b>
        <div v-for="n in 2" :key="'edge' + n" :class="'edge side' + n">
          <i v-for="k in s.game.rows" :key="k"></i>
        </div>
      </div>
      <div class="message" role="status" :class="{ win: !s.busy && s.win > 0 }">
        <i></i>{{ message }}<i></i>
      </div>
    </section>
    <div class="deck">
      <div class="stat credits">
        <small>Balance</small
        ><strong><img :src="art(2)" alt="" />{{ format(s.credits) }}</strong>
      </div>
      <div class="stat amount">
        <small>Win</small><strong>{{ format(s.win) }}</strong>
      </div>
      <div class="bet">
        <button
          aria-label="Decrease bet"
          :disabled="blocked || !s.level"
          @click="change(-1)"
        >
          <Minus />
        </button>
        <div class="stat">
          <small>Bet</small><strong>{{ s.bet }}</strong>
        </div>
        <button
          aria-label="Increase bet"
          :disabled="blocked || s.level === bets.length - 1"
          @click="change(1)"
        >
          <Plus />
        </button>
      </div>
      <button
        class="spin"
        :disabled="!ready || (s.busy && !s.auto)"
        @click="s.auto ? (s.auto = 0) : spin()"
      >
        <Square v-if="s.auto" fill="currentColor" /><RotateCw
          v-else
          :class="{ turn: s.busy }"
        />
        {{
          s.auto
            ? 'Stop ' + s.auto
            : !s.canPlay && !s.busy
              ? 'Refill'
              : s.free && !s.busy
                ? 'Free spin'
                : 'Spin'
        }}
      </button>
      <button
        class="mode"
        :class="{ active: s.auto }"
        @click="s.auto ? (s.auto = 0) : show('Auto spin')"
        :disabled="!s.auto && (!ready || s.busy || !s.canPlay)"
      >
        <Repeat2 />Auto
      </button>
      <button
        class="mode"
        :class="{ active: s.fast }"
        @click="toggle('fast')"
        :aria-pressed="s.fast"
      >
        <Zap :fill="s.fast ? 'currentColor' : 'none'" />Turbo
      </button>
    </div>
    <dialog ref="modal" @close="page = ''" @click.self="close">
      <section>
        <div class="modalhead">
          <h2>{{ page }}</h2>
          <button aria-label="Close" @click="close"><X /></button>
        </div>
        <template v-if="page === 'Games'">
          <p v-if="s.busy || s.free">
            Finish your spin and any bonus rounds to switch games.
          </p>
          <button
            v-for="(g, i) of games"
            class="choice"
            :key="i"
            :disabled="s.busy || !!s.free"
            :style="{
              backgroundImage:
                'linear-gradient(90deg,#170b2ade,#170b2a55),' + background(i),
            }"
            @click="choose(i)"
          >
            <img :src="art(i * 5 + 4)" alt="" />
            <div>
              {{ g.name }}<small>{{ g.type }}</small>
            </div>
            <Check v-if="i === s.id" />
          </button>
        </template>
        <template v-else-if="page === 'How to play'">
          <h3>{{ s.game.name }} · {{ s.game.type }}</h3>
          <div class="symbols">
            <img
              v-for="(name, i) in s.game.symbols"
              :key="name"
              :alt="name"
              :title="name"
              :src="art(s.id * 5 + i)"
            />
          </div>
          <p>{{ s.game.rules }}</p>
          <p>
            Choose a bet with − or +, then press Spin or Space. Gold frames show
            wins and bonuses. Turbo speeds up the reels.
          </p>
          <small>Virtual credits only · No cash value</small>
        </template>
        <template v-else-if="page === 'Auto spin'">
          <p>
            Choose how many spins to play at the current bet. Bonus spins count
            toward this total. Press Stop to cancel.
          </p>
          <div class="options">
            <button v-for="n in [5, 10, 20]" :key="n" @click="startAuto(n)">
              {{ n }}
            </button>
          </div>
        </template>
        <template v-else-if="page === 'Credits'">
          <p>
            There aren’t enough credits for this bet. Add free virtual credits
            to keep playing.
          </p>
          <button
            class="pill"
            @click="refill"
          >
            <Coins /> Add 10,000 credits
          </button>
        </template>
      </section>
    </dialog>
  </main>
</template>
