import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        game: resolve('index.html'),
        devTools: resolve('dev-tools/index.html'),
        arena: resolve('dev-tools/arena.html'),
        levelEditor: resolve('dev-tools/level-editor.html'),
        spriteCreator: resolve('dev-tools/sprite-creator.html'),
      },
    },
  },
});
