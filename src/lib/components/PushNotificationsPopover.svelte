<script>
  import ActionPopover from '#ui/overlays/ActionPopover.svelte';
  import ButtonIcon from '#ui/buttons/ButtonIcon.svelte';
  import Checkbox from '#ui/inputs/Checkbox.svelte';
  import Button from '#ui/buttons/Button.svelte';
  import {untrack} from "svelte";
  import {pushNotifications} from '#scripts/pushNotifications.svelte.js';
  import self from '#lib/components/PushNotificationsPopover.svelte.js'

  $effect(() => {
    if (!self.show) return;
    untrack(() => self.startTimer());
  });
</script>

{#if self.show && self.isTimerLeft}
  <ActionPopover classes="push-notifications-popover">
    <p>Включите уведомления, чтобы узнавать о важных событиях, даже когда приложение закрыто!</p>
    <div class="actions">
      <ButtonIcon title="Включить уведомления"
                  onclick={() => self.allow()}
                  disabled={pushNotifications.isLoading}
                  icon="notification-enable">
        {pushNotifications.isLoading ? 'Подождите...' : 'Включить'}
      </ButtonIcon>

      <div class="deny">
        <Button onclick={() => self.later()}
                disabled={pushNotifications.isLoading}>Позже</Button>
        <Checkbox id="push-notifications-hide-later"
                  bind:checked={self.hideLater}
                  disabled={pushNotifications.isLoading}
        >Не показывать</Checkbox>
      </div>
    </div>
  </ActionPopover>
{/if}
<style>
  :global(.push-notifications-popover) {
    >* {
      margin-bottom: var(--ui-spacing);
    }
    >*:last-child {
      margin-bottom: 0;
    }
  }

  p {
    font-family: var(--ui-font-headline), sans-serif;
    line-height: 1.4;
    color: var(--color-text-secondary);
  }
</style>