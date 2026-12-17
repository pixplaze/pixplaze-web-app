import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import {defineConfig, loadEnv} from 'vite';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import {generateSprite} from "./scripts/generate-sprite.js";

// Вывод git-команды или null, если git или .git недоступны.
const git = (args) => {
  try {
    return execSync(`git ${args}`, {stdio: ['ignore', 'pipe', 'ignore']}).toString().trim() || null;
  } catch {
    return null;
  }
};

// Версия сборки для AppVersion.svelte, та же форма, что у GET /info/version в web-api.
const appVersion = {
  commit: git('rev-parse --short HEAD'),
  tag: git('tag --points-at HEAD')?.split('\n')[0] ?? null,
  version: JSON.parse(readFileSync('package.json', 'utf8')).version,
  buildTime: new Date().toISOString()
};

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isPWAEnabled = env.PWA_ENABLED === 'true' || process.env.NODE_ENV === 'production';

  const runSpriteGeneration = () => {
    generateSprite('resources/icons', 'static/icons/sprite.svg', '[generate-sprite] Icons');
    generateSprite('resources/images', 'static/images/sprite.svg', '[generate-sprite] Images', { size: 48 });
  };

  // 2. Выносим хэндлер для вотчера
  const onSvgFilesChange = (file) => {
    if (file.endsWith('.svg') && !file.endsWith('sprite.svg')) {
      console.log(`[generate-sprite] Regenerating sprites due to change in: ${file}`);
      runSpriteGeneration();
    }
  };

  return {
    server: {host: true} /* Making dev application accessible in LAN */,
    define: {__APP_VERSION__: JSON.stringify(appVersion)},
    plugins: [
      {
        name: 'generate-sprite',
        buildStart() {
          console.log('[generate-sprite] Generating SVG sprites...');
          runSpriteGeneration();
        },
        configureServer(server) {
          server.watcher.on('add', onSvgFilesChange);
          server.watcher.on('change', onSvgFilesChange);
        }
      },
      {
        name: 'detect-pwa',
        buildStart() {
          console.log('[PWA] status: ' + (isPWAEnabled ? 'enabled, using serviceWorker...' : 'disabled...'))
        }
      },
      sveltekit({
        adapter: adapter(),
        paths: {
          relative: false
        },
        serviceWorker: {
          register: isPWAEnabled
        }
      })
    ]
  }
});
