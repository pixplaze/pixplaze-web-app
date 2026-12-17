<script>
  const {
    name,
    centered = true,
    fill = false,
    contain = false,
    width = null,
    height = null,
    children = null,
    classes = ''
  } = $props();
</script>

<div class="art-container {classes}" class:centered class:fill class:contain>
  <img alt="art" src="/arts/{name}.svg" {width} {height} class="art-image">
  {@render children?.()}
</div>

<style>
  .art-container {
    display: flex;
    flex-direction: column;
    width: min-content;
  }

  .fill {
    width: 100%;
    height: 100%;
  }

  .art-container.contain {
    width: 100%;

    .art-image {
      margin: auto;
    }
  }



  .centered {
    align-items: center;
    justify-content: center;
  }

  .art-image {
    object-fit: contain;
    flex-shrink: 0;
  }
</style>
