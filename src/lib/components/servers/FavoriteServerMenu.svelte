<script>
  import {auth} from "#scripts/auth.svelte.js";
  import {app} from "#scripts/app.svelte.js";
  import FavoriteServerList from "#components/servers/FavoriteServerList.svelte";
</script>

<div class="favorite-servers-menu debug">
  {#if auth.isAuthenticated}
    <div class="favorite-servers" class:expanded={app.isFavoritesExpanded}>
      <FavoriteServerList expanded={app.isFavoritesExpanded}/>
    </div>
  {/if}
</div>

<style>
  .favorite-servers-menu {
    overflow: hidden;
    max-height: calc(10 * var(--ui-size-block));

    padding: 0 0 var(--ui-size-shadow);
    margin: 0 0 calc(-1 * var(--ui-size-shadow));
  }

  .favorite-servers {
    width: 100%;
    max-height: calc(10 * var(--ui-size-block));

    overflow-y: auto;
    background-color: var(--color-ui-secondary);
    box-shadow: 0 var(--ui-size-shadow) 0 0 var(--color-ui-shadow);

    will-change: transform;
  }

  .favorite-servers {
    display: none;
  }

  .favorite-servers.expanded {
    animation: favorite-servers-animation .2s;
    display: block;
  }

  @keyframes favorite-servers-animation {
    0% {
      opacity: 0;
      transform: translateY(-100%)
    }
    0% {
      opacity: 0
    }
    100% {
      opacity: 100%;
      transform: translateY(0)
    }
  }

  @media screen and (max-width: 440px) {
    .favorite-servers-menu {
      padding: var(--ui-size-shadow) 0 0;
      margin: calc(-1 * var(--ui-size-shadow)) 0 0;
    }

    .favorite-servers {
      box-shadow: 0 calc(-1 *var(--ui-size-shadow)) 0 0 var(--color-ui-shadow);
    }

    @keyframes favorite-servers-animation {
      0% {opacity: 0; transform: translateY(100%) }
      0% {opacity: 0 }
      100% {opacity: 100%; transform: translateY(0) }
    }
  }
</style>