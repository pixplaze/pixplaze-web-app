import {browser} from '$app/env';
import {app} from '#scripts/app.svelte.js';
import {read, write} from '#util/localStorage.util.js';

const SHOW_SUGGESTION_AGAIN_KEY = 'pwa.showInstallSuggestionAgain';
const SHOW_SUGGESTION_TIMEOUT = 5000;

export function isAutoInstallSupported() {
  return  browser && 'onbeforeinstallprompt' in window;
}

export class InstallAppPopover {
  #installEvent = $state(null);
  #show = $state(false);
  #showLater = $state(false);

  hideLater = $derived(!this.#showLater);

  constructor() {
    if (!browser) return;

    this.#showLater = read(SHOW_SUGGESTION_AGAIN_KEY, true);

    if (app.isInstalled) {
      return;
    }

    const isInstallationSupported = isAutoInstallSupported();
    console.log('[APP] installation supported:', isInstallationSupported);

    if (isInstallationSupported) {
      window.addEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
      window.addEventListener('appinstalled', this.handleAppInstalled);
    } else {
      this.startTimer();
    }

    $effect.root(() => {
      return () => {
        if (isInstallationSupported) {
          window.removeEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt);
          window.removeEventListener('appinstalled', this.handleAppInstalled);
        }
      };
    });
  }

  startTimer() {
    setTimeout(() => this.#show = true, SHOW_SUGGESTION_TIMEOUT);
  }

  get show() {
    return !app.isInstalled && this.#showLater && this.#show;
  }

  handleBeforeInstallPrompt = (e) => {
    e.preventDefault();
    this.#installEvent = e;
    this.startTimer();
  };

  handleAppInstalled = () => {
    // TODO: благодарить пользователя за установку, при положительном ответе
    //  и объяснить, почему нужно установить приложение, при отрицательном
    // Очищаем состояние, когда приложение успешно установлено
    this.#installEvent = null;
    this.#show = false;
  };

  async install() {
    if (!this.#installEvent) return;

    // Показываем системное окно установки поверх нашего приложения
    this.#installEvent.prompt();

    // Ждем ответа пользователя (установил или отклонил)
    const { outcome } = await this.#installEvent.userChoice;
    console.log(`[APP] installation suggestion answer: ${outcome}`);

    // В любом случае очищаем prompt, так как его нельзя использовать повторно
    this.#installEvent = null;
    this.#show = false;
    this.#showLater = !this.hideLater;
  }

  later() {
    this.#show = false;
    this.#showLater = !this.hideLater;
    write(SHOW_SUGGESTION_AGAIN_KEY, this.#showLater);
  }
}

// Created as singleton, because it needs to be registered before the component is mounted.
// The browser might have dispatched installation event before page had fully loaded
export default new InstallAppPopover();