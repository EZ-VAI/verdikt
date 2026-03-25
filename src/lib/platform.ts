/**
 * Platform detection utilities for Capacitor / PWA / browser modes.
 */

/** Returns true when running inside a native Capacitor shell. */
export function isCapacitorNative(): boolean {
  return !!(window as any).Capacitor?.isNativePlatform?.();
}

/** Returns true when running as an installed PWA (standalone mode). */
export function isStandaloneMode(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  if ((window.navigator as any).standalone === true) return true;
  return false;
}

/** Returns true when the install button should be hidden. */
export function shouldHideInstallButton(): boolean {
  return isCapacitorNative() || isStandaloneMode();
}
