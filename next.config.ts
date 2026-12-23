import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

// The site is a folder of static files, so that GitHub Pages can host it.
// BASE_PATH is the folder it is served from, such as /borrowby.
export default function config(phase: string): NextConfig {
  return {
    output: 'export',
    // next dev would write an AGENTS.md into the repository.
    agentRules: false,
    experimental: { agentUpgrade: false },
    trailingSlash: true,
    // tools/notices.mjs reads the source maps to find out whose code is in the build.
    productionBrowserSourceMaps: process.env.SOURCE_MAPS === '1',
    basePath: process.env.BASE_PATH ?? '',
    env: {
      // Lets the editor link to the exercise files, which only exist next to a working copy.
      NEXT_PUBLIC_WORKSPACE: phase === PHASE_DEVELOPMENT_SERVER ? process.cwd() : '',
    },
  };
}
