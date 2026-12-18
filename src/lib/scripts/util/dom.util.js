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
