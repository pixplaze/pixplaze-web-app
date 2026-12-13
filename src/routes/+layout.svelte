<script>
  import {app} from '#scripts/app.svelte.js';
  import {navigation} from '#scripts/navigation.js';
  import {auth} from '#scripts/auth.svelte.js';
  import {page} from '$app/state';
  import {ROUTES} from '#scripts/routes.js';
  import {activeServer} from '#scripts/activeServer.svelte.js';
  import Header from '#components/layout/Header.svelte';
  import Sidebar from '#components/layout/Sidebar.svelte';
  import Backdrop from '#ui/Backdrop.svelte';
  import ActivityBar from '#components/layout/ActivityBar.svelte';
  import InstallAppPopover from '#components/InstallAppPopover.svelte';
  import UpdateAppPopover from '#components/UpdateAppPopover.svelte';
  import DeviceConsentPopover from '#components/DeviceConsentPopover.svelte';
  import PushNotificationsPopover from '#components/PushNotificationsPopover.svelte';
  import '#lib/style/global.css';

  const {children} = $props();

  /** Страницы на весь экран без хедера (чат, карта): без подложки и футера, иначе под ними остаётся прокрутка. */
  const FULLSCREEN_ROUTES = [ROUTES.serversChat(''), ROUTES.serversMap(''), ROUTES.serversConsole('')];
  const fullscreen = $derived(FULLSCREEN_ROUTES.includes(page.url.pathname.replace(/\d/, '')));

  const onButtonAside = () => app.toggleAside();
  const onButtonConsole = () => {
    app.minimize();
    navigation.goToServersConsole(activeServer.server?.id)
  };
  const onButtonMap = () => {
    app.minimize();
    navigation.goToServersMap(activeServer.server?.id);
  }
  const onButtonSearch = () => {
    app.minimize();
    navigation.goToServersList();
  }
  const onButtonChat = () => {
    app.minimize();
    navigation.goToServersChat(activeServer.server?.id);
  }
  const onButtonFavorite = () => app.toggleFavorites();

  /*
    Реактивный guard: один на всё приложение. Срабатывает только когда нет валидного
    токена (accessToken пуст) и мы не на странице авторизации. Успешный refresh меняет
    токен old → new, не обнуляя его, поэтому ротация редирект не вызывает.
  */
  $effect(() => {
    navigation.enforceAuth(page.url.pathname, page.url.search);
  });
</script>

<div id="layout" class={`container`} class:fullscreen>
  <div class="status-area" class:blur={!app.isAsideExpanded}></div>
  <header>
    <Header {onButtonAside}
            {onButtonConsole}
            {onButtonMap}
            {onButtonSearch}
            {onButtonChat}
            {onButtonFavorite}
            showFavorite={auth.isAuthenticated}
    />
    <ActivityBar>
      <InstallAppPopover/>
      <UpdateAppPopover/>
      <PushNotificationsPopover/>
      <DeviceConsentPopover/>
    </ActivityBar>
  </header>
  <aside class:expanded={app.isAsideExpanded} class="debug">
    <div class="aside-host">
      <Sidebar/>
    </div>
  </aside>
  <main>
    {@render children()}
  </main>
  {#if !fullscreen}
    <footer>
      <Backdrop classes="page-backdrop"/>
    </footer>
  {/if}
</div>

<style>
  /*
    Прокручивается окно (а не внутренний контейнер): так SvelteKit сам восстанавливает
    позицию при навигации, а на iOS работают сворачивание адресной строки и тап по статус-бару.
    Header и aside не прокручиваются за счёт sticky.
  */
  #layout {
    min-height: var(--ui-page-height);

    padding-top: var(--ui-page-top);
    padding-bottom: var(--ui-page-bottom);

    display: grid;
    /* minmax(0, 1fr), а не 1fr (= minmax(auto, 1fr)): колонка main не растягивается
       по ширине содержимого и не выталкивает страницу за окно при открытой панели */
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: auto 1fr auto;

    grid-template-areas: 'header header'
                         'aside  main'
                         'footer footer';
  }

  .status-area {
    width: 100%;
    height: var(--ui-page-top);

    position: fixed;
    top: 0;
    left: 0;
    z-index: 2;

    background-color: var(--color-ui-foreground);
  }

  .blur {
    backdrop-filter: blur(var(--ui-size-block));
    -webkit-backdrop-filter: blur(var(--ui-size-block)); /* Поддержка для Safari */

    background-color: #00000000;

    /* Force GPU */
    transform: translateZ(0);
    backface-visibility: hidden;
  }

  /* sticky, а не fixed: header остаётся в гриде и сам занимает место — без компенсирующих padding */
  header {
    display: flex;

    flex-direction: column;
    position: fixed;

    top: 0;
    left: 0;
    right: 0;

    z-index: 3;

    min-height: var(--ui-page-header);
    /*background-color: #42A021;*/
    grid-area: header;
  }

  /*
    Десктоп — «push»: aside делит грид с main. Анимируем ширину 0 → 300px,
    что сдвигает и сжимает main вправо. Сам контент (.aside-host) фиксированной
    ширины и выезжает через transform (композитор) — не сжимается и не искажается.

    sticky + height: панель ровно в высоту экрана минус хедер и НЕ скроллится со
    страницей. sticky оставляет aside в потоке грид-колонкой, поэтому push сохраняется
    (в отличие от position: fixed, который бы схлопнул колонку).
  */
  aside {
    grid-area: aside;
    position: sticky;

    z-index: 2;
    align-self: start;

    top: var(--ui-page-top);
    bottom: var(--ui-page-bottom);

    height: var(--ui-page-height);
    width: 0;

    overflow: hidden;
    will-change: width;
    transition: width .3s ease;

    background-color: var(--color-ui-foreground);
  }

  aside.expanded {
    width: 300px;
  }

  .aside-host {
    width: 300px;
    height: 100%;
    overflow-y: auto;
    /* прокрутка панели не перетекает на страницу */
    overscroll-behavior: contain;

    transform: translateX(-100%);
    will-change: transform;
    transition: transform .3s ease;
  }

  aside.expanded .aside-host {
    transform: translateX(0);
  }

  main {
    grid-area: main;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-x: clip;
    /*touch-action: pan-y;*/
  }

  :global(.page-backdrop) {
    margin-top: auto;
    position: relative;
    z-index: 1;
    margin-bottom: -160px;
    transform: translateY(-1px);
  }

  footer {
    min-height: 200px;
    content: "";
    background-color: #444444;
    grid-area: footer;
    /*padding-top: 160px;*/
  }

  :global {
    /*
      overflow-x только на html и clip, а не hidden: hidden на body сделал бы body
      отдельным контейнером прокрутки, и window.scrollY (а с ним восстановление
      прокрутки SvelteKit) перестал бы работать.
      scrollbar-gutter: место под полосу прокрутки зарезервировано — контент не прыгает.
    */
    html {
      overflow-x: clip;
      overscroll-behavior-x: none;
      /*scrollbar-gutter: stable;*/
    }

    /* Полноэкранные страницы ровно в высоту экрана: прокрутка и пустой жёлоб под неё не нужны */
    html:has(#layout.fullscreen) {
      overflow: hidden;
      scrollbar-gutter: auto;
    }

    section {
      padding-left: 30px;
      padding-right: 30px;
    }
  }

  @media screen and (max-width: 440px) {
    /* aside здесь fixed и в грид не входит; header — последней строкой, залипает снизу */
    #layout {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: 1fr auto auto;
      grid-template-areas: 'main'
                           'footer'
                           'header';
    }

    header {
      top: auto;
      bottom: 0;

      flex-direction: column-reverse;
    }

    aside {
      position: fixed;

      top: var(--ui-page-top);
      bottom: var(--ui-page-bottom);

      left: 0;

      width: 0;
    }

    aside.expanded {
      width: 100vw;
    }

    .aside-host {
      width: 100vw;
    }

    :global {
      /* Overlay-панель открыта — страница под ней не прокручивается (scrollbar-gutter не даст прыгнуть) */
      html:has(#layout > aside.expanded) {
        overflow: hidden;
      }

      section {
        padding-left: 10px;
        padding-right: 10px;
      }
    }
  }
</style>
