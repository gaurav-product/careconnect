import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const here = (p: string) => path.resolve(__dirname, p);

/**
 * The live demo (`npm run build:demo`, served by GitHub Pages) runs the server's routes in the
 * browser. Three server modules are swapped for browser versions in app/demo; everything else,
 * including every route, service and the seed, is the same code the Express server runs.
 */
function browserServer(): Plugin {
  return {
    name: 'careconnect-browser-server',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === 'express') return here('app/demo/express.ts');
      if (source === 'jsonwebtoken') return here('app/demo/jsonwebtoken.ts');
      if (importer?.includes(`${path.sep}app${path.sep}server${path.sep}`) && /(^|\/)db\.js$/.test(source)) {
        return here('app/demo/db.ts');
      }
      return null;
    },
    closeBundle() {
      // GitHub Pages serves 404.html for unknown paths, so deep links open the app.
      const out = here('dist/demo');
      if (fs.existsSync(path.join(out, 'index.html'))) fs.copyFileSync(path.join(out, 'index.html'), path.join(out, '404.html'));
    }
  };
}

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo';
  return {
    plugins: [react(), ...(demo ? [browserServer()] : [])],
    root: 'app/client',
    base: demo ? '/careconnect/' : '/',
    define: demo
      ? {
          'import.meta.env.VITE_DEMO': JSON.stringify('1'),
          'process.env.NODE_ENV': JSON.stringify('production'),
          'process.env.JWT_SECRET': JSON.stringify('browser-demo-has-no-server')
        }
      : undefined,
    build: { outDir: demo ? '../../dist/demo' : '../../dist/client', emptyOutDir: true },
    server: {
      port: 5173,
      proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } }
    }
  };
});
