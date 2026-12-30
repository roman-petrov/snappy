// Keep the end of the scrollable content reachable as the floating composer grows.
export const measureComposer = (dock: HTMLElement | null) => {
  const host = dock?.parentElement;
  if (dock === null || host === null || host === undefined) {
    return undefined;
  }

  const scroll = host.querySelector<HTMLElement>(`[data-workspace-scroll]`);
  const sync = () => {
    const atEnd =
      scroll !== null &&
      scroll.scrollHeight > scroll.clientHeight &&
      scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 1;
    host.style.setProperty(`--composer-height`, `${dock.offsetHeight}px`);
    if (atEnd) {
      scroll.scrollTop = scroll.scrollHeight;
    }
  };
  sync();
  const observer = typeof ResizeObserver === `undefined` ? undefined : new ResizeObserver(sync);
  observer?.observe(dock, { box: `border-box` });

  return () => {
    observer?.disconnect();
    host.style.removeProperty(`--composer-height`);
  };
};
