import {browser} from "$app/env";

export const IS_APPLE_MOBILE = browser &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !window.MSStream ||
    navigator?.maxTouchPoints &&
    navigator?.maxTouchPoints > 1 &&
    /Macintosh/.test(navigator.userAgent);

export const IS_STANDALONE = browser && (
    window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches
);

export const classIf = (className, condition) => {
  return (condition === undefined && className) || condition ? className : '';
}

export const copyToClipboard = async (value) => {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const el = document.createElement('textarea');
  el.value = value;
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  document.body.removeChild(el);
};

export function iosViewportFix(node) {
  if (!node instanceof HTMLInputElement) {
    throw new Error('This fix can only be installed on input!');
  }

  if (!IS_APPLE_MOBILE || !IS_STANDALONE) return;

  const blurListener = node.addEventListener('blur', () => {
    const html = document.querySelector('html');
    html.style.height = '110dvh';
    setTimeout(() => {
      html.style.height = '';
    }, 150);
  });

  return {
    destroy() {
      node.removeEventListener('blur', blurListener);
    }
  }
}

export function installIosPwaViewportFix(isAppleMobile, isInstalled) {
  if (!isAppleMobile || !isInstalled) return;

  const viewport = window.visualViewport;
  if (!viewport) return;

  const html = document.documentElement;

  const KEYBOARD_SHRINK = 100;
  const KEYBOARD_REOPEN = 80;
  const RESIZE_DEBOUNCE = 180;
  const REFLOW_DURATION = 150;
  const ORIENTATION_THRESHOLD = 80;

  let restingHeight = viewport.height;
  let keyboardMinHeight = Infinity;
  let keyboardWasOpened = false;
  let lastWidth = viewport.width;

  let resizeTimer;
  let restoreTimer;

  let originalHeight = '';
  let originalPriority = '';
  let temporaryHeightApplied = false;

  function restoreHeight() {
    if (!temporaryHeightApplied) return;

    if (originalHeight) {
      html.style.setProperty('height', originalHeight, originalPriority);
    } else {
      html.style.removeProperty('height');
    }

    temporaryHeightApplied = false;
    restoreTimer = undefined;
  }

  function refreshLayout() {
    if (!temporaryHeightApplied) {
      originalHeight = html.style.getPropertyValue('height');
      originalPriority = html.style.getPropertyPriority('height');
      temporaryHeightApplied = true;
    }

    clearTimeout(restoreTimer);

    html.style.setProperty('height', '110dvh');
    void html.offsetHeight;

    restoreTimer = setTimeout(restoreHeight, REFLOW_DURATION);
  }

  function onViewportResize() {
    if (Math.abs(viewport.scale - 1) > 0.01) return;

    const { height, width } = viewport;

    // Смена ориентации.
    if (Math.abs(width - lastWidth) > ORIENTATION_THRESHOLD) {
      clearTimeout(resizeTimer);

      lastWidth = width;
      restingHeight = height;
      keyboardMinHeight = Infinity;
      keyboardWasOpened = false;

      return;
    }

    lastWidth = width;

    // Открытие клавиатуры.
    if (height < restingHeight - KEYBOARD_SHRINK) {
      keyboardWasOpened = true;
      keyboardMinHeight = Math.min(keyboardMinHeight, height);

      clearTimeout(resizeTimer);
      resizeTimer = undefined;

      return;
    }

    // Клавиатура не открывалась или ещё не закрылась.
    if (
        !keyboardWasOpened ||
        height < keyboardMinHeight + KEYBOARD_REOPEN
    ) {
      return;
    }

    // Ожидание окончания анимации viewport.
    clearTimeout(resizeTimer);

    resizeTimer = setTimeout(() => {
      resizeTimer = undefined;

      const settledHeight = viewport.height;

      if (
          Math.abs(viewport.scale - 1) > 0.01 ||
          settledHeight < keyboardMinHeight + KEYBOARD_REOPEN
      ) {
        return;
      }

      refreshLayout();

      restingHeight = Math.max(restingHeight, settledHeight);
      keyboardMinHeight = Infinity;
      keyboardWasOpened = false;
    }, RESIZE_DEBOUNCE);
  }

  viewport.addEventListener('resize', onViewportResize, {
    passive: true
  });

  // Cleanup.
  return () => {
    viewport.removeEventListener('resize', onViewportResize);

    clearTimeout(resizeTimer);
    clearTimeout(restoreTimer);

    restoreHeight();
  };
}
