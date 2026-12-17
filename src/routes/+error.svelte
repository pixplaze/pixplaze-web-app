<script>
  import {page} from '$app/state';
  import Art from '#components/arts/Art.svelte';

  console.error(page.error);
  const getMessageByCode = c => {
    if (c === 404) return 'То, что вы пытаетесь найти, унёс Эндермен...';
    if (c >= 500) return 'Кажется, что-то отвалилось...';

    return 'Что-то совсем худо!'
  }
</script>

<section id="error" class="lined">
  {#if page.status === 404}
    <Art name="art-enderman-404" width="224px" height="248px"/>
  {:else if page.status >= 500}
    <Art name="art-alex-500" width="392px" height="168px"/>
  {:else}
    <p>Неизвестная ошибка!</p>
  {/if}
  <div class="desctiption">
    <h1>{page.status}</h1>
    <p>{getMessageByCode(page.status)}</p>
  </div>
</section>

<style>
  #error {
    height: 100%;
    display: flex;
    flex-direction: column;
    text-align: center;
    justify-content: center;
    align-items: center;
  }

  h1 {
    font-size: 64px;
  }

  p {
    padding-top: var(--ui-padding);
    font-family: var(--ui-font-headline), sans-serif;
  }
</style>