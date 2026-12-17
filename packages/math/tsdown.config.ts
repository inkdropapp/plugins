import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts'],
  outDir: 'lib',
  format: ['esm'],
  minify: true,
  sourcemap: true,
  clean: true,
  outExtensions: () => ({ js: '.js' }),
  treeshake: true,
  deps: {
    neverBundle: ['react', 'react/jsx-runtime', 'inkdrop'],
    // The published plugin must be self-contained — the ipm tarball excludes
    // node_modules, so the workspace package is bundled in.
    alwaysBundle: ['@inkdropapp/math', 'katex']
  },
  outputOptions: {
    inlineDynamicImports: true
  }
})
