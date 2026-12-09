<script>
  import ActionPopover from '#ui/overlays/ActionPopover.svelte';
  import Button from '#ui/buttons/Button.svelte';
  import ImagePlaceholder from '#ui/placeholders/ImagePlaceholder.svelte';
  import ItemList from '#ui/lists/ItemList.svelte';
  import ItemListRow from '#ui/lists/ItemListRow.svelte';
  import {page} from "$app/state";
  import self from '#lib/components/DeviceConsentPopover.svelte.js'
  import {onMount} from 'svelte';

  let {
    userCode = $bindable()
  } = $props();

  const type = $derived(self.info?.type);

  onMount(() => {
    userCode = page.url.searchParams.get('userCode');
    self.start(userCode)
  })

</script>

{#if self.isFlowStarted}
  <ActionPopover classes="device-consent-popover">
    {#if type === 'MINECRAFT_PLAYER'}
      <p>Подтверждение игрока</p>
    {:else if type === 'MINECRAFT_SERVER'}
      <p>Подтверждение сервера</p>
    {:else}
      <p>Подтверждение входа</p>
    {/if}
    <div class="device-subject">
      <ImagePlaceholder image={self.icon} placeholder="head" classes="device-image"/>

      <ItemList classes="device-details">
        {#each self.rows as [label, value] (label)}
          <ItemListRow classes="device-detail">
            <p>{label}</p>
            <p>{value}</p>
          </ItemListRow>
        {/each}

      </ItemList>
    </div>

    {#if !self.isDecided}
      <div class="device-actions content-line">
        <Button onclick={() => self.allow()} disabled={self.isLoading}>Разрешить</Button>
        <Button onclick={() => self.deny()} disabled={self.isLoading} classes="deny">Запретить</Button>
      </div>
    {/if}
  </ActionPopover>
{/if}
<style>
  :global(.device-consent-popover) {
    >* {
      margin-bottom: var(--ui-spacing);
    }
    >*:last-child {
      margin-bottom: 0;
    }
  }

  .device-subject {
    display: flex;
    flex-direction: column;
    gap: var(--ui-spacing);
    align-items: flex-start;

    :global(.device-image) {
      width: calc(2 * var(--ui-size-block));
      height: calc(2 * var(--ui-size-block));
      flex: 0 0 auto;
      object-fit: contain;
      border: var(--ui-size-border) solid var(--color-ui-border);

      color: var(--color-ui-shadow);
    }

    /* Голова скина Minecraft — пиксель-арт, без сглаживания при масштабировании. */
    :global(.device-image.pixelated) {
      image-rendering: pixelated;
    }

    :global(.device-details) {
      flex: 1 1 auto;
      min-width: 0;
      width: 100%;
      margin: 0;

      border-left: 0!important;
      border-right: 0!important;

      overflow-y: auto;
      height: calc(4 * var(--ui-size-block));
      overscroll-behavior-y: contain;
      scrollbar-color: #888 transparent;

      &::-webkit-scrollbar {
        display: none; /* Chrome, Safari, Opera, новые Edge */
        background-color: transparent;
      }

      &::-webkit-scrollbar-track {
        background: transparent;
      }
    }

    :global(.device-detail) {
      display: flex;
      gap: var(--ui-spacing);
      justify-content: space-between;
      color: var(--color-text-secondary);
      padding-left: 10px!important;
      padding-right: 10px!important;
    }
  }

  .device-actions {
    display: flex;
    gap: var(--ui-spacing);
  }

  p {
    font-family: var(--ui-font-headline), sans-serif;
    line-height: 1.4;
    color: var(--color-text-secondary);
  }
</style>