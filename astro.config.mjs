// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import { deckEdit } from './scripts/deck-edit-plugin.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://valentinapdesign.com',
  integrations: [react()],
  // dev-only: saves the presentation's ?edit overrides (see the plugin)
  /* dev-only: /api (the deck's private notes, the review comments) goes to
     the local Worker — `npx wrangler dev --local --port 8787` — so the notes
     copy (/presentation-notes) works on the dev server too */
  vite: { plugins: [deckEdit()], server: { proxy: { '/api': 'http://localhost:8787' } } },
});