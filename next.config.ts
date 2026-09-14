import type { NextConfig } from "next";

/**
 * Sandboxed/CI environments that block `child_process` need the build to stay
 * in-process: the TypeScript check step shells out to `tsc`, and the default
 * worker pool uses forked children. Both are bypassed with
 * `PROMPTLY_IN_PROCESS_BUILD=1` — `npm run typecheck` stays the source of truth
 * for types.
 */
const inProcessBuild = process.env.PROMPTLY_IN_PROCESS_BUILD === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Pin the workspace root: without this Next walks up to the user home folder.
  turbopack: {
    root: process.cwd(),
  },
  outputFileTracingRoot: process.cwd(),

  typescript: {
    ignoreBuildErrors: inProcessBuild,
  },

  experimental: inProcessBuild
    ? {
        cpus: 1,
        workerThreads: true,
      }
    : {},
};

export default nextConfig;
