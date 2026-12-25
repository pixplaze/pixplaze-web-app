import { browser } from '$app/env';
import { token } from '#api/token.svelte.js';
import { buildUserFromToken } from '#util/user.mapper.js';
import { profilesApi } from '#api/profiles.api.js';
import { auth } from '#scripts/auth.svelte.js';

class CurrentUser {
  #baseUser = $derived(buildUserFromToken(token.value));
  #profileState = $state({ userId: null, data: null });
  #pendingUserId = null;
  #value = $derived.by(() => {
    const base = this.#baseUser;
    if (!base) return null;

    if (this.#profileState.userId === base.id && this.#profileState.data) {
      return { ...base, ...this.#profileState.data };
    }

    return base;
  });

  userId = $derived(auth.isAuthenticated ? this.#value?.id ?? null : null);
  name = $derived(this.#value?.name || 'Профиль');

  /** Пользователь или null, если не авторизован. */
  get value() {
    const base = this.#baseUser;

    // Если токен валидный, а профиль для этого userId ещё не загружен — запускаем фоновую загрузку
    if (browser && base && this.#profileState.userId !== base.id) {
      queueMicrotask(() => this.#loadProfile(base.id));
    }

    return this.#value;
  }

  /** Принудительно обновить профиль (например, после редактирования настроек в профиле). */
  async refresh() {
    const userId = this.#baseUser?.id;
    if (!userId) return;
    await this.#loadProfile(userId, true);
  }

  async #loadProfile(userId, force = false) {
    if (!force && (this.#profileState.userId === userId || this.#pendingUserId === userId)) {
      return;
    }

    this.#pendingUserId = userId;
    try {
      const { profile, ...extra } = await profilesApi.fetchById(userId);
      // Сохраняем только если за время запроса пользователь не вышел и не сменил аккаунт
      if (this.#baseUser?.id === userId) {
        this.#profileState = {
          userId,
          data: { ...profile, ...extra }
        };
      }
    } catch {
      if (this.#baseUser?.id === userId) {
        this.#profileState = { userId, data: {} };
      }
    } finally {
      if (this.#pendingUserId === userId) {
        this.#pendingUserId = null;
      }
    }
  }
}

export const currentUser = new CurrentUser();
