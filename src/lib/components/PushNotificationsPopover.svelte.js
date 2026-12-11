import {browser} from '$app/env';
import {pushNotifications} from '#scripts/pushNotifications.svelte.js';
import {auth} from "#scripts/auth.svelte.js";
import {read} from '#util/localStorage.util.js'

const SHOW_TIMEOUT_KEY = 'app.showPushSuggestionAgain';
const SHOW_TIMEOUT = 10000;

export class PushNotificationsPopover {

  #timerLeft = $state(false);
  #decision = $state(true);
  #show = $derived(pushNotifications.isAvailable && this.#decision && auth.isAuthenticated);
  #showLater = $state(read(SHOW_TIMEOUT_KEY, true));

  hideLater = $derived(!this.#showLater);

  get show() { return this.#show }

  get isTimerLeft() { return this.#timerLeft }

  startTimer() {
    if (!browser) return;
    setTimeout(() => {
      if (!this.#showLater) return;
      this.#timerLeft = true;
    }, SHOW_TIMEOUT);
  }

  async allow() {
    await pushNotifications.enable();
    this.#decision = false;
  }

  later() {
    this.#decision = false;
    localStorage.setItem(SHOW_TIMEOUT_KEY, JSON.stringify(!this.hideLater));
  }
}

export default new PushNotificationsPopover();