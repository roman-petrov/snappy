const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const isMobileViewport = (query: string) => typeof window !== `undefined` && window.matchMedia(query).matches;

const reducedMotion = () =>
  typeof window !== `undefined` && window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;

const viewportBox = () => {
  const view = window.visualViewport;

  return {
    height: view?.height ?? window.innerHeight,
    left: view?.offsetLeft ?? 0,
    top: view?.offsetTop ?? 0,
    width: view?.width ?? window.innerWidth,
  };
};

const placement = (rect: DOMRect, mobile: boolean, preferredWidth: number, heightLimit: number) => {
  const view = viewportBox();
  const margin = 8;
  const gap = 4;
  if (mobile) {
    return {
      openUp: false,
      style: {
        bottom: Math.max(0, window.innerHeight - view.top - view.height),
        maxHeight: `min(80dvh, ${Math.max(0, view.height - margin)}px)`,
      },
    };
  }

  const width = Math.min(preferredWidth, Math.max(0, view.width - margin * 2));
  const left = clamp(rect.left, view.left + margin, view.left + view.width - margin - width);
  const above = rect.top - view.top - gap - margin;
  const below = view.top + view.height - rect.bottom - gap - margin;
  const openUp = above > below;
  const maxHeight = clamp(Math.max(above, below), 0, heightLimit);

  // Anchor the near edge so filtering or expanding a section never moves it.
  const edge = openUp
    ? { bottom: window.innerHeight - rect.top + gap, top: `auto` }
    : { bottom: `auto`, top: rect.bottom + gap };

  return { openUp, style: { ...edge, left, maxHeight, width } };
};

export const PopupViewport = { clamp, isMobileViewport, placement, reducedMotion, viewportBox };
