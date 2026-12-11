import {profilesApi} from '#api/profiles.api.js';
import {friends} from '#scripts/friends.svelte.js';
import {auth} from '#scripts/auth.svelte.js';
import {appNotifications} from '#scripts/appNotifications.svelte.js';

/**
 * Персонажи профиля: серверы каждого с признаком основного, кто сейчас в сети и где.
 * Основной игрок — от его имени профиль работает с консолью и чатом сервера.
 */
export class ProfilePlayers {
  players = $state([]);
  loading = $state(false);
  failed = $state(false);

  #profileId;

  constructor(profileId) {
    this.#profileId = profileId;
  }

  /** Свой онлайн: игроки в сети и серверы, на которых они сейчас; null — ещё не загружен. */
  get online() {
    return friends.self;
  }

  /** Игрок профиля в сети по uuid; undefined — не в сети. */
  playerOnline(uuid) {
    return friends.playerOnline(uuid);
  }

  async load() {
    this.loading = true;
    this.failed = false;
    try {
      const [players] = await Promise.all([
        profilesApi.fetchPlayers(this.#profileId),
        friends.loadOnline(this.#profileId)
      ]);
      this.players = players;
    } catch {
      this.failed = true;
    } finally {
      this.loading = false;
    }
  }

  async setPrimary(uuid, serverId) {
    try {
      await profilesApi.setPrimaryPlayer(this.#profileId, uuid, serverId);
      await this.load();
    } catch (error) {
      appNotifications.error(`Не удалось сменить основного игрока: ${error.message}`);
    }
  }

  async unlink(player) {
    try {
      await profilesApi.unlinkPlayer(this.#profileId, player.uuid);
      appNotifications.info(`Игрок ${player.username} отвязан`);
      await this.load();
      // Права на серверах игрока изменились — подсказка с правами придёт с новым токеном
      await auth.refresh();
    } catch (error) {
      appNotifications.error(`Не удалось отвязать игрока: ${error.message}`);
    }
  }
}
