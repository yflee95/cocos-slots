// The standalone export inlines all assets. Vite serves the same files by URL.
declare global {
  interface Window {
    arcadeFiles?: Record<string, string>
  }
}
export const asset = (name: string) => window.arcadeFiles?.[name] ?? './' + name
export const art = (i: number) => asset('art/s' + i + '.webp')
export const background = (i: number) =>
  'url("' + asset('art/' + i + '.webp') + '")'
