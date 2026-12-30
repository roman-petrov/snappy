/* @vitest-environment jsdom */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TaskClientPlugin } from "./Contract";

import { PluginProvider, useTaskPlugin } from "./Registry";

const plugin = (id: string): TaskClientPlugin => ({ manifest: { description: id, id, name: id } });

const Probe = ({ pluginId }: { pluginId: string }) => {
  const loaded = useTaskPlugin(pluginId);

  return <span>{loaded?.manifest.name ?? `нет`}</span>;
};

describe(`useTaskPlugin`, () => {
  it(`retries a failed plugin load once and then renders the plugin`, async () => {
    const loader = vi.fn().mockRejectedValueOnce(new Error(`chunk`)).mockResolvedValueOnce(plugin(`general`));

    try {
      render(
        <PluginProvider loaders={{ general: loader }}>
          <Probe pluginId="general" />
        </PluginProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(`general`).textContent).toBe(`general`);
      });
      expect(loader).toHaveBeenCalledTimes(2);
    } finally {
      cleanup();
    }
  });

  it(`keeps the loaded plugin when loaders keep the same functions`, async () => {
    const loader = vi.fn().mockResolvedValue(plugin(`general`));

    const view = render(
      <PluginProvider loaders={{ general: loader }}>
        <Probe pluginId="general" />
      </PluginProvider>,
    );

    try {
      await waitFor(() => {
        expect(screen.getByText(`general`).textContent).toBe(`general`);
      });

      view.rerender(
        <PluginProvider loaders={{ general: loader }}>
          <Probe pluginId="general" />
        </PluginProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(`general`).textContent).toBe(`general`);
      });
      expect(loader).toHaveBeenCalledTimes(1);
    } finally {
      cleanup();
    }
  });

  it(`reloads a plugin when its loader function changes`, async () => {
    const first = vi.fn().mockResolvedValue(plugin(`general`));
    const second = vi.fn().mockResolvedValue({ manifest: { description: `next`, id: `general`, name: `next` } });

    const view = render(
      <PluginProvider loaders={{ general: first }}>
        <Probe pluginId="general" />
      </PluginProvider>,
    );

    try {
      await waitFor(() => {
        expect(screen.getByText(`general`).textContent).toBe(`general`);
      });

      view.rerender(
        <PluginProvider loaders={{ general: second }}>
          <Probe pluginId="general" />
        </PluginProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(`next`).textContent).toBe(`next`);
      });
      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(1);
    } finally {
      cleanup();
    }
  });

  it(`retries a failing replacement loader only once`, async () => {
    const first = vi.fn().mockResolvedValue(plugin(`general`));

    const replacement = vi
      .fn()
      .mockRejectedValueOnce(new Error(`chunk`))
      .mockRejectedValueOnce(new Error(`chunk`))
      .mockResolvedValue(plugin(`unexpected`));

    const view = render(
      <PluginProvider loaders={{ general: first }}>
        <Probe pluginId="general" />
      </PluginProvider>,
    );

    try {
      await screen.findByText(`general`);
      view.rerender(
        <PluginProvider loaders={{ general: replacement }}>
          <Probe pluginId="general" />
        </PluginProvider>,
      );

      await waitFor(() => {
        expect(replacement).toHaveBeenCalledTimes(2);
      });
      expect(screen.getByText(`general`).textContent).toBe(`general`);
    } finally {
      cleanup();
    }
  });
});
