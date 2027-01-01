import {DeviceConsentFlow} from '#components/auth/DeviceConsent.svelte.js';
import {parseImageBase64} from '#util/image.util.js';
import {goto} from "$app/navigation";
import {page} from "$app/state";
import {auth} from "#scripts/auth.svelte.js";

export class DeviceConsentPopover {
  #consent = $state(null);
  #isFlowStarted = $derived(auth.isAuthenticated && this.info && !this.isDecided);

  icon = $derived(parseImageBase64(this.details?.skinHeadBase64 ?? this.details?.iconBase64 ?? null))

  get isFlowStarted() {
    return this.#isFlowStarted;
  }

  get info() {
    return this.#consent?.info;
  }

  get details() {
    return this.info?.details;
  }

  get rows() {
    return this.#consent?.rows || [];
  }

  get isDecided() {
    return this.#consent?.isDecided;
  }

  get isLoading() {
    return this.#consent?.loading ?? false;
  }

  start(userCode) {
    if (!userCode) return;
    const consent = new DeviceConsentFlow(userCode);
    consent.resolve().then(d => {
      this.#consent = consent;
    });
  }

  async allow() {
    await this.#consent.allow();
    await this.cleanUserCode();
  }

  async deny() {
    await this.#consent.deny();
    await this.cleanUserCode();
  }

  async cleanUserCode() {
    const url = new URL(page.url);
    url.searchParams.delete('userCode');

    await goto(`${url.pathname}${url.search}`, { shallow: true, replace: true });
  }
}

export default new DeviceConsentPopover();
