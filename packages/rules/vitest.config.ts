import { defineConfig } from 'vitest/config';

// Some tests play dozens of whole missions
export default defineConfig({ test: { testTimeout: 90_000 } });
