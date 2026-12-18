
<script>
  import {onMount} from 'svelte';
  import ButtonIcon from '#ui/buttons/ButtonIcon.svelte';
  import ActionPopover from '#ui/overlays/ActionPopover.svelte';
  import {appUpdater} from "#scripts/appUpdater.svelte.js";

  const reloadText = $derived(appUpdater.isReloading ? 'Подождите...' : 'Обновить');

  onMount(() => {
    const destroy = appUpdater.start();
    return () => {
      destroy();
    };
  });
</script>

{#if appUpdater.isUpdateAvailable}
  <ActionPopover classes="update-banner">
    <span>Доступна новая версия приложения!</span>
    <ButtonIcon icon="reload"
                onclick={appUpdater.applyUpdate}
                disabled={appUpdater.isReloading}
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
