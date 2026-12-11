import { browser } from '$app/env';
import { untrack } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { token } from '#api/token.svelte.js';
import { favoritesApi } from '#api/favorites.api.js';
import { buildUserFromToken } from '#util/user.mapper.js';
import { appNotifications } from '#scripts/appNotifications.svelte.js';
import { createLatest } from '#util/latest.util.js';

/** Сколько строка ждёт отмены, прежде чем сервер уйдёт из избранного. */
export const UNDO_DELAY = 5000;

/** Паузы повтора первой загрузки: удваивается от первой до последней. */
const RETRY_DELAY_MIN = 1000;
const RETRY_DELAY_MAX = 30000;

/**
 * Избранные серверы текущего пользователя. Загружаются при входе (и смене аккаунта),
 * перечитываются по {@link load}. Пока список не загружен ни разу, неудачная загрузка повторяется
 * (web-api мог перезапускаться: до прогрева он отвечает 503), иначе активный сервер не узнает данных. Удаление из списка отложенное: сервер ждёт {@link UNDO_DELAY},
 * его можно вернуть {@link undo}; запрос уходит по истечении задержки.
 */
class FavoriteServers {
  #servers = $state([]);
  #loading = $state(false);
  /** Список текущего пользователя загружен хотя бы раз. */
  #loaded = $state(false);
  #error = $state(null);
  /** id серверов, ожидающих удаления. */
  #pendingRemove = new SvelteSet();
  #timers = new Map();
  #latest = createLatest();
  #retryTimer = null;
  #retryDelay = RETRY_DELAY_MIN;
  #userId = $derived(buildUserFromToken(token.value)?.id ?? null);

  constructor() {
    if (!browser) {
      return;
    }
    $effect.root(() => {
      // Обновление токена того же пользователя список не перечитывает: следим за id
      $effect(() => {
        const userId = this.#userId;
        untrack(() => this.#onUser(userId));
      });
    });
  }

  /** Избранные серверы, включая ожидающие удаления. */
  get servers() {
    return this.#servers;
  }

  get loading() {
    return this.#loading;
  }

  /** Загружен ли список хотя бы раз (после входа); перечитывание его не сбрасывает. */
  get loaded() {
    return this.#loaded;
  }

  /** Сообщение последней неудачной загрузки или null. */
  get error() {
    return this.#error;
  }

  get empty() {
    return this.loaded && this.servers.length === 0;
  }

  /** В избранном ли сервер; ожидающий удаления — уже нет. */
  has(serverId) {
    return !this.#pendingRemove.has(serverId) && this.#servers.some((s) => s.id === serverId);
  }

  /** Ожидает ли сервер удаления (можно {@link undo}). */
  isPendingRemove(serverId) {
    return this.#pendingRemove.has(serverId);
  }

  async load() {
    clearTimeout(this.#retryTimer);
    const isLatest = this.#latest.next();
    this.#loading = true;
    this.#error = null;
    try {
      const servers = await favoritesApi.fetchMine();
      if (!isLatest()) return;
      this.#servers = servers;
      this.#loaded = true;
      this.#retryDelay = RETRY_DELAY_MIN;
    } catch (e) {
      if (!isLatest()) return;
      this.#error = e.message;
      if (!this.#loaded) this.#retryLater();
    } finally {
      if (isLatest()) this.#loading = false;
    }
  }

  /** Добавить сервер (модель карточки); ожидающий удаления — просто вернуть. */
  async add(server) {
    if (this.isPendingRemove(server.id)) {
      this.undo(server.id);
      return;
    }
    if (this.has(server.id)) return;

    this.#servers = [...this.#servers, server];
    try {
      await favoritesApi.add(server.id);
      appNotifications.info('Сервер ' + server.name + ' добавлен в избранное!')
    } catch {
      this.#drop(server.id);
      appNotifications.error('Не удалось добавить сервер в избранное');
    }
  }

  /** Убрать сервер сразу, без отмены. */
  async remove(serverId) {
    this.undo(serverId);
    const index = this.#servers.findIndex((s) => s.id === serverId);
    if (index < 0) return;

    const server = this.#servers[index];
    this.#drop(serverId);
    try {
      await favoritesApi.remove(serverId);
      appNotifications.info('Сервер ' + server.name + ' убран из избранного')
    } catch {
      // Возвращаем на прежнее место, если перечитанный за это время список его уже не вернул
      if (!this.#servers.some((s) => s.id === serverId)) {
        this.#servers = this.#servers.toSpliced(index, 0, server);
      }
      appNotifications.error('Не удалось убрать сервер из избранного');
    }
  }

  /** Убрать сервер через {@link UNDO_DELAY}; до этого его можно вернуть {@link undo}. */
  removeLater(serverId) {
    if (this.#pendingRemove.has(serverId)) return;
    this.#pendingRemove.add(serverId);
    this.#timers.set(serverId, setTimeout(() => this.remove(serverId), UNDO_DELAY));
  }

  /** Отменить отложенное удаление. */
  undo(serverId) {
    clearTimeout(this.#timers.get(serverId));
    this.#timers.delete(serverId);
    this.#pendingRemove.delete(serverId);
  }

  #drop(serverId) {
    this.#servers = this.#servers.filter((s) => s.id !== serverId);
  }

  #retryLater() {
    this.#retryTimer = setTimeout(() => this.load(), this.#retryDelay);
    this.#retryDelay = Math.min(this.#retryDelay * 2, RETRY_DELAY_MAX);
  }

  #onUser(userId) {
    // Выход или другой аккаунт: отложенные удаления прежнего пользователя не отправляем
    for (const serverId of [...this.#pendingRemove]) this.undo(serverId);
    clearTimeout(this.#retryTimer);
    this.#retryDelay = RETRY_DELAY_MIN;
    this.#latest.invalidate();
    this.#servers = [];
    this.#loaded = false;
    this.#error = null;
    this.#loading = false;
    if (userId) this.load();
  }
}

export const favoriteServers = new FavoriteServers();
