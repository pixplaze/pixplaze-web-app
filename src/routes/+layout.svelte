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
  import DeviceStatusArea from "#ui/DeviceStatusArea.svelte";
  import {browser} from "$app/env";
  import {untrack} from "svelte";
  import {friends} from "#scripts/friends.svelte.js";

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

  setTimeout(() => {
    if (browser) document.body.classList.add('ready');
  }, 1000);

  $effect(() => {
    navigation.enforceAuth(page.url.pathname, page.url.search);

    if (auth.isAuthenticated) {
      untrack(() => {
        friends.loadCount();
      });
    } else {
      untrack(() => {
        friends.resetCount();
      })
    }

    return () => {
      if (browser) document.body.classList.remove('ready');
    }
  });
</script>

<div id="layout" class={`container`} class:fullscreen>
  <DeviceStatusArea/>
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
  #layout {
    min-height: var(--ui-page-height);

    display: grid;

    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows:  var(--ui-page-top)
                         minmax(var(--ui-page-height), auto)
                         auto;

    grid-template-areas: 'header header'
                         'aside  main'
                         'footer footer';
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
    /*grid-area: header;*/
  }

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
    transition: width .3s ease, var(--theme-transion);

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
  }

  :global {
    html {
      overflow-x: clip;
      overscroll-behavior-x: none;
      /*scrollbar-gutter: stable;*/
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
      grid-template-rows: var(--ui-page-top)
                          minmax(var(--ui-page-height), auto)
                          auto
                          var(--ui-page-bottom);

      grid-template-areas: 'status'
                           'main'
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
