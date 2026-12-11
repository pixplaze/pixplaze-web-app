<script>
  import {appNotifications} from "#scripts/appNotifications.svelte.js";
  import Notice from "#ui/Notice.svelte";
  import FavoriteServerMenu from "#components/servers/FavoriteServerMenu.svelte";

  const {
    children
  } = $props();
</script>

<div class="activity-bar">
  <FavoriteServerMenu/>
  {@render children()}
  <Notice notices={appNotifications.items}
          onClose={(id) => appNotifications.close(id)}
          classes="shadowed"/>
</div>

<style>
  .activity-bar {
    display: flex;
    flex-direction: inherit;
    gap: calc(var(--ui-spacing) / 2);
  }

  .activity-bar > :global(*) {
    margin-left: calc(var(--ui-spacing) / 2);
    margin-right: calc(var(--ui-spacing) / 2);
  }

  .activity-bar> :global(*):first-child {
    margin: 0;
  }
</style>