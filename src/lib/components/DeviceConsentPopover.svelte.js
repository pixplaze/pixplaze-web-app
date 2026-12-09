import {DeviceConsentFlow} from '#components/auth/DeviceConsent.svelte.js';
import {parseImageBase64} from '#util/image.util.js';

export class DeviceConsentPopover {
  #onDecided = () => {};

  #consent = $state(null);

  icon = $derived(parseImageBase64(this.details?.skinHeadBase64 ?? this.details?.iconBase64 ?? null))

  #isFlowStarted = $derived(this.info && !this.isDecided);

  constructor() {

  }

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
  }

  async deny() {
    await this.#consent.deny();
  }

  #decide = async (allow) => {
    await this.#consent.decide(allow);
    if (this.#consent.done) {
      this.#onDecided(this.#consent.done);
    }
  };
}

export default new DeviceConsentPopover();
