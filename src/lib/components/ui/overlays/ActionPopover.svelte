<script>
  import {blockDrop} from '#util/animation.js';

  const {
    children,
    classes = '',
    ...rest
  } = $props();
</script>

<div class="popover {classes}"
     in:blockDrop={{ delay: 50, duration: 300 }}>
  {@render children()}
</div>

<style>
  .popover {
    box-sizing: border-box;
    z-index: 3;

    padding: var(--ui-spacing);

    box-shadow: 4px 4px 0 var(--color-ui-shadow);
    background-color: #444444;
    border: var(--ui-size-border) solid #333333;
  }
</style>