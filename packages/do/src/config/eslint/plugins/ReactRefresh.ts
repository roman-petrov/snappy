import pluginReactRefresh from "eslint-plugin-react-refresh";
import { defineConfig } from "eslint/config";

/**
 * Enforces component exports that keep React Fast Refresh working.
 */

export default defineConfig([pluginReactRefresh.configs.vite]);
