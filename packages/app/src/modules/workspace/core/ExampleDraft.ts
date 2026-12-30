/* eslint-disable functional/no-expression-statements */
import { _ } from "@snappy/core";
import { Language } from "@snappy/ui";
import { WorkspaceExamples } from "@snappy/workspace-examples";

const key = `snappy.workspace.example`;
const exampleParameter = `example`;
const current = () => new URLSearchParams(window.location.search).get(exampleParameter);

const remember = () => {
  const id = current();
  if (!WorkspaceExamples.valid(id)) {
    return;
  }

  _.attempt(() => window.sessionStorage.setItem(key, id));
};

const stored = () => _.attempt(() => window.sessionStorage.getItem(key));
const read = () => WorkspaceExamples.get(current() ?? stored() ?? ``, Language.locale());

const clear = () => {
  _.attempt(() => window.sessionStorage.removeItem(key));
  const url = new URL(window.location.href);
  if (url.searchParams.has(exampleParameter)) {
    url.searchParams.delete(exampleParameter);
    window.history.replaceState(window.history.state, ``, url);
  }
};

export const ExampleDraft = { clear, read, remember };
