/** @type {import("vite-plus/fmt").OxfmtConfig} */
export const fmt = {
  bracketSpacing: false,
  semi: false,
  singleQuote: true,
  sortImports: {
    groups: [['builtin'], ['external'], ['internal'], ['parent', 'sibling', 'index'], ['unknown']],
    internalPattern: ['#/'],
  },
  sortPackageJson: {
    sortScripts: true,
  },
}

/** @type {import("vite-plus/lint").OxlintConfig} */
export const lint = {
  jsPlugins: ['@hosmelq/js-coding-standard/frontend-rules'],
  options: {
    denyWarnings: true,
    reportUnusedDisableDirectives: 'error',
    typeAware: true,
    typeCheck: true,
  },
  plugins: ['eslint', 'import', 'jsx-a11y', 'oxc', 'promise', 'react', 'typescript', 'unicorn'],
  rules: {
    'frontend/sorted-jsx-props': 'error',
    'import/no-cycle': 'error',
    'no-warning-comments': 'error',
    'sort-keys': 'error',
  },
}
