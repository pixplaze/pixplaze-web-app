import { browser } from '$app/env';
import { app } from '#scripts/app.svelte.js';
import { read, write } from '#util/localStorage.util.js';

const SHOW_SUGGESTION_AGAIN_KEY = 'pwa.showInstallSuggestionAgain';
const SHOW_SUGGESTION_TIMEOUT = 5000;

export function isAutoInstallSupported() {
  return browser && 'onbeforeinstallprompt' in window;
}

export class InstallAppPopover {
  #installEvent = $state(null);
  #showLater = $state(read(SHOW_SUGGESTION_AGAIN_KEY, true));

  #timerLeft = $state(false);
  #timerId = null;

  hideLater = $derived(!this.#showLater);
  show = $derived(
      !app.isInstalled &&
      this.#showLater &&
      this.#timerLeft &&
      (!isAutoInstallSupported() || this.#installEvent !== null)
  );

  constructor() {
    if (!browser || app.isInstalled) return;

    if (isAutoInstallSupported()) {
      // Вешаем слушатели сразу при создании инстанса, чтобы не пропустить ранний beforeinstallprompt
      window.addEventListener('beforeinstallprompt', this.#handleBeforeInstallPrompt);
      window.addEventListener('appinstalled', this.#handleAppInstalled);
    } else {
      // Для Safari / iOS (где нет beforeinstallprompt) запускаем таймер сразу
      this.#startTimer();
    }
  }

  #startTimer() {
    clearTimeout(this.#timerId);
    this.#timerId = setTimeout(() => {
      this.#timerLeft = true;
    }, SHOW_SUGGESTION_TIMEOUT);
  }

  #handleBeforeInstallPrompt = (e) => {
    e.preventDefault();
    this.#installEvent = e;
    this.#startTimer();
  };

  #handleAppInstalled = () => {
    this.#cleanup();
  };

  #cleanup() {
    clearTimeout(this.#timerId);
    this.#installEvent = null;
    this.#timerLeft = false;
    window.removeEventListener('beforeinstallprompt', this.#handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', this.#handleAppInstalled);
  }

  async install() {
    if (!this.#installEvent) return;

    this.#installEvent.prompt();
    const { outcome } = await this.#installEvent.userChoice;
    console.log(`[APP] installation suggestion answer: ${outcome}`);

    // Очищаем одноразовый prompt и прячем поповер до следующей сессии/события
    this.#installEvent = null;
    this.#timerLeft = false;
  }

  later() {
    this.#timerLeft = false;
    this.#showLater = !this.hideLater;
    write(SHOW_SUGGESTION_AGAIN_KEY, this.#showLater);
  }
}

// Инициализируется сразу при импорте, чтобы успеть поймать ранний beforeinstallprompt
export default new InstallAppPopover();
