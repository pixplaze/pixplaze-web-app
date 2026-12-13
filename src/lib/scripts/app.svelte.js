import {read, write} from "#util/localStorage.util.js";
import {browser} from '$app/env';
import {auth} from "#scripts/auth.svelte.js";
import {navigation} from "#scripts/navigation.js";
import battery from "#scripts/battery.svelte.js";

const THEME_STORAGE_KEY = 'currentTheme';
const IS_ASIDE_EXPANDED_STORAGE_KEY = 'isAsideExpanded';
const THEMES = ['light', 'dark'];
const IS_ALREADY_INSTALLED_KEY = 'app.isAlreadyInstalled';

const IS_APPLE_MOBILE = browser &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !window.MSStream ||
    navigator?.maxTouchPoints &&
    navigator?.maxTouchPoints > 1 &&
    /Macintosh/.test(navigator.userAgent);

const isOpenedFromInstalled = () => {
  return browser && (
      window.navigator.standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches
  );
}

const isInstalled = () => {
  const isInstalled = isOpenedFromInstalled();

  if (isInstalled) {
    write(IS_ALREADY_INSTALLED_KEY, isInstalled);
  }

  return isInstalled || read(IS_ALREADY_INSTALLED_KEY, false);
}

const currentTheme = () => {
  if (typeof document === 'undefined') return;
  // Считываем то, что уже успел поставить скрипт в app.html, и синхронизируем с руной
  return document.body.getAttribute('data-theme') || 'light';
}

const setTheme = nextTheme => {
  if (typeof document === 'undefined') return;

  const body = document.body;
  if (!body.classList.contains('themed')) {
    body.classList.add('themed');
  }

  body.setAttribute('data-theme', nextTheme);

  localStorage.setItem(THEME_STORAGE_KEY, nextTheme);

  return nextTheme;
}


/** Состояние интерфейса: тема, боковая панель, список избранных серверов. */
class App {
  #theme = $state(currentTheme());
  #asideExpanded = $state(read(IS_ASIDE_EXPANDED_STORAGE_KEY, false));
  #favoritesExpanded = $state(false);
  #isInstalled = $state(isInstalled());

  constructor() {
    if (browser) {
      console.log('[APP] installation status:', this.#isInstalled);
      const mediaQuery = window.matchMedia('(display-mode: standalone)');
      mediaQuery.addEventListener('change', (e) => {
        const isInstalled = e.matches;
        this.#isInstalled = isInstalled;
        write(IS_ALREADY_INSTALLED_KEY, isInstalled);
        console.log('[APP] changed installation status:', isInstalled);
      });

      battery.enableBatteryCheck(this.isAppleMobile);
    }
  }

  get isLowPowerMode() {
    return battery.isLowPowerMode;
  }

  get theme() {
    return this.#theme;
  }

  get isAsideExpanded() {
    return this.#asideExpanded;
  }

  get isFavoritesExpanded() {
    return this.#favoritesExpanded;
  }

  get isMobileLayout() {
    return browser && window.innerWidth <= 440;
  }

  get isInstalled() {
    return this.#isInstalled;
  }

  get isAppleMobile() {
    return IS_APPLE_MOBILE;
  }

  /** Переключить тему на следующую по кругу и сохранить выбор. */
  toggleTheme() {
    if (!browser) return;
    this.#theme = THEMES[(THEMES.indexOf(this.#theme) + 1) % THEMES.length];
    setTheme(this.#theme);
  }

  toggleAside() {
    this.#asideExpanded = !this.#asideExpanded;
    localStorage.setItem(IS_ASIDE_EXPANDED_STORAGE_KEY, this.#asideExpanded);
  }

  toggleFavorites() {
    this.#favoritesExpanded = !this.#favoritesExpanded;
  }

  scrollTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  minimize() {
    if (this.isMobileLayout && this.#asideExpanded) {
      this.toggleAside();
    }

    if (this.#favoritesExpanded) {
      this.toggleFavorites();
    }
  }

  async singOut() {
    auth.signOut().then(async _ => await navigation.goToAuth('sign-in'));
  }
}

export const app = new App();
