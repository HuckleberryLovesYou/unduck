import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import preact from "@preact/preset-vite";

export default defineConfig({
    plugins: [
        preact(),
        VitePWA({
            registerType: "autoUpdate",
            manifest: {
                name: "Unduck",
                short_name: "Unduck",
                description: "A faster search engine with bangs!",
                theme_color: "#131313",
                background_color: "#131313",
                display: "standalone",
                icons: [
                    {
                        src: "/search-icon.svg",
                        sizes: "any",
                        type: "image/svg+xml"
                    },
                    {
                        src: "/pwa-192x192.png",
                        sizes: "192x192",
                        type: "image/png"
                    },
                    {
                        src: "/pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png"
                    }
                ]
            }
        })
    ]
});
