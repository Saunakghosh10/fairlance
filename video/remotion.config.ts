import path from "node:path";
import { Config } from "@remotion/cli/config";

Config.overrideWebpackConfig((c) => ({
  ...c,
  resolve: { ...c.resolve, alias: { ...(c.resolve?.alias ?? {}), "@": path.join(process.cwd(), "src") } },
}));
