import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
    plugins: [svelte()],
    // Without this, tests load Svelte's server build, which can't mount components.
    resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.js'],
        setupFiles: ['src/testSetup.js'],
    },
});
