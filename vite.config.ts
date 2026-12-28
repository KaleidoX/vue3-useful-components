/// <reference types="vitest" />
/// <reference types="vite/client" />

import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
// vite 项目降级
// import legacy from '@vitejs/plugin-legacy'

import UnoCSS from 'unocss/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver, VantResolver } from 'unplugin-vue-components/resolvers'
import vueDevTools from 'vite-plugin-vue-devtools'
import { univerPlugin as univer } from '@univerjs/vite-plugin'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const EnvConfig = loadEnv(mode, process.cwd(), '')
  return {
    base: EnvConfig.BASE_URL,
    // base: "./",
    server: {
      port: 8000,
      open: false,
      proxy: {
        [EnvConfig.VITE_BASE_API]: {
          target: EnvConfig.VITE_BASE_HOST,
          changeOrigin: true,
          rewrite: (path) => path.replace(new RegExp(`^${EnvConfig.VITE_BASE_API}`), '')
        }
      }
    },
    plugins: [
      vue({
        template: {
          compilerOptions: {
            isCustomElement: (tag) => tag.startsWith('trix-')
          }
        }
      }),
      vueJsx(),
      vueDevTools(),
      AutoImport({
        include: [
          /\.[tj]sx?$/, // .ts, .tsx, .js, .jsx
          /\.vue$/,
          /\.vue\?vue/ // .vue
        ],
        dts: './src/auto-imports.d.ts',
        imports: ['vue', 'pinia', 'vue-router', '@vueuse/core'],
        resolvers: [ElementPlusResolver()]
      }),
      Components({
        dts: './src/components.d.ts',
        resolvers: [ElementPlusResolver(), VantResolver()]
      }),
      // legacy({
      //   ignoreBrowserslistConfig: true,
      //   modernPolyfills: true,
      //   renderLegacyChunks: false
      // }),
      UnoCSS(),
      univer()
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        'opentype.js/dist/opentype.module.js': 'opentype.js'
      },
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
    },
    // optimizeDeps: { disabled: true },
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler' // or "modern"
        }
      }
    },
    build: {
      minify: 'terser',
      // commonjsOptions: {
      //   include: [/node_modules/],
      //   transformMixedEsModules: true,
      //   defaultIsModuleExports: 'auto',
      //   sourceMap: false
      // },
      terserOptions: {
        // 生产环境下移除console
        compress: {
          drop_console: true,
          drop_debugger: true
        }
      }
      // manualChunks 已移除：64 个路由全部懒加载，Vite 默认分割按路由聚合更优，
      // 强制合并会把各视图用到的 element-plus 组件 JS/CSS 拖进首屏共享 chunk
    }
  }
})
