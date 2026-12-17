
<script>
  import { onMount } from 'svelte';
  import { updated } from '$app/state';
  import ButtonIcon from '#ui/buttons/ButtonIcon.svelte';
  import ActionPopover from '#ui/overlays/ActionPopover.svelte';

  let updateAvailable = $state(false);
  let reloading = $state(false);

  let registration = null;
  let checkPromise = null;

  let watchedRegistration = null;
  let updateFoundHandler = null;

  const workerListeners = new Map();

  let waitingForControllerChange = false;
  let activationTimer;

  const reloadText = $derived(reloading ? 'Подождите...' : 'Обновить');
  const show = $derived(updated.current || updateAvailable);

  function syncWaiting() {
    updateAvailable = Boolean(registration?.waiting);
  }

  function trackWorkerState(worker) {
    if (!worker || workerListeners.has(worker)) return;

    const handler = () => {
      if (
          worker.state === 'installed' &&
          navigator.serviceWorker.controller
      ) {
        updateAvailable = true;
      } else if (worker.state === 'redundant') {
        syncWaiting();
      }
    };

    worker.addEventListener('statechange', handler);
    workerListeners.set(worker, handler);
  }

  function watchRegistration(reg) {
    if (!reg || watchedRegistration === reg) return;

    // Если регистрация изменилась, снимаем старый listener.
    if (watchedRegistration && updateFoundHandler) {
      watchedRegistration.removeEventListener(
          'updatefound',
          updateFoundHandler
      );
    }

    watchedRegistration = reg;

    updateFoundHandler = () => {
      trackWorkerState(reg.installing);
    };

    reg.addEventListener('updatefound', updateFoundHandler);

    trackWorkerState(reg.installing);
    syncWaiting();
  }

  function checkForUpdates() {
    if (checkPromise) return checkPromise;

    checkPromise = (async () => {
      try {
        const reg = await navigator.serviceWorker.getRegistration();

        if (!reg) {
          registration = null;
          updateAvailable = false;
          return;
        }

        registration = reg;

        watchRegistration(reg);
        syncWaiting();

        await reg.update();

        syncWaiting();
      } catch (error) {
        console.error('PWA update check failed:', error);
      }
    })().finally(() => {
      checkPromise = null;
    });

    return checkPromise;
  }

  function onControllerChange() {
    if (!waitingForControllerChange) return;

    waitingForControllerChange = false;
    clearTimeout(activationTimer);

    window.location.reload();
  }

  async function applyUpdate() {
    if (reloading) return;

    reloading = true;

    try {
      // Получаем актуальную регистрацию.
      registration = await navigator.serviceWorker.getRegistration();

      if (registration) {
        watchRegistration(registration);
      }

      // Приоритет отдаём ожидающему Service Worker.
      const waiting = registration?.waiting;

      if (waiting) {
        waitingForControllerChange = true;

        waiting.postMessage({ type: 'SKIP_WAITING' });

        // Защита от зависания, если controllerchange не придёт.
        activationTimer = setTimeout(() => {
          if (!waitingForControllerChange) return;

          waitingForControllerChange = false;

          if (waiting.state === 'activated') {
            window.location.reload();
          } else {
            reloading = false;
            syncWaiting();

            console.error('Service Worker activation timed out');
          }
        }, 10000);

        return;
      }

      // Обновление SvelteKit без ожидающего SW.
      if (updated.current) {
        window.location.reload();
        return;
      }

      // Актуального обновления нет.
      reloading = false;
      await checkForUpdates();

    } catch (error) {
      reloading = false;
      waitingForControllerChange = false;

      clearTimeout(activationTimer);

      console.error('PWA update failed:', error);
    }
  }

  onMount(() => {
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker.addEventListener(
        'controllerchange',
        onControllerChange
    );

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates();
      }
    };

    document.addEventListener(
        'visibilitychange',
        handleVisibilityChange
    );

    checkForUpdates();

    return () => {
      document.removeEventListener(
          'visibilitychange',
          handleVisibilityChange
      );

      navigator.serviceWorker.removeEventListener(
          'controllerchange',
          onControllerChange
      );

      if (watchedRegistration && updateFoundHandler) {
        watchedRegistration.removeEventListener(
            'updatefound',
            updateFoundHandler
        );
      }

      for (const [worker, handler] of workerListeners) {
        worker.removeEventListener('statechange', handler);
      }

      workerListeners.clear();

      clearTimeout(activationTimer);
    };
  });
</script>

{#if show}
  <ActionPopover classes="update-banner">
    <span>Доступна новая версия приложения!</span>
    <ButtonIcon icon="reload"
                onclick={applyUpdate}
                disabled={reloading}
    >{reloadText}</ButtonIcon>
  </ActionPopover>
{/if}

<style>
  span {
    display: inline-block;
    font-family: var(--ui-font-headline), sans-serif;
    color: var(--color-text-secondary);
    padding-bottom: var(--ui-spacing);
  }
</style>
