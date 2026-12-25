/** True only in the GitHub Pages build (npm run build:demo). The normal app talks to the Express API. */
export const IS_DEMO = import.meta.env.VITE_DEMO === '1';

export const demoServer = () => import('../../demo/browser').then((m) => m.demoServer());
