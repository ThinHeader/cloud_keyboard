const STORAGE_KEY = "cloud-keyboard-web-device-id";

export function getWebDeviceId() {
  const value = window.localStorage.getItem(STORAGE_KEY);
  if (value) {
    return value;
  }

  const nextValue = `web-${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(STORAGE_KEY, nextValue);
  return nextValue;
}
