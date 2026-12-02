<script>
  import {onMount} from 'svelte';
  import {disablePushNotifications, enablePushNotifications, getPushUiState} from '#scripts/push.pwa.js';
  import Delimiter from "#ui/Delimiter.svelte";
  import Button from "#ui/buttons/Button.svelte";

  let state = $state({ kind: 'checking' });
  let busy = $state(false);
  let message = $state('');
  let isError = $state(false);

  async function refresh() {
    state = await getPushUiState();
  }

  async function enable() {
    busy = true;
    message = '';
    isError = false;

    try {
      await enablePushNotifications();
      message = 'Подписка на уведомления сохранена.';
      await refresh();
    } catch (error) {
      isError = true;
      message = error instanceof Error ? error.message : 'Не удалось включить уведомления.';
      await refresh();
    } finally {
      busy = false;
    }
  }

  async function disable() {
    busy = true;
    message = '';
    isError = false;

    try {
      await disablePushNotifications();
      message = 'Подписка отключена.';
      await refresh();
    } catch (error) {
      isError = true;
      message = error instanceof Error ? error.message : 'Не удалось отключить уведомления.';
    } finally {
      busy = false;
    }
  }

  onMount(() => {
    void refresh();
  });
</script>

<section class="push-settings" aria-labelledby="push-settings-title">
  <Delimiter value="уведомления"/>

  {#if state.kind === 'checking'}
    <p>Проверяем поддержку уведомлений…</p>
  {:else if state.kind === 'disabled'}
    <p>Push-уведомления подготовлены, но пока отключены в конфигурации приложения. Остальная функциональность PWA работает.</p>
  {:else if state.kind === 'misconfigured'}
    <p>{state.reason}</p>
  {:else if state.kind === 'unsupported'}
    <p>{state.reason}</p>
  {:else if state.kind === 'install-required'}
    <p>{state.reason}</p>
  {:else if state.kind === 'permission-denied'}
    <p>Разрешение запрещено. Измените его в настройках уведомлений браузера или устройства.</p>
  {:else if state.kind === 'subscribed'}
    <p>В этом браузере уже есть push-подписка. Можно повторно синхронизировать её с аккаунтом.</p>
    <div class="actions">
      <Button onclick={enable} disabled={busy}>
        {busy ? 'Подождите…' : 'Синхронизировать подписку'}
      </Button>
      <Button onclick={disable} disabled={busy}>
        Отключить
      </Button>
    </div>
  {:else}
    <p>Разрешите уведомления, чтобы получать важные события, даже когда приложение закрыто.</p>
    <Button title="Включить уведомления"
            onclick={() => enable()}
            disabled={busy}
    >{busy ? 'Подождите…' : 'Включить уведомления'}</Button>
  {/if}

  {#if message}
    <p role="status" aria-live="polite" class:error={isError}>{message}</p>
  {/if}
</section>

<style>
  .push-settings {
    display: grid;
    gap: 0.75rem;
  }

  .push-settings h2,
  .push-settings p {
    margin: 0;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .error {
    color: #b42318;
  }
</style>
