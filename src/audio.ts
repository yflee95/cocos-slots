let ctx: AudioContext | undefined
export function unlock() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {}
}
export function chime(
  freq: number,
  delay = 0,
  duration = 0.14,
  volume = 0.045,
) {
  if (!ctx) return
  const t = ctx.currentTime + delay
  const sound = ctx.createOscillator(),
    gain = ctx.createGain()
  sound.type = 'sine'
  sound.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  sound.connect(gain).connect(ctx.destination)
  sound.start(t)
  sound.stop(t + duration + 0.01)
}
