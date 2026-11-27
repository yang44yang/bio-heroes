import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { build } from 'vite'

const folder = path.dirname(fileURLToPath(import.meta.url))
const destination = process.argv[2]
const fullGame = process.argv.includes('--game')
const ocean = fullGame && process.argv.includes('--ocean')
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
      input: fullGame ? path.resolve(folder, '../../src/main.jsx') : path.join(folder, 'App.jsx'),
      output: { format: 'iife', name: 'BioHeroesPreview', inlineDynamicImports: true },
    },
  },
})
const script = output.find(item => item.type === 'chunk' && item.isEntry).code
const styles = output.filter(item => item.fileName.endsWith('.css')).map(item => item.source).join('\n')

// The portable demo can share an origin with a test build without sharing player saves.
const isolatedStorage = `const previewStorage = (() => {
  const memory = new Map();
  const prefix = '${ocean ? 'bio-heroes-ocean-preview/' : fullGame ? 'bio-heroes-full-preview/' : 'bio-heroes-theme-preview/'}';
  function keys() {
    const names = new Set(memory.keys());
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const name = window.localStorage.key(i);
        if (name?.startsWith(prefix)) names.add(name.slice(prefix.length));
      }
    } catch {}
    return [...names];
  }
  return {
    get length() { return keys().length; },
    key(index) { return keys()[index] ?? null; },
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
const start = ocean ? 'ocean' : process.argv.includes('--shields') ? 'shields' : process.argv.includes('--battle') ? 'battle' : 'gallery'
const titles = { ocean: '第五章 · 海洋深渊试玩', shields: '护盾实战', battle: '浅色战场', gallery: '四阵营卡面' }
const title = fullGame && !ocean ? '全游戏试玩' : titles[start]
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title} · 生物英雄传</title><style>${styles}</style></head><body><div id="root" data-start="${start}"></div><script>{${isolatedStorage}\n${script.replaceAll('</script', '<\\/script')}\n}</script></body></html>`
await writeFile(destination, html)
