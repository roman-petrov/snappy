/* eslint-disable react/only-export-components */
/* eslint-disable functional/no-expression-statements */
import type { ReactNode } from "react";

import { ClientPluginLoaders } from "@snappy/plugins/client";
import { PluginProvider } from "@snappy/sdk/registry";
import { startApp } from "@snappy/ui";

import { AppBase } from "./AppBase";
import { AppExternalReturn, AppShake } from "./components";
import { r } from "./data";
import { ExampleDraft } from "./modules/workspace/core";
import { Routes } from "./Routes";

const AppPlugins = ({ children }: { children: ReactNode }) => (
  <PluginProvider loaders={ClientPluginLoaders}>{children}</PluginProvider>
);

ExampleDraft.remember();

startApp({
  base: AppBase.url(``),
  layerOf: pattern =>
    new Set([`/`, `settings`]).has(pattern)
      ? undefined
      : new Set([`email-verified`, `forgot-password`, `login`, `register`, `reset-password`]).has(pattern)
        ? `flip`
        : `cover`,
  modules: (
    <>
      <AppExternalReturn />
      <AppShake />
    </>
  ),
  routes: Routes,
  signedIn: r.auth,
  wrapper: AppPlugins,
});
