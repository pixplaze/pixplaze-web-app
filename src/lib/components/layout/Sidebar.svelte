<script>
  import Button from '#ui/buttons/Button.svelte';
  import Icon from '#ui/Icon.svelte';
  import ItemList from '#ui/lists/ItemList.svelte';
  import ItemListRow from '#ui/lists/ItemListRow.svelte';
  import AppVersion from '#components/layout/AppVersion.svelte';
  import NumberIndicator from '#ui/indicators/NumberIndicator.svelte';
  import {app} from '#scripts/app.svelte.js';
  import {navigation} from '#scripts/navigation.js';
  import {currentUser} from '#scripts/user.svelte.js';
  import {friends} from '#scripts/friends.svelte.js';

  // Реальный функционал — он уже реализован в сервисах.
  const onButtonTheme = () => app.toggleTheme();
  const onButtonSignOut = async () => {
    app.minimize();
    await app.singOut();
  }

  const onButtonProfile = () => {
    app.minimize();
    navigation.goToProfile();
  }

  const onButtonBids = () => {
    app.minimize();
    navigation.goToServersBids();
  }

  const onButtonLanguage = () => app.minimize();
  const onButtonSettings = async () => {
    app.minimize();
    await navigation.goToSettings();
  }
  const onButtonHelp = () => app.minimize();

  const themeIcon = $derived(app.theme === 'dark' ? 'sun' : 'moon');
</script>

<nav class="sidebar">
  <ItemList>
    <ItemListRow onselect={onButtonProfile} classes="profile">
      <NumberIndicator value={friends.count.incoming} classes="blinking"/>
      <Icon icon="profile"/>{currentUser.name}
    </ItemListRow>
    <ItemListRow onselect={onButtonBids}>
      <Icon icon="plugin"/>Заявки
    </ItemListRow>
    <ItemListRow onselect={onButtonHelp}>
      <Icon icon="question"/>Помощь
    </ItemListRow>
    <ItemListRow onselect={onButtonTheme}>
      <Icon icon={themeIcon}/>Сменить тему
    </ItemListRow>
    <ItemListRow onselect={onButtonLanguage}>
      <Icon icon="translate"/>Сменить язык
    </ItemListRow>
    <ItemListRow onselect={onButtonSettings}>
      <Icon icon="settings"/>Настройки
    </ItemListRow>
  </ItemList>

  <AppVersion/>

  <Button classes="sidebar-button sidebar-button--danger"
          onclick={onButtonSignOut}
  >выйти<Icon icon="sign-out"/></Button>
</nav>

<style>
  .sidebar {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;

    width: 100%;
    height: 100%;

    touch-action: none;
  }

  :global {
    .sidebar .item-list .icon {
      padding: 0 var(--ui-padding) 0 var(--ui-padding);
    }

    .sidebar ul {
      flex: 1 1 auto;
    }

    .app-version {
      border: var(--ui-size-border) solid var(--color-ui-shadow);
      border-top: none;
      border-bottom: none;
    }

    .item-list-row.profile {
      position: relative;
      .number-indicator {
        position: absolute;
        right: 10px;
      }
    }
  }
</style>
