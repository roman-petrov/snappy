/* eslint-disable functional/no-expression-statements */
import { Store } from "@snappy/core";
import { startApp } from "@snappy/ui";

import "./Global.scss";
import { Routes } from "./Routes";
import styles from "./Widget.module.scss";

startApp({ base: ``, cn: styles.frame, routes: Routes, signedIn: Store(false) });
