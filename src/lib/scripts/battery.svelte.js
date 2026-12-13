import {browser} from "$app/env";

async function isAppleBatteryLow() {
  const video = document.createElement('video');
  video.src = 'data:video/mp4;base64,AAAAIGZ0eXBtcDQyAAAAAG1wNDJpc29tYXZjMQAAADhtZGFhdA==';
  video.muted = true;
  video.playsInline = true;

  try {
    await video.play();
    return false;
  } catch (e) {
    return e.name === "NotAllowedError";
  }
}

function isBatteryApiAvailable() {
  return browser && 'getBattery' in navigator;
}

class Battery {
  isLowPowerMode = $state(false);

  #batteryRef = null;
  #handleVisibility;

  // Используем стрелочные функции, чтобы ЖЕЛЕЗОБЕТОННО зафиксировать контекст 'this'
  checkBatteryMode = async (isAppleMobile = false) => {
    let isLow = false;

    if (isAppleMobile) {
      isLow = await isAppleBatteryLow();
    }

    if (this.#batteryRef) {
      isLow = !this.#batteryRef.charging && this.#batteryRef.level <= 0.20;
    }

    console.log('[BATTERY] Low power mode:', isLow);
    this.isLowPowerMode = isLow;
  };

  enableBatteryCheck = async (isAppleMobile = false) => {
    if (!browser) return () => {};

    // 1. Привязка к Battery API (Android/Chrome)
    if (isBatteryApiAvailable()) {
      try {
        this.#batteryRef = await navigator.getBattery();
        // Передаем стрелочный метод, контекст не потеряется
        this.#batteryRef.addEventListener('chargingchange', () => this.checkBatteryMode(isAppleMobile));
        this.#batteryRef.addEventListener('levelchange', () => this.checkBatteryMode(isAppleMobile));
      } catch (e) {}
    }

    await this.checkBatteryMode(isAppleMobile);

    // 2. Привязка к смене видимости вкладки (iOS/Все)
    this.#handleVisibility = async () => {
      if (document.visibilityState === 'visible') {
        await this.checkBatteryMode(isAppleMobile);
      }
    };

    document.addEventListener('visibilitychange', this.#handleVisibility);

    // Возвращаем безопасную стрелочную обертку для вызова очистки
    return () => this.disableBatteryCheck();
  };

  disableBatteryCheck = () => {
    if (this.#batteryRef) {
      this.#batteryRef.removeEventListener('chargingchange', this.checkBatteryMode);
      this.#batteryRef.removeEventListener('levelchange', this.checkBatteryMode);
    }

    document.removeEventListener('visibilitychange', this.#handleVisibility);
    console.log('[BATTERY] Tracking disabled');
  };
}

export default new Battery();
