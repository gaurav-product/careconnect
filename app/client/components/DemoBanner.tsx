import { useState } from 'react';
import { demoServer } from '../lib/demo';
import { DEMO_NOTICE } from '../../shared/demo';

/** Shown on every screen of the live demo: what this is, where the data lives, and a way to start again. */
export function DemoBanner() {
  const [busy, setBusy] = useState(false);
  async function reset() {
    setBusy(true);
    await (await demoServer()).reset();
    window.location.assign(import.meta.env.BASE_URL);
  }
  return (
    <div role="note" aria-label="About this demo" className="border-b border-leaf-300 bg-leaf-50 px-4 py-2 text-sm text-ink">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1">
        <p>
          <strong>{DEMO_NOTICE}</strong> Records stay in this browser. Not medical advice. No users yet.
        </p>
        <button type="button" onClick={reset} disabled={busy}
          className="min-h-9 rounded-lg border border-leaf-300 bg-white px-3 font-medium text-leaf-700 hover:bg-leaf-100 disabled:opacity-60">
          {busy ? 'Resetting…' : 'Reset demo'}
        </button>
      </div>
    </div>
  );
}
