import {app} from '#scripts/app.svelte.js';
import {notificationsApi} from '#api/notifications.api.js';
import {appNotifications} from '#scripts/appNotifications.svelte.js';
import {browser} from '$app/env';
import {isTimestampExpired, updateTimestamp} from '#util/localStorage.util.js';
import {EffectService} from '#scripts/serviceCoordinator.svelte.js';
import {auth} from "#scripts/auth.svelte.js";
import {untrack} from "svelte";

const DEVICE_ID_KEY = 'app.deviceId';
const LAST_SYNCHRONIZATION_TIME_KEY = 'app.notifications.push.lastSynchronizationTime';

// Публичный enum состояний интерфейса.
export const PushNotificationsState = Object.freeze({
  DISABLED: 'disabled',
  CHECKING: 'checking',
  AVAILABLE: 'available',
  ERROR: 'error',
  MISCONFIGURED: 'misconfigured',
  UNSUPPORTED: 'unsupported',
  INSTALL_REQUIRED: 'install-required',
  PERMISSION_DENIED: 'permission-denied',
  PERMISSION_GRANTED: 'permission-granted',
  PERMISSION_CANCELLED: 'permission-cancelled',
  UNSUBSCRIBED: 'not-subscribed',
  SUBSCRIBED: 'subscribed'
});

export const PushNotificationsStateMessages = {
  [PushNotificationsState.CHECKING]: 'Проверяем поддержку уведомлений...',
  [PushNotificationsState.AVAILABLE]: 'Включите уведомления, чтобы узнавать о новых событиях!',
  [PushNotificationsState.ERROR]: 'Возникла ошибка при включении уведомлений!',
  [PushNotificationsState.MISCONFIGURED]: 'Push уведомления станут доступны после синхронизации...',
  [PushNotificationsState.UNSUPPORTED]: 'Push уведомления недоступны в этом браузере или контексте.',
  [PushNotificationsState.INSTALL_REQUIRED]: 'Для работы уведомлений необходимо установить приложение.',
  [PushNotificationsState.PERMISSION_DENIED]: 'Push уведомления запрещены настройками браузера или устройства.',
  [PushNotificationsState.PERMISSION_GRANTED]: 'Push уведомления разрешены.',
  [PushNotificationsState.PERMISSION_CANCELLED]: 'Диалоговое окно для получения разрешения было закрыто.',
  [PushNotificationsState.SUBSCRIBED]: 'Push уведомления включены!',
  [PushNotificationsState.UNSUBSCRIBED]: 'Push уведомления отключены.'
}

const IS_PUSH_SUPPORTED = browser &&
    window.isSecureContext &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;

export class PushNotifications extends EffectService {
  #state = $state(PushNotificationsState.CHECKING);
  #loading = $state(false);

  init() {
    $effect(() => {
      if (!auth.isAuthenticated) return;

      untrack(() => {
        this.currentState().then(state => {
          this.#state = state;
          return this.synchronize();
        });
      });
    })
  }

  get state() {
    return this.#state;
  }

  get isLoading() {
    return this.#loading;
  }

  get isEnabled() {
    return (this.#state === PushNotificationsState.SUBSCRIBED || this.#state === PushNotificationsState.MISCONFIGURED);
  }

  get isInstallationRequired() {
    return app.isAppleMobile && !app.isInstalled;
  }

  get isAvailable() {
    return IS_PUSH_SUPPORTED &&
        this.isPermissionDefault &&
        !this.isInstallationRequired;
  }

  get isPermissionDenied() {
    return browser && Notification.permission === 'denied';
  }

  get isPermissionGranted() {
    return browser && Notification.permission === 'granted';
  }

  get isPermissionDefault() {
    return browser && Notification.permission === 'default';
  }

  async isSubscribed() {
    if (!browser) return false;
    const registration = await navigator.serviceWorker.getRegistration();
    return !!(await registration?.pushManager.getSubscription());
  }

  base64UrlToArrayBuffer(base64Url) {
    const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
    const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    const bytes = Uint8Array.from(raw, character => character.charCodeAt(0));
    return bytes.buffer;
  }

  async requestPushPermission() {
    let permission = Notification.permission;

    if (this.isPermissionDefault) {
      permission = await Notification.requestPermission();
    }

    if (permission === 'granted') return PushNotificationsState.PERMISSION_GRANTED;
    if (permission === 'denied') return PushNotificationsState.PERMISSION_DENIED;

    return PushNotificationsState.PERMISSION_CANCELLED;
  }

  async currentState() {
    if (!IS_PUSH_SUPPORTED) {
      return PushNotificationsState.UNSUPPORTED;
    }

    if (this.isInstallationRequired) {
      return PushNotificationsState.INSTALL_REQUIRED;
    }

    if (this.isPermissionGranted) {
      if (await this.isSubscribed()) {
        return PushNotificationsState.SUBSCRIBED;
      }
      return PushNotificationsState.MISCONFIGURED;
    }

    if (this.isPermissionDenied) {
      return PushNotificationsState.PERMISSION_DENIED;

    }

    if (this.isPermissionDefault) {
      return PushNotificationsState.AVAILABLE;
    }

    return PushNotificationsState.CHECKING;
  }

  async synchronize() {
    if (!IS_PUSH_SUPPORTED) return;
    if (!this.isPermissionGranted) return;
    if (!isTimestampExpired(LAST_SYNCHRONIZATION_TIME_KEY) || await this.isSubscribed()) return;

    this.subscribe()
      .then(state => {
        if (state === PushNotificationsState.SUBSCRIBED) {
          updateTimestamp(LAST_SYNCHRONIZATION_TIME_KEY);
        }
        this.#state = state;
      })
      .catch(err => {
        appNotifications.error('Возникла неизвестная ошибка при включении уведомлений!');
        console.error(err);
      }).finally(() => {
        this.#loading = false;
      });
  }

  /** Вызывать только в результате действия пользователя.
    * Ручное включение Web Push.
    */
  async enable() {
    if (!IS_PUSH_SUPPORTED) {
      const state = PushNotificationsState.UNSUPPORTED;
      appNotifications.warning(PushNotificationsStateMessages[state]);
      return state;
    }

    if (this.isInstallationRequired) {
      const state = PushNotificationsState.INSTALL_REQUIRED;
      appNotifications.warning(PushNotificationsStateMessages[state]);
      return state;
    }

    this.#loading = true;
    const state = await this.requestPushPermission();

    if (state !== PushNotificationsState.PERMISSION_GRANTED) {
      appNotifications.warning(PushNotificationsStateMessages[state]);
      this.#loading = false;
      return state;
    }

    return this.subscribe()
      .then(state => {
        if (state !== PushNotificationsState.SUBSCRIBED) {
          appNotifications.warning(PushNotificationsStateMessages[state]);
          this.#state = state;
          return;
        }

        this.#state = state;
        appNotifications.info(PushNotificationsStateMessages[state]);
      })
      .catch(err => {
        appNotifications.error('Возникла неизвестная ошибка при включении уведомлений!');
        console.error(err);
      }).finally(() => {
        this.#loading = false;
      });
  }

  /**
   * Отключает подписку на бэкенде и в браузере.
   */
  async disable() {
    if (!IS_PUSH_SUPPORTED) {
      const state = PushNotificationsState.UNSUPPORTED;
      appNotifications.warning(PushNotificationsStateMessages[state]);
      return state;
    }

    try {
      this.#loading = true;
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();

      if (!subscription) {
        const state = PushNotificationsState.MISCONFIGURED;
        appNotifications.warning(PushNotificationsStateMessages[state]);
        return state;
      }

      const deviceId = localStorage.getItem(DEVICE_ID_KEY);
      await notificationsApi.unsubscribe(deviceId);
      await subscription.unsubscribe();

      const state = PushNotificationsState.UNSUBSCRIBED;
      appNotifications.warning(PushNotificationsStateMessages[state]);
      this.#state = state;
      return state;
    } catch (e) {
      console.error(e);
      const state = PushNotificationsState.ERROR;
      appNotifications.error(PushNotificationsStateMessages[state]);
      return state;
    } finally {
      this.#loading = false;
    }
  }

  /** Автоматическая синхронизация существующей подписки. */
  async subscribe() {
    console.log('[PUSH] Subscription synchronization...');
    if (!IS_PUSH_SUPPORTED) {
      return PushNotificationsState.UNSUPPORTED;
    }

    if (this.isPermissionDenied) return PushNotificationsState.PERMISSION_DENIED;

    const registration = await navigator.serviceWorker.ready;
    let localSubscription = await registration.pushManager.getSubscription();

    // Если подписки нет, создаём новую.
    if (!localSubscription) {
      const vapidPublicKey = await notificationsApi.getPublicVapidKey();
      localSubscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.base64UrlToArrayBuffer(vapidPublicKey)
      });
    }

    const json = localSubscription.toJSON();
    if (!json.keys?.p256dh || !json.keys?.auth) {
      console.error('Invalid local subscription! Got:', json);
      return PushNotificationsState.ERROR;
    }

    let deviceId = null;
    try {
      deviceId = localStorage.getItem(DEVICE_ID_KEY);
    } catch {}

    const subscriptionRequest = {
      deviceId,
      endpoint: localSubscription.endpoint,
      keys: {
        p256dh: json.keys.p256dh,
        auth: json.keys.auth
      }
    };

    let remoteSubscription = null;
    try {
      remoteSubscription = await notificationsApi.subscribe(subscriptionRequest);
    } catch (e) {
      console.error('Failed to fetch remote subscription:', e);
      return PushNotificationsState.ERROR;
    }

    if (!remoteSubscription?.deviceId) {
      console.error('Invalid remote subscription! Got:', remoteSubscription);
      return PushNotificationsState.ERROR;
    }

    try {
      localStorage.setItem(DEVICE_ID_KEY, remoteSubscription.deviceId);
    } catch {}

    return PushNotificationsState.SUBSCRIBED;
  }
}

export const pushNotifications = new PushNotifications();