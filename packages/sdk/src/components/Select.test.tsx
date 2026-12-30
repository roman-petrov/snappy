/* @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

await vi.doMock(`@snappy/app-router`, () => ({
  useRouterGo: () => vi.fn(),
  useRouterHref: () => (path: string) => path,
}));

const { Select } = await import(`./Select`);

const groups = [
  {
    label: `Low`,
    options: [
      { id: `alpha`, label: `Alpha` },
      { id: `beta`, label: `Beta` },
      { disabled: true, id: `gamma`, label: `Gamma` },
    ],
  },
] as const;

describe(`Select`, () => {
  it(`keeps distinct active descendants for non-Latin identifiers`, () => {
    try {
      render(
        <Select
          ariaLabel="Фильтр"
          groups={[
            {
              options: [
                { id: `Дом`, label: `Дом` },
                { id: `Код`, label: `Код` },
              ],
            },
          ]}
          onChange={() => undefined}
          value="Дом"
        />,
      );
      const trigger = screen.getByRole(`combobox`, { name: `Фильтр` });
      fireEvent.keyDown(trigger, { key: `ArrowDown` });
      const first = screen.getByRole(`option`, { name: `Дом` });
      const second = screen.getByRole(`option`, { name: `Код` });
      expect(first.id).not.toBe(second.id);
      fireEvent.keyDown(trigger, { key: `ArrowDown` });
      expect(trigger.getAttribute(`aria-activedescendant`)).toBe(second.id);
      fireEvent.keyDown(trigger, { key: `Escape` });
      expect(trigger.getAttribute(`aria-expanded`)).toBe(`false`);
    } finally {
      cleanup();
    }
  });

  it(`chooses an enabled option from the list`, () => {
    const onChange = vi.fn();

    try {
      render(<Select ariaLabel="Model" groups={groups} onChange={onChange} placeholder="Model" value="alpha" />);

      fireEvent.click(screen.getByRole(`combobox`, { name: `Model` }));
      fireEvent.click(screen.getByRole(`option`, { name: `Beta` }));

      expect(onChange).toHaveBeenCalledWith(`beta`);
    } finally {
      cleanup();
    }
  });

  it(`keeps the current value when a disabled option is present`, () => {
    const onChange = vi.fn();

    try {
      render(<Select ariaLabel="Model" groups={groups} onChange={onChange} placeholder="Model" value="alpha" />);

      const trigger = screen.getByRole(`combobox`, { name: `Model` });
      trigger.focus();
      fireEvent.click(trigger);

      expect(screen.getByRole(`option`, { name: `Alpha` }).getAttribute(`aria-selected`)).toBe(`true`);
      expect(screen.getByRole(`option`, { name: `Gamma` })).toHaveProperty(`disabled`, true);

      fireEvent.click(screen.getByRole(`option`, { name: `Gamma` }));

      expect(onChange).not.toHaveBeenCalled();
      expect(trigger).toHaveProperty(`value`, `Alpha`);
    } finally {
      cleanup();
    }
  });

  it(`keeps long labels in the option list`, () => {
    try {
      render(
        <Select
          ariaLabel="Model"
          groups={[{ options: [{ id: `long`, label: `VeryLongModelNameWithoutBreaks-42` }] }]}
          onChange={() => undefined}
          value="long"
        />,
      );

      fireEvent.click(screen.getByRole(`combobox`, { name: `Model` }));

      expect(screen.getByRole(`option`, { name: `VeryLongModelNameWithoutBreaks-42` })).toBeDefined();
    } finally {
      cleanup();
    }
  });

  it(`picks the empty option from the keyboard`, () => {
    const onChange = vi.fn();

    try {
      render(
        <Select
          ariaLabel="Way"
          groups={[
            {
              options: [
                { id: ``, label: `Auto` },
                { id: `coding`, label: `Coding` },
              ],
            },
          ]}
          onChange={onChange}
          value="coding"
        />,
      );

      const trigger = screen.getByRole(`combobox`, { name: `Way` });
      trigger.focus();
      fireEvent.keyDown(trigger, { key: `ArrowDown` });
      fireEvent.keyDown(trigger, { key: `Home` });

      const auto = screen.getByRole(`option`, { name: `Auto` });

      expect(trigger.getAttribute(`aria-activedescendant`)).toBe(auto.id);

      fireEvent.keyDown(trigger, { key: `Enter` });

      expect(onChange).toHaveBeenCalledWith(``);
    } finally {
      cleanup();
    }
  });

  it(`opens from typeahead and highlights the matching option`, () => {
    try {
      render(<Select ariaLabel="Model" groups={groups} onChange={() => undefined} placeholder="Model" value="alpha" />);

      const trigger = screen.getByRole(`combobox`, { name: `Model` });
      trigger.focus();
      fireEvent.keyDown(trigger, { key: `b` });

      expect(trigger.getAttribute(`aria-expanded`)).toBe(`true`);
      expect(trigger.getAttribute(`aria-activedescendant`)).toBe(screen.getByRole(`option`, { name: `Beta` }).id);
    } finally {
      cleanup();
    }
  });

  it(`moves the active option with arrows and skips disabled items`, () => {
    const onChange = vi.fn();

    try {
      render(<Select ariaLabel="Model" groups={groups} onChange={onChange} placeholder="Model" value="alpha" />);

      const trigger = screen.getByRole(`combobox`, { name: `Model` });
      trigger.focus();
      fireEvent.keyDown(trigger, { key: `ArrowDown` });
      fireEvent.keyDown(trigger, { key: `ArrowDown` });
      fireEvent.keyDown(trigger, { key: `Enter` });

      expect(onChange).toHaveBeenCalledWith(`beta`);
      expect(trigger.getAttribute(`aria-expanded`)).toBe(`false`);
    } finally {
      cleanup();
    }
  });
});
