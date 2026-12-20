import { defineConfig } from 'vite';

// xiyou02 约定端口 5210（xiyou01 老项目约定 5199，避免同时开发时冲突）
export default defineConfig({
  server: {
    port: 5210,
    strictPort: false,
    host: '127.0.0.1',
    // shots/ 下是截图与 headless 浏览器 profile（含大量第三方扩展 html），不参与监听
    watch: { ignored: ['**/shots/**', '**/dist/**'] },
  },
  // 依赖预构建只扫入口 index.html，避免误扫 shots/prof_* 里的 Edge 扩展页面
  optimizeDeps: {
    entries: ['index.html'],
  },
  build: {
    target: 'es2020',
  },
});
