const pending = new Set();
const initialized = new WeakSet();
const cleanups = [];
let started = false;

/**
 * Базовый класс для синглтон-сервисов с реактивными эффектами ($effect).
 * Автоматически регистрирует экземпляр при создании и запускает `init()` внутри `$effect.root`.
 */
export class EffectService {
  constructor() {
    if (typeof window === 'undefined') return;

    queueMicrotask(() => registerService(this));
  }

  /**
   * Переопределяется в наследниках для регистрации `$effect`.
   */
  init() {}
}

export function registerService(service) {
  if (typeof window === 'undefined') {
    return service;
  }

  if (started) {
    initService(service);
  } else {
    pending.add(service);
  }

  return service;
}

/**
 * Запускает все сервисы, созданные до старта приложения.
 * Вызывается один раз в src/hooks.client.js.
 */
export function startServices() {
  if (typeof window === 'undefined' || started) {
    return;
  }

  started = true;

  for (const service of pending) {
    initService(service);
  }

  pending.clear();
}

/**
 * Останавливает все эффекты и сбрасывает состояние координатора (для HMR и тестов).
 */
export function destroyServices() {
  for (const destroy of cleanups) {
    destroy();
  }
  cleanups.length = 0;
  pending.clear();
  started = false;
}

function initService(service) {
  if (!service?.init || initialized.has(service)) {
    return;
  }

  initialized.add(service);
  const destroy = $effect.root(() => {
    service.init();
  });

  cleanups.push(destroy);
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    destroyServices();
  });
}
