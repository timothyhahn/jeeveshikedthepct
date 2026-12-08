import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default [
	{ ignores: ['.pi/**', '.svelte-kit/**', 'build/**', 'outputs/**', 'test-results/**'] },
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	{
		files: ['src/**/*.{js,ts,svelte}'],
		languageOptions: { globals: globals.browser }
	},
	{
		files: ['*.{js,ts}', 'scripts/**/*.js', 'tests/**/*.ts'],
		languageOptions: { globals: globals.node }
	},
	{
		files: ['**/*.svelte'],
		languageOptions: { parserOptions: { parser: ts.parser } },
		// The journal deploys at the domain root; dynamic CDN links are external.
		rules: { 'svelte/no-navigation-without-resolve': 'off' }
	},
	prettier,
	...svelte.configs.prettier
];
