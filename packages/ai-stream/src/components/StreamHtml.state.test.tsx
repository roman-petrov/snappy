/* @vitest-environment jsdom */
import { act, render } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { StreamHtml } from "./StreamHtml";

describe(`StreamHtml`, () => {
  it(`applies static html`, () => {
    const { container } = render(<StreamHtml html="<pre><code>static</code></pre>" />);

    expect(container.querySelector(`pre`)?.textContent).toBe(`static`);
  });

  it(`updates html in place when it changes`, () => {
    const Harness = () => {
      const [html, setHtml] = useState(`<p>first</p>`);

      return (
        <>
          <StreamHtml html={html} />
          <button
            onClick={() => {
              setHtml(`<p>second</p>`);
            }}
            type="button"
          >
            update
          </button>
        </>
      );
    };

    const { container, getByRole } = render(<Harness />);

    expect(container.querySelector(`p`)?.textContent).toBe(`first`);

    act(() => {
      getByRole(`button`, { name: `update` }).click();
    });

    expect(container.querySelector(`p`)?.textContent).toBe(`second`);
  });

  it(`upgrades plain marked code html to shiki`, () => {
    const Harness = () => {
      const [html, setHtml] = useState(`<pre><code class="language-ts">const x = 1;</code></pre>`);

      return (
        <>
          <StreamHtml html={html} />
          <button
            onClick={() => {
              setHtml(`<pre class="shiki dark-plus"><code><span style="color:#9cdcfe">const</span></code></pre>`);
            }}
            type="button"
          >
            paint
          </button>
        </>
      );
    };

    const { container, getByRole } = render(<Harness />);

    expect(container.querySelector(`pre`)?.className).toBe(``);

    act(() => {
      getByRole(`button`, { name: `paint` }).click();
    });

    expect(container.querySelector(`pre.shiki`)).not.toBeNull();
    expect(container.querySelector(`span[style]`)?.textContent).toBe(`const`);
  });
});
