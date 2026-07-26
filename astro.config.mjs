// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

import cloudflare from '@astrojs/cloudflare';
import clerk from '@clerk/astro';

// https://astro.build/config
export default defineConfig({
  integrations: [clerk(), react()],

	vite: {
		plugins: [tailwindcss()],
		optimizeDeps: {
			exclude: ['@clerk/astro', '@clerk/astro/server']
		}
	},

	output: 'server',
	adapter: cloudflare()
});