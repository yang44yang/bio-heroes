import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { build } from 'vite'

const folder = path.dirname(fileURLToPath(import.meta.url))
const destination = process.argv[2]
if (!destination) throw new Error('Usage: node previews/card-themes/build.mjs OUTPUT.html')

const { output } = await build({
  root: path.resolve(folder, '../..'),
  configFile: false,
  publicDir: false,
  plugins: [react(), tailwindcss()],
  define: { localStorage: 'previewStorage' },
  build: {
    write: false, target: 'es2020', cssCodeSplit: false, assetsInlineLimit: Infinity,
    rollupOptions: {
      input: path.join(folder, 'App.jsx'),
      output: { format: 'iife', name: 'BioHeroesPreview', inlineDynamicImports: true },
    },
  },
})
const script = output.find(item => item.type === 'chunk' && item.isEntry).code
const styles = output.filter(item => item.fileName.endsWith('.css')).map(item => item.source).join('\n')

// The portable demo can share an origin with a test build without sharing player saves.
const isolatedStorage = `const previewStorage = (() => {
  const memory = new Map();
  const prefix = 'bio-heroes-theme-preview/';
  return {
    getItem(key) {
      try { return window.localStorage.getItem(prefix + key) ?? memory.get(key) ?? null; }
      catch { return memory.get(key) ?? null; }
    },
    setItem(key, value) {
      memory.set(key, String(value));
      try { window.localStorage.setItem(prefix + key, String(value)); } catch {}
    },
    removeItem(key) {
      memory.delete(key);
      try { window.localStorage.removeItem(prefix + key); } catch {}
    }
  };
})();`
const startInBattle = process.argv.includes('--battle')
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${startInBattle ? '浅色战场' : '四阵营卡面'} · 生物英雄传</title><style>${styles}</style></head><body><div id="root" data-start="${startInBattle ? 'battle' : 'gallery'}"></div><script>{${isolatedStorage}\n${script.replaceAll('</script', '<\\/script')}\n}</script></body></html>`
await writeFile(destination, html)
