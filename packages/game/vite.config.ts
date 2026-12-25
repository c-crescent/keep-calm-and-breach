import { defineConfig } from 'vite';

export default defineConfig({
  // Relative addresses, so the game works from any folder of any site
  base: './',
  build: {
    // The game, and the page that shows each map's layout
    rolldownOptions: { input: ['index.html', 'maps/index.html'] },
  },
});
