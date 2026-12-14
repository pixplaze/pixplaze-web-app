<script>
  import ButtonIcon from "#ui/buttons/ButtonIcon.svelte";

  const {
    onButtonAside,
    onButtonConsole,
    onButtonMap,
    onButtonSearch,
    onButtonChat,
    onButtonFavorite,
    showFavorite = false
  } = $props();
</script>

<div class="header">
  <ButtonIcon icon="menu"
              classes="transparent"
              onclick={onButtonAside}/>
  <nav>
    <ButtonIcon icon="search"
                classes={"transparent"}
                onclick={onButtonSearch}/>
    <ButtonIcon icon="map"
                classes={"transparent"}
                onclick={onButtonMap}/>
    <ButtonIcon icon="chat"
                classes={"transparent"}
                onclick={onButtonChat}/>
    <ButtonIcon icon="console"
                classes={"transparent"}
                onclick={onButtonConsole}/>
  </nav>
  {#if showFavorite}
    <ButtonIcon icon={"star"}
                classes="transparent"
                onclick={onButtonFavorite}/>
  {:else}
    <!-- Место кнопки сохраняем, чтобы навигация не съезжала при входе и выходе. -->
    <div class="header-placeholder"></div>
  {/if}
</div>

<style>
  .header {
    display: flex;
    justify-content: space-between;
    min-height: var(--ui-size-block);
    background-color: var(--color-ui-primary);
  }

  .header>* {
    flex: 0 0 0;
  }

  nav {
    display: flex;
  }

  .header-placeholder {
    flex: 0 0 var(--ui-size-block);
  }

  @media screen and (max-width: 440px) {
    .header {
      padding-bottom: env(safe-area-inset-bottom, 0);
    }
  }
</style>