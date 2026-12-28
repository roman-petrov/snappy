import pluginCheckFile from "./CheckFile";
import pluginFunctional from "./Functional";
import pluginPerfectionist from "./Perfectionist";
import pluginPromise from "./Promise";
import pluginReact from "./React";
import pluginReactHooks from "./ReactHooks";
import pluginRegExp from "./RegExp";
import pluginStylistic from "./Stylistic";
import pluginTypeScriptESLint from "./TypeScriptESLint";
import pluginUnicorn from "./Unicorn";

export default [
  ...pluginStylistic,
  ...pluginPerfectionist,
  ...pluginTypeScriptESLint,
  ...pluginUnicorn,
  ...pluginFunctional,
  ...pluginCheckFile,
  ...pluginRegExp,
  ...pluginPromise,
  ...pluginReact,
  ...pluginReactHooks,
];
