/** Starts the in-browser demo server once, with the WebAssembly file bundled by Vite. */
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { startDemo, type DemoServer } from './server';

let started: Promise<DemoServer> | null = null;

export function demoServer(): Promise<DemoServer> {
  if (!started) started = startDemo({ storage: window.localStorage, locateWasm: () => wasmUrl });
  return started;
}
