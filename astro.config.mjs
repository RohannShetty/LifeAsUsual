import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  site: process.env.SITE || 'https://howtolivebetter.github.io',
  base: process.env.BASE || '/',
  build: {
    format: 'directory'
  }
});
