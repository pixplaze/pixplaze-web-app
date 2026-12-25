import { browser } from '$app/env';
import { friendsApi } from '#api/friends.api.js';
import { appNotifications } from '#scripts/appNotifications.svelte.js';
import { currentUser } from '#scripts/user.svelte.js';

const INITIAL_COUNT = { incoming: 0, outgoing: 0, mutual: 0 };

function toCount(list) {
  return list.reduce(
      (acc, item) => {
        const key = item.status?.toLowerCase();
        if (key) acc[key] = (acc[key] ?? 0) + 1;
        return acc;
      },
      { ...INITIAL_COUNT }
  );
}

/**
 * Друзья профиля и онлайн: свой и взаимных друзей. Онлайн — один запрос `/friends/online` на всех:
 * панель персонажей и панель друзей стоят на одной странице и берут данные отсюда. Одновременные
 * {@link loadOnline} ждут один запрос. Загружается только в браузере (из `onMount`), поэтому на
 * сервере SSR состояние пустое и между пользователями не делится.
 */
class Friends {
  // Храним данные с привязкой к profileId владельца:
  // при смене аккаунта или логауте $derived мгновенно отдаст пустое состояние без ручного reset()!
  #ownerId = $derived(currentUser.userId);

  #listState = $state({ ownerId: null, items: [] });
  #onlineState = $state({ ownerId: null, user: null, online: [] });
  #countState = $state({ ownerId: null, value: INITIAL_COUNT });

  #pendingOnline = null;
  #pendingCount = null;

  /** @type {{profileId: number, name: string, status: 'MUTUAL'|'OUTGOING'|'INCOMING'}[]} */
  list = $derived(this.#listState.ownerId === this.#ownerId ? this.#listState.items : []);

  /** @type {import('#api/friends.api.js').OnlineProfile | null} */
  user = $derived(this.#onlineState.ownerId === this.#ownerId ? this.#onlineState.user : null);

  /** @type {import('#api/friends.api.js').OnlineProfile[]} */
  online = $derived(this.#onlineState.ownerId === this.#ownerId ? this.#onlineState.online : []);

  // Фильтрация списков через $derived — кешируется и не пересчитывается при каждом вызове геттера
  incoming = $derived(this.list.filter((friend) => friend.status === 'INCOMING'));
  outgoing = $derived(this.list.filter((friend) => friend.status === 'OUTGOING'));

  /** Реактивные счётчики: при первом чтении в UI автоматически подгружают данные с сервера. */
  get count() {
    const ownerId = this.#ownerId;
    if (!ownerId) return INITIAL_COUNT;

    if (this.#countState.ownerId !== ownerId) {
      // Откладываем сетевой запрос на микротик, чтобы не запускать side-effect прямо в фазе рендера
      queueMicrotask(() => this.loadCount(ownerId));
      return INITIAL_COUNT;
    }

    return this.#countState.value;
  }

  /**
   * Загрузить друзей и онлайн профиля заново.
   * @throws {Error} при ошибке запроса — панель показывает её сама
   */
  async load(profileId = this.#ownerId) {
    if (!profileId) return;

    const [list] = await Promise.all([friendsApi.list(), this.loadOnline(profileId)]);
    if (profileId !== this.#ownerId) return;

    this.#listState = { ownerId: profileId, items: list };
    this.#countState = { ownerId: profileId, value: toCount(list) };
  }

  async loadCount(profileId = this.#ownerId) {
    if (!browser || !profileId || this.#countState.ownerId === profileId) return;

    this.#pendingCount ??= friendsApi
        .count()
        .then((res) => {
          if (profileId !== this.#ownerId) return;
          this.#countState = {
            ownerId: profileId,
            value: {
              incoming: res['INCOMING'] ?? 0,
              outgoing: res['OUTGOING'] ?? 0,
              mutual: res['MUTUAL'] ?? 0
            }
          };
        })
        .finally(() => {
          this.#pendingCount = null;
        });

    return this.#pendingCount;
  }

  /**
   * Загрузить онлайн профиля заново.
   * @throws {Error} при ошибке запроса — панель показывает её сама
   */
  loadOnline(profileId = this.#ownerId) {
    if (!profileId) return Promise.resolve();

    if (this.#pendingOnline?.profileId !== profileId) {
      const promise = this.#fetchOnline(profileId).finally(() => {
        if (this.#pendingOnline?.profileId === profileId) {
          this.#pendingOnline = null;
        }
      });
      this.#pendingOnline = { profileId, promise };
    }

    return this.#pendingOnline.promise;
  }

  /** Свой игрок в сети по uuid; undefined — не в сети. */
  playerOnline(uuid) {
    return this.user?.players.find((player) => player.uuid === uuid);
  }

  /** @returns {Promise<boolean>} добавлен ли */
  async add(friend) {
    try {
      await friendsApi.add(friend.profileId);
    } catch (error) {
      appNotifications.error(`Не удалось добавить в друзья: ${error.message}`);
      return false;
    }
    await this.#reload();
    return true;
  }

  async remove(friend) {
    try {
      await friendsApi.remove(friend.profileId);
    } catch (error) {
      appNotifications.error(`Не удалось убрать из друзей: ${error.message}`);
      return;
    }
    await this.#reload();
  }

  async #reload() {
    try {
      await this.load(this.#ownerId);
    } catch (error) {
      appNotifications.error(`Не удалось загрузить друзей: ${error.message}`);
    }
  }

  async #fetchOnline(profileId) {
    const online = await friendsApi.online();
    if (profileId !== this.#ownerId) return;

    this.#onlineState = {
      ownerId: profileId,
      user: online.find((entry) => entry.profileId === profileId) ?? null,
      online: online.filter((entry) => entry.profileId !== profileId)
    };
  }
}

export const friends = new Friends();
