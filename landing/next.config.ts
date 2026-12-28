import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  basePath: '/formal-languages',
  devIndicators: false,
  turbopack: { root: process.cwd().replace(/[\\/]landing$/, '') },
};

export default config;
