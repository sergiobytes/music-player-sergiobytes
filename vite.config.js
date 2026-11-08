import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
    base: './',
    plugins: [tailwindcss()],
    test: {
        include: ['src/**/*.test.ts'],
        // DOM simulado: da window, document y localStorage sin abrir un navegador
        environment: 'happy-dom',
        environmentOptions: {
            happyDOM: {
                // Nunca descargar scripts externos (como la API de YouTube); se simulan en las pruebas
                settings: { disableJavaScriptFileLoading: true, handleDisabledFileLoadingAsSuccess: true },
            },
        },
    },
});
