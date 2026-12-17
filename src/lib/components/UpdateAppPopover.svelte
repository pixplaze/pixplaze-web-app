<script>
  import {onMount} from 'svelte';
  import {updated} from '$app/state';
  import ButtonIcon from "#ui/buttons/ButtonIcon.svelte";
  import ActionPopover from "#ui/overlays/ActionPopover.svelte";

  let updateAvailable = $state(false);
  let registration = null;
  let reloading = $state(false);
  const reloadText = $derived(reloading? 'Подождите...' : 'Обновить');

  function checkWaitingWorker() {
    if (registration?.waiting) {
      updateAvailable = true;
    }
  }

  function watchRegistration(reg) {
    if (!reg) return;

    // ЛОВУШКА 1: Если воркер УЖЕ скачивается в момент открытия страницы
    if (reg.installing) {
      trackWorkerState(reg.installing);
    }

    // Ждем новые обновления, которые прилетят в будущем
    reg.addEventListener('updatefound', () => {
      trackWorkerState(reg.installing);
    });
  }

  // Выносим отслеживание статуса в отдельную функцию
  function trackWorkerState(worker) {
    if (!worker) return;

    worker.addEventListener('statechange', () => {
      if (
              worker.state === 'installed' &&
              navigator.serviceWorker.controller
      ) {
        updateAvailable = true;
      }
    });
  }

  async function checkForUpdates() {
    if (!('serviceWorker' in navigator)) return;

    try {
      registration = await navigator.serviceWorker.getRegistration();

      if (!registration) return;

      // КРИТИЧЕСКИ ВАЖНО: Вешаем слушатель ДО вызова метода .update()
      watchRegistration(registration);

      checkWaitingWorker();
      await registration.update();
      checkWaitingWorker();
    } catch (error) {
      console.error('PWA update check failed:', error);
    }
  }

  function applyUpdate() {
    reloading = true;
    if (updated.current) {
      // Новая сборка SvelteKit, но необязательно новый SW
      window.location.reload();
      return;
    }

    const waiting = registration?.waiting;

    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  }

  onMount(() => {
    if ('serviceWorker' in navigator) {
      checkForUpdates();

      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => {
          if (reloading) return;
          reloading = true;
          window.location.reload();
        }
      );
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;

      // SvelteKit самостоятельно проверяет updated.current.
      // Здесь дополнительно проверяем Service Worker.
      checkForUpdates();
    };

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );
    };
  });

  let show = $derived(updated.current || updateAvailable);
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
