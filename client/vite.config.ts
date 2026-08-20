import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
    plugins: [vue(), tailwindcss()],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url))
        }
    },
    server: {
        port: 5173,
        proxy: {
            // Запросы к /api уходят на NestJS, поэтому httpOnly-cookie остаётся
            // в том же origin и работает без CORS-плясок в дев-режиме
            '/api': {
                target: process.env.VITE_API_PROXY ?? 'http://localhost:3333',
                changeOrigin: false,
            },
        },
    },
})
