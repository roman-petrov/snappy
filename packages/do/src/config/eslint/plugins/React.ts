import pluginReact from "eslint-plugin-react";
import { defineConfig } from "eslint/config";

export default defineConfig([{ plugins: { react: pluginReact }, settings: { react: { version: `detect` } } }]);
