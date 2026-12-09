<script>
  import SvgSprite from '#ui/SvgSprite.svelte';
  import {parseImageBase64} from '#util/image.util.js';

  const {
    image,
    placeholder,
    size = '40px',
    classes = '',
    ...rest
  } = $props();

</script>

{#if image}
  <img src={parseImageBase64(image)} alt="" class="pixel-art {classes}" {...rest}>
{:else}
  <SvgSprite path="/images/sprite.svg"
             name={placeholder}
             {size}
             classes="image-placeholder {classes}"
  />
{/if}