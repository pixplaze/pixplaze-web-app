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

    :global {
      .actions {
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        gap: 10px;
      }

      .deny {
        display: flex;
        gap: 10px;
        color: var(--color-text-secondary);
        flex-wrap: wrap;
        flex: 1 0 auto;

        > :first-child {
          flex: 1 1 0;
          min-width: 100px;
        }

        > :last-child {
          flex: 1 0 100px;
        }
      }
    }
  }
</style>