import { asset } from './assets'
import type * as CC from 'cc'
export async function initEngine() {
  const url = asset('engine/cc.js')
  const cc: typeof CC = await import(
    /* @vite-ignore */ new URL(url, document.baseURI).href
  )
  await cc.game.init({
    overrideSettings: {
      rendering: { renderMode: 3, customPipeline: true },
      splashScreen: { totalTime: 0 },
      screen: { frameRate: 60 },
    },
  })
  return new Promise<typeof CC>((resolve) => {
    cc.game.run(() => {
      const scene = new cc.Scene('Lantern Arcade')
      cc.director.runSceneImmediate(scene)
      resolve(cc)
    })
  })
}
