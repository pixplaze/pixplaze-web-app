import {browser} from "$app/env";

export function updateTimestamp(key) {
  if (!browser) return;

  // Записываем текущее время в миллисекундах
  localStorage.setItem(key, Date.now().toString());
}

export function isTimestampExpired(key, threshold = 12 * 60 * 60 * 1000) {
  if (!browser) return false;

  const savedTimestampStr = localStorage.getItem(key);

  if (!savedTimestampStr) {
    return true;
  }

  const savedTimestamp = parseInt(savedTimestampStr, 10);

  if (isNaN(savedTimestamp)) {
    return true;
  }

  const now = Date.now();

  // Переводим часы в миллисекунды (1 час = 60 мин * 60 сек * 1000 мс)
  // Возвращает true, если разница между «сейчас» и «тогда» больше лимита
  return (now - savedTimestamp) > threshold;
}

export function remove(key) {
  if (!browser) return;

  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`[Storage Error] Error on removing key "${key}":`, error);
  }
}

export function read(key, fallback = null) {
  if (!browser) return fallback;

  try {
    const item = localStorage.getItem(key);
    if (item === null) return fallback;
    return JSON.parse(item);
  } catch (error) {
    console.warn(`[Storage Error] Error on reading key "${key}":`, error);
    return fallback;
  }
}


export function write(key, value) {
  if (!browser) return;

  try {
    const json = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(key, json);
  } catch (error) {
    console.error(`[Storage Error] Error on writing key "${key}":`, error);
  }
}