import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";

// Auto-update: check every 60s, reload immediately when new SW activates
const updateSW = registerSW({
  async onNeedRefresh() {
    // Activate new service worker, then reload the page
    await updateSW(true);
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
