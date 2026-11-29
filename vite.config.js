import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

/*
 * Capa 1 (presentacion): la SPA de React vive en frontend/src.
 * El diseno es Bootstrap 5 + public/css/unexo.css (cargados en spa.blade.php).
 * Laravel sirve el resultado compilado (public/build); los datos llegan por la API REST.
 */
export default defineConfig({
    plugins: [
        laravel({
            input: ['frontend/src/main.tsx'],
            refresh: true,
        }),
        react(),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./frontend/src', import.meta.url)),
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
