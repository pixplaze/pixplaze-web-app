<script>
  import {onMount} from 'svelte';
  import {
    pushNotifications,
    PushNotificationsState, PushNotificationsStateMessages
  } from '#scripts/pushNotifications.svelte.js';
  import Delimiter from "#ui/Delimiter.svelte";
  import ButtonIcon from "#ui/buttons/ButtonIcon.svelte";

  let state = $state({ kind: PushNotificationsState.CHECKING });
  let busy = $state(false);
  let message = $derived(PushNotificationsStateMessages[pushNotifications.state]);
  let isError = $state(false);

  async function enable() {
    busy = true;
    isError = false;

    try {
      await pushNotifications.enable();
    } catch (error) {
      isError = true;
    } finally {
      busy = false;
    }
  }

  async function disable() {
    busy = true;
    isError = false;

    try {
      await pushNotifications.disable();
    } catch (error) {
      isError = true;
    } finally {
      busy = false;
    }
  }
</script>

<section class="push-settings" aria-labelledby="push-settings-title">
  <Delimiter value="уведомления"/>
  {#if pushNotifications.isEnabled}
    <p>В этом браузере уже есть push-подписка. Можно повторно синхронизировать её с аккаунтом.</p>
    <div class="actions">
      <ButtonIcon onclick={enable} disabled={busy} icon="update">
        {busy ? 'Подождите…' : 'Синхронизировать'}
      </ButtonIcon>
      <ButtonIcon onclick={disable} disabled={busy} icon="notification-disable">
        Отключить
      </ButtonIcon>
    </div>
  {:else}
    <p>Разрешите уведомления, чтобы получать важные события, даже когда приложение закрыто.</p>
    <ButtonIcon title="Включить уведомления" onclick={enable} disabled={busy} icon="notification-enable">
      {busy ? 'Подождите...' : 'Включить'}
    </ButtonIcon>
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
