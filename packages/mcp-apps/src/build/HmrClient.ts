const script = `(() => {
  const origin = document.querySelector('meta[name="mcp-apps-origin"]')?.getAttribute('content');
  const widget = document.querySelector('meta[name="mcp-apps-widget"]')?.getAttribute('content');
  if (!origin || !widget) {
    return;
  }
  window.__mcpAppsHmr?.close();
  const socket = new WebSocket(origin.replace(/^http/u, 'ws') + '/__mcp-apps/hmr');
  window.__mcpAppsHmr = socket;
  let reloading = false;
  socket.addEventListener('message', async event => {
    if (event.data !== 'reload' || reloading) {
      return;
    }
    reloading = true;
    socket.close();
    const response = await fetch(origin + '/__mcp-apps/html/' + encodeURIComponent(widget));
    const html = await response.text();
    document.open();
    document.write(html);
    document.close();
  });
})();`;

export const HmrClient = { script };
