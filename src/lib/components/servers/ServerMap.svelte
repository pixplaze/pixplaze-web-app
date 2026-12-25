<script>
  import Art from "#components/arts/Art.svelte";

  /**
   * Веб-карта сервера. address — адрес карты `host:port`;
   * fullscreen — на весь экран без хедера, иначе высоту задаёт родитель.
   */
  const {address, fullscreen = true} = $props();

  let loading = $state(true);
</script>

<div class="server-map" class:fullscreen>
  {#if loading}
    <Art name="art-sheep-loading" width="256px" height="256px" contain fill><p>Загрузка...</p></Art>
  {/if}
  <iframe src={`${location.protocol}//${address}`}
          title="Server Map" onload={() => {loading = false}}>
  </iframe>
</div>

<style>
  .server-map {
    box-sizing: border-box;

    width: 100%;
    height: 100%;
  }

  .server-map.fullscreen {
    height: var(--ui-page-height);
  }

  iframe {
    display: block;

    width: 100%;
    height: 100%;

    border: none;
  }

  p {
    font-family: var(--ui-font-headline), sans-serif;
  }
</style>
