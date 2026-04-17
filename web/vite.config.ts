import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// 读取 package.json 的 version 作为构建标识
let BUILD_ID = 'v1'
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf-8'))
  BUILD_ID = pkg.version || 'v1'
} catch {}

// 在 dist/index.html 写入构建标识
function writeBuildMarker() {
  return {
    name: 'write-build-marker',
    closeBundle() {
      const indexPath = path.join(__dirname, 'dist', 'index.html')
      if (fs.existsSync(indexPath)) {
        let html = fs.readFileSync(indexPath, 'utf-8')
        // 给 script 和 link 加上 build ID 查询参数
        html = html.replace(
          /src="(\/assets\/[^"]+\.js)"/g,
          'src="$1?' + BUILD_ID + '"'
        )
        html = html.replace(
          /href="(\/assets\/[^"]+\.css)"/g,
          'href="$1?' + BUILD_ID + '"'
        )
        fs.writeFileSync(indexPath, html)
        console.log('[cache-bust] Added ?' + BUILD_ID + ' to JS/CSS refs')
      }
    }
  }
}

export default defineConfig({
  plugins: [
    react(),
    writeBuildMarker()
  ],
  build: {
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
})
