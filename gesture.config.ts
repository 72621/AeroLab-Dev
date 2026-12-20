import {defineConfig} from 'vite'
export default defineConfig(({mode})=>({
  base:'./',
  build:mode==='tracker'
    ? {outDir:'dist/hand',rollupOptions:{input:'ui/gesture/tracker.ts',preserveEntrySignatures:'strict',
        output:{entryFileNames:'tracker.js'}}}
    : {outDir:'preview/gesture',rollupOptions:{input:'gesture.html'}}
}))
