// Only refresh tabs that explicitly requested the portrait update. An older
// offline shell may have intercepted the first visit before this worker took over.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const tab of tabs) {
        const url = new URL(tab.url);
        if (
          url.origin === self.location.origin &&
          (url.pathname === "/portraits.html" ||
            url.searchParams.get("codex") === "12")
        ) {
          url.pathname = "/";
          url.searchParams.set("codex", "open");
          void tab.navigate(url.href).catch(() => {});
        }
      }
    })(),
  );
});
