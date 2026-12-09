
import {PWA_ENABLED} from '$app/env/public';
import {app} from '#scripts/app.svelte.js';
import {notificationsApi} from '#api/notifications.api.js';

const DEVICE_ID_KEY = 'app.deviceId';

// Публичный enum состояний интерфейса.
export const PushUiStateKind = Object.freeze({
    DISABLED: 'disabled',
    CHECKING: 'checking',
    MISCONFIGURED: 'misconfigured',
    UNSUPPORTED: 'unsupported',
    INSTALL_REQUIRED: 'install-required',
    PERMISSION_DENIED: 'permission-denied',
    NOT_SUBSCRIBED: 'not-subscribed',
    SUBSCRIBED: 'subscribed'
});

export function isPushAvailable() {
    return PWA_ENABLED &&
        typeof window !== 'undefined' &&
        window.isSecureContext &&
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        'Notification' in window &&
        (!app.isAppleMobile || app.isInstalled);
}

function base64UrlToArrayBuffer(base64Url) {
    const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
    const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    const bytes = Uint8Array.from(raw, character => character.charCodeAt(0));
    return bytes.buffer;
}

export async function getPushUiState() {
    const {DISABLED, CHECKING, UNSUPPORTED, INSTALL_REQUIRED,
        PERMISSION_DENIED, NOT_SUBSCRIBED, SUBSCRIBED} = PushUiStateKind;

    if (!isPushAvailable())
        return {kind: DISABLED};

    if (typeof window === 'undefined')
        return {kind: CHECKING};

    if (!window.isSecureContext) {
        return {
            kind: UNSUPPORTED,
            reason: 'Для Push API требуется HTTPS (или localhost при разработке).'
        };
    }

    if (app.isAppleMobile && !app.isInstalled) {
        return {
            kind: INSTALL_REQUIRED,
            reason: 'На iPhone/iPad сначала добавьте сайт на экран «Домой», затем откройте его с иконки.'
        };
    }

    if (!isPushAvailable()) {
        return {
            kind: UNSUPPORTED,
            reason: 'Push API недоступен в этом браузере или контексте.'
        };
    }

    if (Notification.permission === 'denied')
        return {kind: PERMISSION_DENIED};

    try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();

        return subscription ?
            {kind: SUBSCRIBED} :
            {kind: NOT_SUBSCRIBED};
    } catch {
        return {
            kind: UNSUPPORTED,
            reason: 'Не удалось получить регистрацию Service Worker. Перезагрузите страницу и попробуйте снова.'
        };
    }
}

export async function requestPushPermission() {
    if (typeof window === 'undefined' || !('Notification' in window))
        throw new Error('Notification API недоступен.');

    if (Notification.permission === 'denied')
        throw new Error('Уведомления запрещены в настройках браузера или устройства.');

    if (isPushPermitted())
        return true;

    const permission = await Notification.requestPermission();

    if (permission !== 'granted')
        throw new Error('Разрешение на уведомления не предоставлено.');

    return true;
}

export function isPushPermitted() {
    return typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted';
}

/** Вызывать только в результате действия пользователя. */


/** Ручное включение Web Push. */
export async function enablePushNotifications() {
    if (!isPushAvailable())
        throw new Error('Web Push пока отключён в конфигурации приложения.');

    if (typeof window === 'undefined' || !isPushAvailable())
        throw new Error('Push API недоступен в этом браузере или контексте.');

    if (app.isAppleMobile && !app.isInstalled)
        throw new Error('На iPhone/iPad сначала добавьте приложение на экран «Домой» и откройте его оттуда.');

    await requestPushPermission();

    return synchronizePushNotifications();
}

/** Автоматическая синхронизация существующей подписки. */
export async function synchronizePushNotifications() {
    if (!isPushAvailable || !isPushPermitted())
        return null;

    if (!isPushAvailable())
        throw new Error('Push API недоступен в этом браузере или контексте.');

    if (app.isAppleMobile && !app.isInstalled)
        return null;

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    // Если подписки нет, создаём новую.
    if (!subscription) {
        const vapidPublicKey = await notificationsApi.getPublicVapidKey();

        subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: base64UrlToArrayBuffer(vapidPublicKey)
        });
    }

    const json = subscription.toJSON();

    if (!json.keys?.p256dh || !json.keys?.auth)
        throw new Error('Браузер вернул некорректную Push-подписку.');

    let deviceId = null;

    try {
        deviceId = localStorage.getItem(DEVICE_ID_KEY);
    } catch {
        // Локальное хранилище недоступно.
    }

    const actualSubscription = await notificationsApi.subscribe({
        deviceId,
        endpoint: subscription.endpoint,
        keys: {
            p256dh: json.keys.p256dh,
            auth: json.keys.auth
        }
    });

    if (!actualSubscription?.deviceId)
        throw new Error('Бэкенд не вернул актуальный deviceId.');

    try {
        localStorage.setItem(DEVICE_ID_KEY, actualSubscription.deviceId);
    } catch {
        // При следующей синхронизации deviceId восстановится по endpoint.
    }

    return actualSubscription;
}

/**
 * Отключает подписку на бэкенде и в браузере.
 */
export async function disablePushNotifications() {
    if (!isPushAvailable())
        throw new Error('Web Push пока отключён в конфигурации приложения.');

    if (typeof window === 'undefined' || !('serviceWorker' in navigator))
        return;

    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();

    if (!subscription)
        return;

    const deviceId = localStorage.getItem(DEVICE_ID_KEY);

    await notificationsApi.unsubscribe(deviceId);
    await subscription.unsubscribe();

    localStorage.removeItem(DEVICE_ID_KEY);
}
