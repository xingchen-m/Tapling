import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**', '**/dist/**'] },
  },
  plugins: [
    {
      name: 'pet-dev-entry',
      apply: 'serve',
      // 开发时直接加载源码，正式打包仍使用 Bun 生成的静态文件。
      transformIndexHtml: {
        order: 'pre',
        handler: (html) =>
          html
            .replace('href="pet.css"', 'href="/src/settings/pet.css"')
            .replace('defer src="pet.js"', 'type="module" src="/src/runtime/deskRuntime.ts"'),
      },
    },
  ],
})
