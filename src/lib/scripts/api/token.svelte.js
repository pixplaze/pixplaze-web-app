import { browser } from '$app/environment';
import { createSubscriber } from 'svelte/reactivity';
import {read, remove, write} from "#util/localStorage.util.js";

const ACCESS_TOKEN_KEY = 'accessToken';

/**
 * Хранилище access-токена: состояние + localStorage + синхронизация вкладок.
 */
class Token {
  #value = $state(browser ? localStorage.getItem(ACCESS_TOKEN_KEY) || '' : '');

  #subscribeStorage = createSubscriber((update) => {
    if (!browser) return;

    const onTokenUpdated = (event) => {
      if (event.key === ACCESS_TOKEN_KEY || event.key === null) {
        this.#value = event.newValue || '';
        update();
      }
    };

    window.addEventListener('storage', onTokenUpdated);
    return () => window.removeEventListener('storage', onTokenUpdated);
  });

  /**
   * Токен прямо из localStorage, без ожидания события `storage`: другая вкладка могла только что
   * его обновить. Нужен, чтобы не повторять refresh, который она уже сделала.
   */
  get stored() {
    return read(ACCESS_TOKEN_KEY, '');
  }

  /** Текущий токен или '' (реактивно). */
  get value() {
    this.#subscribeStorage();
    return this.#value;
  }

  set(accessToken) {
    if (!browser) return;
    write(ACCESS_TOKEN_KEY, accessToken);
    this.#value = accessToken;
  }

  clear() {
    if (!browser) return;
    remove(ACCESS_TOKEN_KEY);
    this.#value = '';
  }
}

export const token = new Token();
