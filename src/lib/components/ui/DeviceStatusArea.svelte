<script>
import {app} from "#scripts/app.svelte.js";
</script>

<div class="device-status-area" class:blur={!app.isAsideExpanded && !app.isLowPowerMode}></div>

<style>
  .device-status-area {
    width: 100%;
    height: var(--ui-page-top);

    position: fixed;
    top: 0;
    left: 0;
    z-index: 2;

    background-color: var(--color-ui-foreground);

    grid-area: status;
  }

  .blur {
    backdrop-filter: blur(var(--ui-size-block));
    -webkit-backdrop-filter: blur(var(--ui-size-block)); /* Поддержка для Safari */

    background-color: #00000000;

    /* Force GPU */
    transform: translateZ(0);
    backface-visibility: hidden;
  }
</style>