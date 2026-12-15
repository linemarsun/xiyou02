import { defineConfig } from 'vite';

// xiyou02 约定端口 5210（xiyou01 老项目约定 5199，避免同时开发时冲突）
export default defineConfig({
  server: {
    port: 5210,
    strictPort: false,
    host: '127.0.0.1',
  },
  build: {
    target: 'es2020',
  },
});
