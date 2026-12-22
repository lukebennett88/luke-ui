import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';
import { localReport, visualReviewTheme } from './vite.plugins.js';

export default defineConfig({
	plugins: [
		visualReviewTheme(),
		localReport(),
		vanillaExtractPlugin(),
		// The browser reads each report from that report's origin, so the app needs no server. SPA mode
		// prerenders one shell to `dist/client/index.html`.
		tanstackStart({ spa: { enabled: true, prerender: { outputPath: '/index.html' } } }),
		react(),
	],
	server: {
		port: 5175,
	},
});
