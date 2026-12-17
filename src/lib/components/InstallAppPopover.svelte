<script>
  import Button from '#ui/buttons/Button.svelte';
  import ButtonIcon from '#ui/buttons/ButtonIcon.svelte';
  import Checkbox from '#ui/inputs/Checkbox.svelte';
  import Icon from '#ui/Icon.svelte';
  import ActionPopover from '#ui/overlays/ActionPopover.svelte';
  import self, {isAutoInstallSupported} from '#components/InstallAppPopover.svelte.js';

</script>

{#if self.show}
  <ActionPopover classes="pwa-install-banner">
    <p>Установите приложение Pixplaze!</p>
    {#if !isAutoInstallSupported()}
      <p>Ваш браузер или устройство не поддерживают автоматическую установку.</p>
      <ol>
        <li>
          Нажмите кнопку <strong>«Ещё»</strong>
          <Icon icon="more"/>
        </li>
        <li>
          Нажмите кнопку <strong>«Поделиться»</strong>
          <Icon icon="share"/>
          на нижней панели браузера.
        </li>
        <li>
          Выберите <strong>«На экран "Домой"»</strong>
          <Icon icon="plus"/>
        </li>
      </ol>
      <div class="deny">
        <Button onclick={() => self.later()}>Позже</Button>
        <Checkbox id="pwa-install-hide"
                  bind:checked={self.hideLater}
        >Не показывать
        </Checkbox>
      </div>
    {:else}
      <div class="actions">
        <ButtonIcon icon="install"
                    onclick={() => self.install()}
        >Установить
        </ButtonIcon>
        <div class="deny">
          <Button onclick={() => self.later()}>Позже</Button>
          <Checkbox id="pwa-install-hide-later"
                    bind:checked={self.hideLater}
          >Не показывать
          </Checkbox>
        </div>
      </div>
    {/if}
  </ActionPopover>
{/if}

<style>
  :global(.pwa-install-banner) {
    font-family: var(--ui-font-headline), sans-serif;

    > * {
      padding-bottom: var(--ui-spacing);
    }

    > *:last-child {
      padding-bottom: 0;
    }

    p {
      font-family: var(--ui-font-headline), sans-serif;
      line-height: 1.4;
      color: var(--color-text-secondary);
    }

    ol {
      padding-left: 20px;
      list-style: decimal;
      color: var(--color-text-secondary);
    }

    li {
      padding-left: var(--ui-padding);
    }
  }
</style>
