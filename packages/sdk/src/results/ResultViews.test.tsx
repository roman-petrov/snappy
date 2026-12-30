/* @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

await vi.doMock(`@snappy/app-router`, () => ({
  useRouterGo: () => vi.fn(),
  useRouterHref: () => (path: string) => path,
}));

const { ChecklistView } = await import(`./ChecklistView`);
const { documentResult } = await import(`./Results`);
const { ShortlistView } = await import(`./ShortlistView`);
const { StudyView } = await import(`./StudyView`);

describe(`Playbook results`, () => {
  it(`keeps recipe ingredients and directions attached to each card`, () => {
    const result = {
      items: [
        {
          category: `recipe` as const,
          fit: `One-pot dinner.`,
          sections: [{ items: [`300 g rice`], layout: `bullets` as const, title: `Ingredients` }],
          title: `Vegetable pilaf`,
        },
        {
          category: `recipe` as const,
          fit: `Cook without a stove.`,
          sections: [
            { items: [`Rinse the rice`, `Start the rice cooker`], layout: `steps` as const, title: `Cooking` },
          ],
          title: `Rice cooker pilaf`,
        },
      ],
      summary: `Two recipes`,
      title: `Pilaf`,
    };
    expect(
      documentResult.safeParse({
        blocks: [
          { kind: `cards`, result },
          { columns: [`Version`, `Servings`], kind: `table`, rows: [[`Vegetable`, `Four`]], title: `At a glance` },
        ],
        summary: result.summary,
        title: result.title,
      }).success,
    ).toBe(true);
    render(<ShortlistView {...result} />);
    expect(screen.queryByText(`300 g rice`)).toBeNull();
    fireEvent.click(screen.getByRole(`button`, { name: /Vegetable pilaf/u }));
    expect(screen.getByText(`300 g rice`)).toBeDefined();
    expect(screen.queryByText(`Start the rice cooker`)).toBeNull();
    fireEvent.click(screen.getByRole(`button`, { name: /Rice cooker pilaf/u }));
    expect(screen.queryByText(`300 g rice`)).toBeNull();
    expect(screen.getByText(`Start the rice cooker`)).toBeDefined();
    cleanup();
  });

  it(`surfaces film facts, genres and a linked rating only where provided`, () => {
    render(
      <ShortlistView
        items={[
          {
            category: `film`,
            facts: [{ label: `Release year`, value: `2020` }],
            fit: `Fits the brief.`,
            rating: { scale: 10, source: `Cinema index`, url: `https://example.com/rating`, value: 8.4 },
            tags: [`Drama`],
            title: `A film`,
          },
          { fit: `A shorter option.`, title: `Another film` },
        ]}
        summary="Two choices"
        title="Film night"
      />,
    );
    expect(screen.getByText(`Release year`)).toBeDefined();
    expect(screen.getByText(`Drama`)).toBeDefined();
    expect(screen.getByRole(`link`, { name: /Cinema index/u }).getAttribute(`href`)).toBe(`https://example.com/rating`);
    expect(screen.getAllByRole(`link`)).toHaveLength(1);
    cleanup();
  });

  it(`reveals a quiz explanation after choosing an answer`, () => {
    render(
      <StudyView
        points={[`A fair coin has two equally likely outcomes.`]}
        questions={[
          {
            correct: 1,
            explanation: `There are two faces.`,
            options: [`One`, `Two`, `Three`],
            question: `How many faces does the coin have?`,
          },
        ]}
        summary="A quick probability lesson."
        title="Probability"
      />,
    );
    expect(screen.queryByText(`There are two faces.`, { exact: false })).toBeNull();
    fireEvent.click(screen.getByRole(`button`, { name: `Two` }));
    expect(screen.getByText(`There are two faces.`, { exact: false })).toBeDefined();
    cleanup();
  });

  it(`restores checklist marks after the task is reopened`, () => {
    const view = (
      <ChecklistView
        groups={[{ items: [`Pack a coat`], title: `Before leaving` }]}
        summary="Weekend away"
        taskId="checklist-test"
        title="Travel plan"
      />
    );

    const first = render(view);
    fireEvent.click(screen.getByRole(`checkbox`, { name: `Pack a coat` }));
    first.unmount();
    render(view);

    expect(screen.getByRole(`checkbox`, { name: `Pack a coat` }).getAttribute(`aria-checked`)).toBe(`true`);
    cleanup();
  });
});
