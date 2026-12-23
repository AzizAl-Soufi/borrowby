import next from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

const config = [
  ...next,
  ...typescript,
  { ignores: ['.next/', 'out/', 'src/generated/', 'exercises/', 'projects/', 'next-env.d.ts', 'playwright-report/', 'test-results/'] },
];

export default config;
