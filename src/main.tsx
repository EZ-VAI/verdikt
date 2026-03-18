import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";

// Build-time version stamp — changes on every deploy
const APP_VERSION = __APP_VERSION__;
const VERSION_KEY = "verdikt_app_version";

// If the stored version doesn't match this build, force a clean reload
const storedVersion = localStorage.getItem(VERSION_KEY);
if (storedVersion && storedVersion !== APP_VERSION) {
  // Unregister old service workers so stale cache is discarded
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    });
  }
  // Clear all caches
  if ("caches" in window) {
    caches.keys().then((names) => {
      names.forEach((name) => caches.delete(name));
    });
  }
  localStorage.setItem(VERSION_KEY, APP_VERSION);
  // Small delay to let unregister finish, then hard reload
  setTimeout(() => window.location.reload(), 200);
} else {
  // First visit or same version — store it
  localStorage.setItem(VERSION_KEY, APP_VERSION);
}

// Auto-update: check every 60s, reload immediately when new SW activates
const updateSW = registerSW({
  async onNeedRefresh() {
    // Activate new service worker, then reload the page
    await updateSW(true);
    localStorage.setItem(VERSION_KEY, APP_VERSION);
    window.location.reload();
  },
  onOfflineReady() {
    console.log("App ready for offline use");
  },
});

// Periodically check for updates (every 60 seconds)
setInterval(() => {
  updateSW();
}, 60 * 1000);

createRoot(document.getElementById("root")!).render(<App />);
