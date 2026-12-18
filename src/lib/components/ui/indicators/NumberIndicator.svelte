<script>
  let {
    value = 0,
    classes = ''
  } = $props();
</script>

{#if value > 0}
  <span class="number-indicator {classes}">
    {value}
  </span>
{/if}

<style>
  .number-indicator {
    display: flex;
    justify-content: center;
    align-items: center;

    min-width: 20px;
    min-height: 20px;
    padding-left: 4px;
    padding-right: 4px;

    font-family: var(--ui-font-headline), sans-serif;
    font-size: 10px;
    color: white;

    background-color: var(--color-red-main);
    border: var(--ui-size-border) solid #FF0000;
  }
</style>