import {serversApi} from '#api/servers.api.js';
import {currentUser} from "#scripts/user.svelte.js";

/** Токен считается истёкшим заранее: успеть переподключиться или прислать новый AUTH. */
const EXPIRY_MARGIN_MS = 30_000;

class PluginTokens {
  /** Владелец текущего кеша */
  #ownerId = null;
  /** serverId → {accessToken, expiresAt} */
  #tokens = new Map();
  /** serverId → Promise обмена: одновременные запросы ждут один обмен */
  #pending = new Map();

  /**
   * Действующий токен доступа к плагину сервера: из кеша или новым обменом.
   * @returns {Promise<{accessToken: string, expiresAt: number}>} `expiresAt` — мс epoch
   * @throws {PluginAccessDeniedError} у профиля нет доступа к серверу
   */
  get(serverId) {
    const userId = currentUser.userId;

    if (userId !== this.#ownerId) {
      this.#ownerId = userId;
      this.clear();
    }

    const cachedTokens = this.#tokens.get(serverId);
    if (cachedTokens && cachedTokens.expiresAt - Date.now() > EXPIRY_MARGIN_MS) {
      return Promise.resolve(cachedTokens);
    }

    if (!this.#pending.has(serverId)) {
      const pendingTokens = this.#exchange(serverId, userId)
          .finally(() => this.#pending.delete(serverId));
      this.#pending.set(serverId, pendingTokens);
    }

    return this.#pending.get(serverId);
  }

  /** Плагин отверг токен (401, код 4401) — следующий {@link get} получит новый. */
  invalidate(serverId) {
    this.#tokens.delete(serverId);
  }

  clear() {
    this.#tokens.clear();
    this.#pending.clear();
  }

  /** Сколько мс до момента, когда токен пора менять (за {@link EXPIRY_MARGIN_MS} до истечения). */
  renewIn(entry) {
    return Math.max(entry.expiresAt - Date.now() - EXPIRY_MARGIN_MS, 0);
  }

  async #exchange(serverId, expectedUserId) {
    const { accessToken, expiresIn } = await serversApi.exchangePluginToken(serverId);
    const entry = { accessToken, expiresAt: Date.now() + expiresIn * 1000 };

    if (this.#ownerId === expectedUserId) {
      this.#tokens.set(serverId, entry);
    }

    return entry;
  }
}

export const pluginTokens = new PluginTokens();
