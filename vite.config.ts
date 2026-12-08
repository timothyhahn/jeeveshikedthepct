import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import remarkUnwrapImages from 'remark-unwrap-images';
import { defineConfig } from 'vitest/config';
import remarkConvertImgToImagesComponent from './src/lib/plugins/remark-convert-img-to-images-component.js';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: adapter(),
			alias: { $lib: './src/lib' },
			extensions: ['.svelte', '.md'],
			inlineStyleThreshold: 1024,
			prerender: {
				entries: ['/chapters/01-chapter-1', '/', '/api/chapters']
			},
			preprocess: [
				mdsvex({
					extensions: ['.md'],
					smartypants: true,
					remarkPlugins: [remarkUnwrapImages, remarkConvertImgToImagesComponent]
				})
			]
		})
	],
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
