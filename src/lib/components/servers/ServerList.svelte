<script>
  import ServerCard from '#components/servers/ServerCard.svelte';
  import Input from '#ui/inputs/Input.svelte';
  import Art from '#components/arts/Art.svelte';
  import {ServerList} from '#components/servers/ServerList.svelte.js';
  import {auth} from '#scripts/auth.svelte.js';
  import {favoriteServers} from '#scripts/favoriteServers.svelte.js';
  import {onMount} from "svelte";

  /** servers — исходный листинг (SSR `load`), показывается при пустом поиске. */
  const {servers} = $props();

  // svelte-ignore state_referenced_locally
  const serverList = new ServerList(servers);

  onMount(() => {
    serverList.poller.start(5000);
    return () => {
      serverList.poller.stop();
    }
  })
</script>

<section class="server-search lined t">
  <h1>Поиск Minecraft серверов</h1>
  <Input id="servers-search" placeholder="Поиск серверов..." bind:value={serverList.query}/>
</section>
<section class="servers-pane lined t">
  <h1>Список Minecraft серверов</h1>
  {#if serverList.loading}
    <Art name="art-nuhuiach-vodolaz" width="320px" height="164px" centered contain classes="lined"><p class="art-text">Ищем...</p></Art>
  {/if}
  <div class="server-list">
    {#each serverList.servers as server (server.id)}
      <ServerCard {server}
                  favorite={auth.isAuthenticated ? favoriteServers.has(server.id) : null}
                  onFavorite={(server) => favoriteServers.has(server.id) ? favoriteServers.remove(server.id) : favoriteServers.add(server)}/>
    {/each}
  </div>
</section>

<style>
  .server-list {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(350px, 100%), 1fr));
    gap: var(--ui-spacing);
    width: 100%;
  }

  .art-text {
    font-family: var(--ui-font-headline), sans-serif;
    padding-top: var(--ui-spacing);
  }
</style>
