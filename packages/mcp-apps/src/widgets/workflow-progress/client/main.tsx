/* eslint-disable functional/no-expression-statements */
import { Store } from "@snappy/core";
import { startApp } from "@snappy/ui";

import "./Global.scss";
import { Routes } from "./Routes";

startApp({ base: ``, routes: Routes, signedIn: Store(false) });
