import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset';
import { defineConfig } from 'cypress';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { config as loadEnv } from 'dotenv';
// 'nx run frontend:serve-static',

// @ts-expect-error we need this import here
const __filename: string = fileURLToPath(import.meta.url);

// Nx loads the root .env automatically, but plain `cypress run/open` does not
// (and runs with cwd = apps/frontend). Existing env vars are never overridden.
loadEnv({ path: resolve(dirname(__filename), '../../.env'), quiet: true });

const proxyCommand = 'node proxy-server.js';

const nodeEnv =
  process.env['NODE_ENV'] || 'development';
const prod = nodeEnv === 'production';
const BASE_URL = prod ? 'http://127.0.0.1:4200' : 'http://localhost:4200';

export default defineConfig({
  e2e: {
    ...nxE2EPreset(__filename, {
      cypressDir: 'cypress',
      bundler: 'vite',
      webServerCommands: {
        default: prod ? proxyCommand : 'nx run frontend:serve',
        production: prod ? proxyCommand : 'nx run frontend:serve:production',
      },
      ciWebServerCommand: prod ? proxyCommand : 'nx run frontend:serve',
    }),
    video: false,
    defaultCommandTimeout: 10000,
    specPattern: 'cypress/**/*.cy.{js,jsx,ts,tsx}',
    baseUrl: BASE_URL,
    env: {
      USERNAME: process.env['USERNAME'] || 'bossmann',
      PASSWORD: process.env['PASSWORD'] || 'admin12345',
      NODE_ENV: process.env['NODE_ENV'] || 'production',
      BASE_URL: BASE_URL,
    },
  },
});
