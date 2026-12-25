import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages 项目站点部署在 /<仓库名>/ 子路径下。
// 默认使用相对路径 './'，本地开发和任意子路径都能正确加载静态资源；
// 部署工作流会通过 VITE_BASE=/<仓库名>/ 显式指定子路径。
export default defineConfig({
  base: process.env.VITE_BASE || './',
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
})
