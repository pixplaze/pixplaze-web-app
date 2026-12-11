import {auth} from '#scripts/auth.svelte.js';
import {GRANT_LINKED_TO_ANOTHER_PROFILE, oauthApi} from '#api/oauth.api.js';
import {appNotifications} from '#scripts/appNotifications.svelte.js';
import {source} from '#util/authority.util.js';
import {plain} from '#util/minecraft.util.js';
import {yesNo} from '#util/lang.util.js';

const deviceOf = (code) => {
  if (!code) return 'Unknown';

  const src = source.of(code);

  if (src === source.MINECRAFT_AUTHORIZED_DEVICE) {
    return 'Minecraft';
  }

  if (src === source.APPLICATION_AUTHORIZED_DEVICE) {
    return 'Pixplaze Application';
  }

  return 'Unknown';
}

/**
 * Device-Consent-Flow (DCF) — подтверждающая сторона device-flow (RFC 8628, §5.3–5.4):
 * загружает, что подтверждает пользователь, и отправляет его решение. Экземпляр — на
 * компонент DeviceConsent. AAD-токен в grant-запросы подставляет api-клиент.
 */
export class DeviceConsentFlow {
  info = $state(null);     // DeviceAuthorizationInfo — что подтверждаем (панель согласия)
  loading = $state(false);    // запрос в полёте (загрузка this.info / отправка решения)
  done = $state(null);     // 'approved' | 'denied' | null — итог
  failed = $state(false);  // ошибка последнего действия
  linkedToAnotherProfile = $state(false); // игрок привязан к другому профилю — подтвердить нельзя
  
  #userCode;
  
  #details = $derived(this.info?.details ?? {});
  #rows = $derived([
    ['Игрок',this.#details.username],
    ['Сервер',this.#details.name ?? this.#details.server],
    // IP, с которого пришёл запрос: если он не ваш — запрос прислал чужой сервер
    ['IP запроса',this.#details.requesterIp],
    ['Хост',this.#details.host],
    ['Владелец',this.#details.owner],
    ['MOTD', plain(this.#details.motd)],
    ['Ядро',this.#details.core],
    ['Лицензия', yesNo(this.#details.isLicense)],
    ['Игроки',this.#details.players],
    ['Операторы',this.#details.operators?.length ? this.#details.operators.join(', ') : undefined],
    ['UUID',this.#details.uuid],
    ['IP игрока',this.#details.ipAddress],
    ['Оператор', yesNo(this.#details.isOperator)],
    ['Зоны', this.info?.targets?.length ? this.info.targets.join(', ') : undefined],
    ['Права', this.info?.permissions?.length ? this.info.permissions.join(', ') : undefined],
    ['Источник', deviceOf(this.info?.source)]
  ].filter(([, value]) => {
    console.log(value);
    return value !== undefined && value !== null && value !== '';
  }));

  constructor(userCode) {
    this.#userCode = userCode;
    // this.info = mockDetails('player');
    // console.log('details:', this.details);
  }

  /** Загрузить, что подтверждаем. No-op без кода/без авторизации или если уже загружено. */
  async resolve() {
    if (!this.#userCode || !auth.isAuthenticated || this.info || this.done) {
      return;
    }

    this.loading = true;
    this.failed = false;
    try {
      // USER можно было бы аппрувить автоматически — сейчас всегда показываем панель.
      this.info = await oauthApi.grantInfo(this.#userCode);
    } catch (error) {
      this.failed = true;
      console.error('Device-flow resolve failed:', error);
    } finally {
      this.loading = false;
    }
  }
  
  async allow() {
    await this.decide(true);
  }
  
  async deny() {
    await this.decide(false);
  }

  get details() {
    return this.#details;
  }

  get rows() {
    return this.#rows;
  }

  get isDecided() {
    return this.done !== null;
  }

  /** Решение пользователя из панели согласия: ALLOW/DENY. */
  async decide(allow) {
    this.loading = true;
    this.failed = false;
    appNotifications.info('Отправляем решение...');
    try {
      await oauthApi.grantDecision(allow ? 'ALLOW' : 'DENY', this.#userCode);
      this.done = allow ? 'approved' : 'denied';
      
      if (!allow) {
        appNotifications.warning('Доступ запрещён.');
        return;
      }

      if (this.info?.type === 'MINECRAFT_PLAYER') {
        appNotifications.info('Игрок авторизован — вернитесь в игру.');
        return;
      }
      
      if (this.info?.type === 'MINECRAFT_SERVER') {
        appNotifications.info('Сервер авторизован — вернитесь в игру.');
        return;
      }
      
      appNotifications.info('Устройство авторизовано — вернитесь к устройству.');
    } catch (error) {
      this.failed = true;
      
      if (error.message === GRANT_LINKED_TO_ANOTHER_PROFILE) {
        appNotifications.error('Этот игрок привязан к другому профилю: авторизовать вход может только он.');
        return;
      }
      
      appNotifications.error('Не удалось отправить решение. Попробуйте снова.');
      console.error(error);
    } finally {
      this.loading = false;
      this.info = null;
    }
  }
}
