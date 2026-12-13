<script>
  import SvgSprite from '#ui/SvgSprite.svelte';
  import {classIf} from '#util/dom.util.js';

  const {
    name,
    centered = true,
    children
  } = $props();
</script>

<div class="art-container">
<!--<div style="position: absolute; top: 0; left: 0; width: 256px; height: 256px;">-->
  <SvgSprite classes="art {classIf('art-centered', centered)}" path="/arts/sprite.svg" name={name}/>
<!--</div>-->
</div>
{@render children()}

<style>
  .art-container {
    /*width: 100%;*/
    /*height: 100%;*/
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow: hidden;
    position: relative;

    /*width: 100px;*/
    /*height: 100px;*/
  }

  /*.art-container {*/
  /*  position: relative;*/

    :global(.art) {
      shape-rendering: crispedges;
      /*transform-origin: left;*/
      /*min-width: 512px;*/
      /*min-height: 320px;*/
      flex-shrink: 0;
      scale: 2;
      /*transform: scale(2);*/
    }

    :global(.art-centered) {
      position: absolute;
      top: 50%;
      left: 50%;
      /* Сдвиг на 50% в обратную сторону удерживает геометрический центр */
      transform: translate(-50%, -50%);
    }
  /*}*/

  p {
    font-family: var(--ui-font-headline), sans-serif;
  }
</style>
