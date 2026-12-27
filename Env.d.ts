/* eslint-disable @typescript-eslint/consistent-type-definitions */
declare module "*.svg" {
  const url: string;

  export default url;
}

declare module "*.scss";
declare module "*.css";

type GlobOptions = {
  base?: string;
  eager?: boolean;
  exhaustive?: boolean;
  import?: string;
  query?: Record<string, string> | string;
};

interface ImportMeta {
  glob: <T = unknown>(patterns: readonly string[] | string, options?: GlobOptions) => Record<string, T>;
}
