<!--<svelte:head>-->
<!--  <script>-->
<!--    document.addEventListener('DOMContentLoaded', () => {-->
<!--      document.getElementById('retry-button')-->
<!--              ?.addEventListener('click', () => {-->
<!--                window.location.reload();-->
<!--              });-->
<!--    });-->
<!--  </script>-->
<!--</svelte:head>-->

<script>
  import ButtonIcon from "#ui/buttons/ButtonIcon.svelte";

  function retry() {
    const returnTo = new URLSearchParams(location.search).get('returnTo');

    if (!returnTo) {
      location.assign('/');
      return;
    }

    // Не позволяем перенаправлять пользователя на чужой домен.
    const target = new URL(returnTo, location.origin);

    if (target.origin !== location.origin) {
      location.assign('/');
      return;
    }

    location.assign(target.href);
  }
</script>

<section class="art-container">
  <img src="/arts/anim-art-nitwit-villager.svg" alt="" style="
      shape-rendering: crispedges;
      transform-origin: top;
      min-width: 512px;
      min-height: 320px;">
  <h1>Нет подключения к интернету</h1>
  <ButtonIcon id="retry-button"
              title="Обновить"
              icon="reload"
              onclick={() => retry()}
  >Повторить</ButtonIcon>
</section>

<style>
  section {
    box-sizing: border-box;
    text-align: center;
  }

  h1 {
    padding-bottom: var(--ui-padding);
  }

  .art-container {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: hidden;
  }

  p { color: var(--color-ui-shadow); }
</style>