// Registra el service worker después del load para no competir con la app.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Sin SW la app sigue funcionando; es solo offline/instalación.
    });
  });
}
