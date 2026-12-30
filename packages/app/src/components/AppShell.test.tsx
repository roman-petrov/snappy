/* @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ href: (path: string) => path, navigate: vi.fn() }));

await vi.doMock(`@snappy/app-router`, () => ({ useRouterGo: () => router.navigate, useRouterHref: () => router.href }));

const { $locale } = await import(`@snappy/ui`);
const { AppShell } = await import(`./AppShell`);

const withRussianLocale =
  <Result,>(test: () => Result) =>
  async () => {
    const previousLocale = $locale();
    $locale.set(`ru`);
    try {
      await test();
    } finally {
      $locale.set(previousLocale);
    }
  };

const media = { desktop: true };

const stubMatchMedia = () => {
  vi.stubGlobal(`matchMedia`, (query: string) => ({
    addEventListener: vi.fn(),
    addListener: vi.fn(),
    dispatchEvent: vi.fn(),
    matches: media.desktop && query.includes(`901`),
    media: query,
    onchange: undefined,
    removeEventListener: vi.fn(),
    removeListener: vi.fn(),
  }));
};

const setPath = (path: string, state?: unknown) => {
  window.history.replaceState(state, ``, path);
};

const renderShell = ({ showMobileNav = false, title }: { showMobileNav?: boolean; title?: string } = {}) =>
  render(
    <AppShell active="works" showMobileNav={showMobileNav} title={title}>
      <div>
        <section id="projects">Проекты</section>
        <div data-testid="board">Доска</div>
      </div>
    </AppShell>,
  );

const sideNav = (getByRole: ReturnType<typeof render>[`getByRole`]) =>
  within(getByRole(`navigation`, { name: `Основная навигация` }));

const ensureScroll = () => {
  if (typeof Element.prototype.scrollIntoView !== `function`) {
    Object.defineProperty(Element.prototype, `scrollIntoView`, {
      configurable: true,
      value: () => undefined,
      writable: true,
    });
  }
  if (typeof Element.prototype.scrollTo !== `function`) {
    Object.defineProperty(Element.prototype, `scrollTo`, {
      configurable: true,
      value: () => undefined,
      writable: true,
    });
  }
};

const prepare = () => {
  media.desktop = true;
  stubMatchMedia();
  router.href = (path: string) => path;
  router.navigate.mockReset();
  router.navigate.mockImplementation(async (to: number | string) => {
    await Promise.resolve();
    if (typeof to === `string`) {
      window.history.pushState(window.history.state, ``, to);
    }
  });
  setPath(`/`);
  ensureScroll();
  vi.spyOn(Element.prototype, `scrollIntoView`).mockImplementation(() => undefined);
  vi.spyOn(Element.prototype, `scrollTo`).mockImplementation(() => undefined);
};

const finish = () => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
};

const withShell = async (run: () => Promise<void> | void) => {
  prepare();
  try {
    await run();
  } finally {
    finish();
  }
};

describe(`AppShell`, () => {
  it(`keeps the workspace above the keyboard and restores the full height on dismissal`, async () => {
    await withShell(async () => {
      media.desktop = false;
      const viewport = Object.assign(new EventTarget(), { height: window.innerHeight - 320, offsetTop: 20 });
      vi.stubGlobal(`visualViewport`, viewport);
      const { container } = renderShell({ showMobileNav: true });
      const shell = container.querySelector<HTMLElement>(`[data-app-shell]`);
      expect(shell?.style.height).toContain(`300px`);
      viewport.height = window.innerHeight;
      act(() => {
        viewport.dispatchEvent(new Event(`resize`));
      });
      await waitFor(() => expect(shell?.style.height).toBe(``));
    });
  });

  it(
    `opens the project section only after the workspace route is active`,
    withRussianLocale(async () => {
      await withShell(async () => {
        setPath(`/tasks/42`);
        router.navigate.mockImplementation(async (to: number | string) => {
          await new Promise(resolve => {
            window.setTimeout(resolve, 400);
          });
          if (typeof to === `string`) {
            window.history.pushState(window.history.state, ``, to);
          }
        });
        const { getByRole } = renderShell({ title: `Задача` });

        fireEvent.click(sideNav(getByRole).getByRole(`button`, { name: `Проекты` }));
        await new Promise(resolve => {
          window.setTimeout(resolve, 360);
        });

        expect(window.location.pathname).toBe(`/tasks/42`);
        expect(window.location.hash).toBe(``);

        await waitFor(() => {
          expect(window.location.pathname).toBe(`/`);
          expect(window.location.hash).toBe(`#projects`);
        });
      });
    }),
  );

  it(
    `does not write a workspace hash onto a foreign route`,
    withRussianLocale(async () => {
      await withShell(async () => {
        setPath(`/tasks/42`);
        router.navigate.mockImplementation(async () => {
          await new Promise(resolve => {
            window.setTimeout(resolve, 400);
          });
        });
        const { getByRole } = renderShell({ title: `Задача` });

        fireEvent.click(sideNav(getByRole).getByRole(`button`, { name: `Проекты` }));
        await new Promise(resolve => {
          window.setTimeout(resolve, 360);
        });

        expect(window.location.pathname).toBe(`/tasks/42`);
        expect(window.location.hash).toBe(``);

        window.history.pushState(window.history.state, ``, `/settings`);
        await new Promise(resolve => {
          window.setTimeout(resolve, 80);
        });

        expect(window.location.pathname).toBe(`/settings`);
        expect(window.location.hash).toBe(``);
      });
    }),
  );

  it(
    `keeps history.state when replacing the workspace hash`,
    withRussianLocale(async () => {
      await withShell(async () => {
        setPath(`/`, { keep: 42 });
        const { getByRole } = renderShell();

        fireEvent.click(sideNav(getByRole).getByRole(`button`, { name: `Проекты` }));

        await waitFor(() => {
          expect(window.location.hash).toBe(`#projects`);
        });
        expect(window.history.state).toStrictEqual({ keep: 42 });
      });
    }),
  );

  it(
    `returns from a project section to the start of works`,
    withRussianLocale(async () => {
      await withShell(async () => {
        setPath(`/#projects`);
        const { getByRole, getByTestId } = renderShell();
        const board = getByTestId(`board`);
        Object.defineProperty(board, `scrollTop`, { configurable: true, value: 42, writable: true });

        fireEvent.click(sideNav(getByRole).getByRole(`button`, { name: `Работы` }));

        await waitFor(() => {
          expect(window.location.hash).toBe(``);
        });
        expect(board.scrollTop).toBe(0);
      });
    }),
  );

  it(
    `drops the workspace hash when opening settings`,
    withRussianLocale(async () => {
      await withShell(async () => {
        setPath(`/#projects`);
        const { getByRole } = renderShell();

        fireEvent.click(getByRole(`button`, { name: `Настройки` }));

        await waitFor(() => {
          expect(window.location.pathname).toBe(`/settings`);
          expect(window.location.hash).toBe(``);
        });
      });
    }),
  );

  it(
    `ignores a stale project navigation after settings`,
    withRussianLocale(async () => {
      await withShell(async () => {
        setPath(`/tasks/42`);
        const queue = { tail: Promise.resolve() };
        router.navigate.mockImplementation(async (to: number | string) => {
          const run = queue.tail.then(async () => {
            await new Promise(resolve => {
              window.setTimeout(resolve, to === `/` ? 80 : 10);
            });
            if (typeof to === `string`) {
              window.history.pushState(window.history.state, ``, to);
            }

            return undefined;
          });
          queue.tail = run.then(() => undefined);

          return run;
        });
        const { getByRole } = renderShell({ title: `Задача` });

        fireEvent.click(sideNav(getByRole).getByRole(`button`, { name: `Проекты` }));
        fireEvent.click(getByRole(`button`, { name: `Настройки` }));

        await waitFor(() => {
          expect(window.location.pathname).toBe(`/settings`);
        });
        await new Promise(resolve => {
          window.setTimeout(resolve, 120);
        });

        expect(window.location.pathname).toBe(`/settings`);
        expect(window.location.hash).toBe(``);
      });
    }),
  );

  it(
    `applies project hash on the app base path`,
    withRussianLocale(async () => {
      await withShell(async () => {
        router.href = (path: string) => (path === `/` ? `/app/` : `/app${path}`);
        setPath(`/app/`);
        router.navigate.mockImplementation(async (to: number | string) => {
          await Promise.resolve();
          if (typeof to === `string`) {
            window.history.pushState(window.history.state, ``, to === `/` ? `/app/` : `/app${to}`);
          }
        });
        const { getByRole } = renderShell();

        fireEvent.click(sideNav(getByRole).getByRole(`button`, { name: `Проекты` }));

        await waitFor(() => {
          expect(window.location.pathname).toBe(`/app/`);
          expect(window.location.hash).toBe(`#projects`);
        });
      });
    }),
  );

  it(
    `marks the active section and exposes skip navigation`,
    withRussianLocale(async () => {
      await withShell(() => {
        const { getByRole } = render(
          <AppShell active="projects" showMobileNav={false}>
            <p>Доска</p>
          </AppShell>,
        );

        expect(getByRole(`link`, { name: `К содержимому` }).getAttribute(`href`)).toMatch(/^#main-content-/u);
        expect(sideNav(getByRole).getByRole(`button`, { name: `Проекты` }).getAttribute(`aria-current`)).toBe(`page`);
        expect(sideNav(getByRole).getByRole(`button`, { name: `Работы` }).getAttribute(`aria-current`)).toBeNull();
      });
    }),
  );

  it(
    `keeps the compact navigation choice when moving between pages`,
    withRussianLocale(async () => {
      await withShell(() => {
        const page = renderShell();
        fireEvent.click(page.getByRole(`button`, { name: `Свернуть панель` }));
        page.unmount();
        const next = renderShell({ title: `Задача` });
        const expand = next.getByRole(`button`, { name: `Развернуть панель` });
        expect(expand.getAttribute(`aria-expanded`)).toBe(`false`);
        expect(sideNav(next.getByRole).getByRole(`button`, { name: `Работы` })).toBeInstanceOf(HTMLButtonElement);
        fireEvent.click(expand);
        expect(next.getByRole(`button`, { name: `Свернуть панель` }).getAttribute(`aria-expanded`)).toBe(`true`);
      });
    }),
  );

  it(
    `traps focus in the drawer and restores it to the menu button`,
    withRussianLocale(async () => {
      await withShell(async () => {
        media.desktop = false;
        stubMatchMedia();
        const { getByRole } = renderShell({ title: `Задача` });
        const menu = getByRole(`button`, { name: `Открыть меню` });

        fireEvent.click(menu);
        const sidebar = getByRole(`complementary`);
        const brand = within(sidebar).getByRole(`button`, { name: `snappy.` });

        await waitFor(() => {
          expect(document.activeElement).toBe(brand);
        });

        fireEvent.keyDown(window, { key: `Escape` });

        expect(document.activeElement).toBe(menu);
        expect(menu.getAttribute(`aria-expanded`)).toBe(`false`);
      });
    }),
  );

  it(
    `shows the drawer menu on a mobile task shell without a bottom nav`,
    withRussianLocale(async () => {
      await withShell(() => {
        media.desktop = false;
        stubMatchMedia();
        const { getByRole, queryByRole } = renderShell({ title: `Задача` });

        expect(getByRole(`button`, { name: `Открыть меню` })).toBeInstanceOf(HTMLButtonElement);
        expect(queryByRole(`navigation`, { name: `Мобильная навигация` })).toBeNull();
      });
    }),
  );

  it(
    `keeps the bottom nav and hides the drawer menu on mobile pages with showMobileNav`,
    withRussianLocale(async () => {
      await withShell(async () => {
        media.desktop = false;
        stubMatchMedia();
        const { getByRole, queryByRole } = render(
          <AppShell active="settings" showMobileNav title="Настройки">
            <p>Настройки</p>
          </AppShell>,
        );

        const nav = within(getByRole(`navigation`, { name: `Мобильная навигация` }));
        fireEvent.click(nav.getByRole(`button`, { name: `Проекты` }));
        await waitFor(() => {
          expect(window.location.hash).toBe(`#projects`);
        });
        fireEvent.click(nav.getByRole(`button`, { name: `Новая задача` }));
        await waitFor(() => {
          expect(window.location.hash).toBe(`#composer`);
        });
        expect(queryByRole(`button`, { name: `Открыть меню` })).toBeNull();
      });
    }),
  );

  it(
    `keeps a closed drawer out of the tab order`,
    withRussianLocale(async () => {
      await withShell(() => {
        media.desktop = false;
        stubMatchMedia();
        const { container, queryByRole } = renderShell({ title: `Задача` });
        const sidebar = container.querySelector(`[id^=app-sidebar-]`);

        expect(queryByRole(`navigation`, { name: `Основная навигация` })).toBeNull();
        expect(queryByRole(`complementary`)).toBeNull();
        expect(sidebar?.hasAttribute(`inert`)).toBe(true);
        expect(sidebar?.getAttribute(`aria-hidden`)).toBe(`true`);
      });
    }),
  );

  it(
    `exposes the open drawer and returns focus from the scrim`,
    withRussianLocale(async () => {
      await withShell(async () => {
        media.desktop = false;
        stubMatchMedia();
        const { getAllByRole, getByRole } = renderShell({ title: `Задача` });
        const menu = getByRole(`button`, { name: `Открыть меню` });

        fireEvent.click(menu);
        const sidebar = getByRole(`complementary`);
        const scrim = getAllByRole(`button`, { name: `Закрыть меню` }).find(button => !sidebar.contains(button));

        expect(sidebar.hasAttribute(`inert`)).toBe(false);
        expect(sidebar.getAttribute(`aria-hidden`)).toBe(`false`);
        expect(getByRole(`navigation`, { name: `Основная навигация` })).toBeInstanceOf(HTMLElement);
        expect(scrim instanceof HTMLButtonElement).toBe(true);

        if (scrim instanceof HTMLButtonElement) {
          fireEvent.click(scrim);
        }

        await waitFor(() => {
          expect(document.activeElement).toBe(menu);
        });
        expect(menu.getAttribute(`aria-expanded`)).toBe(`false`);
      });
    }),
  );
});
