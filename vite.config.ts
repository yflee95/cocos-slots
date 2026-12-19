import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  base: './',
  plugins: [
    vue(),
    {
      name: 'arcade-web-entry',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          // Only Vite can serve TypeScript. A local file uses the bundled game.
          return html
            .replace('</head>', '<link rel="icon" href="./art/s4.webp" /></head>')
            .replace('<!-- vite-entry -->', '<script type="module" src="/src/main.ts"></script>')
        },
      },
    },
  ],
})
