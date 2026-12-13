<script>
  import {onMount} from 'svelte';
  import {DeviceAuthorizationFlow, POLL_STATUS} from '#components/auth/DeviceAuthorization.svelte.js';
  import QrCode from '#ui/QrCode.svelte';
  import Button from '#ui/buttons/Button.svelte';
  import {createNotice, LEVEL} from '#util/notice.util.js';
  import Notice from '#ui/Notice.svelte';
  import Clipboard from '#ui/Clipboard.svelte';

  /**
   * Запрашивающая сторона device-flow (RFC 8628, §5.1–5.2 гайда): получает `user_code`,
   * показывает его + QR на `verification_uri_complete` и поллит token-эндпоинт до выдачи
   * токенов. Подтверждение приходит со стороннего (уже авторизованного) устройства.
   *
   * Свой экземпляр DAF на компонент ({@link DeviceAuthorizationFlow}); здесь — UI и
   * привязка lifecycle (старт в onMount, стоп при размонтировании). `onAuthorized`
   * передаётся во флоу и зовётся ИМПЕРАТИВНО в момент прихода токенов — поэтому
   * срабатывает даже если компонент размонтируется фактом авторизации.
   *
   * @param {{scope?: string, authorizationDetails?: object, onAuthorized?: Function}} props
   *   Пустой `scope` ⇒ `AAD:USER` (вход устройства приложения). `onAuthorized` —
   *   что делать после выдачи токенов.
   */
  const {
    scope,
    authorizationDetails,
    onAuthorized = () => {},
  } = $props();

  // Конфиг флоу — снимок пропсов на создание (живёт сколько экземпляр); он статичен.
  // svelte-ignore state_referenced_locally
  const device = new DeviceAuthorizationFlow({scope, authorizationDetails, onAuthorized});
  const statusNotices = $derived.by(() => {
    switch (device.pollStatus) {
      case POLL_STATUS.STARTING: return createNotice("Запрашиваем код...", LEVEL.WARNING);
      case POLL_STATUS.PENDING: return createNotice("Ожидаем подтверждения...", LEVEL.INFO);
      case POLL_STATUS.AUTHORIZED: return createNotice("Входим...", LEVEL.INFO);
      case POLL_STATUS.DENIED: return createNotice("Запрос отклонён.", LEVEL.ERROR);
      case POLL_STATUS.EXPIRED: return createNotice("Код истёк.", LEVEL.WARNING);
      case POLL_STATUS.ERROR: return createNotice("Не удалось получить код.", LEVEL.ERROR);
    }
  });
  const isNotSucceeded = $derived([POLL_STATUS.DENIED, POLL_STATUS.EXPIRED, POLL_STATUS.ERROR].indexOf(device.pollStatus) !== -1)

  onMount(() => {
    device.start();
    return () => device.stop();
  });

  const onRestart = () => device.restart();
</script>

<div class="device-auth content-box lined">
  {#if device.verificationUriComplete}
    <div class="device-qr">
      <QrCode url={device.verificationUriComplete}/>
      <Clipboard bind:value={device.userCode} spaced/>
    </div>
  {/if}

  <Notice notice={statusNotices} closeable={false}/>
  {#if isNotSucceeded}
    <Button onclick={onRestart}>Повторить</Button>
  {/if}
</div>

<style>
  .device-qr {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--ui-spacing);
  }

  .device-qr :global(canvas) {
    width: 256px;
    border: var(--ui-size-border) solid var(--color-ui-border);
    box-shadow: 4px 4px 0 0 var(--color-ui-shadow);
  }
</style>
