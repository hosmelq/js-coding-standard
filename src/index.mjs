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
    'frontend/expo-skills': 'error',
    'frontend/no-overlay-host': 'error',
    'frontend/sorted-jsx-props': 'error',
    'import/no-cycle': 'error',
    'no-restricted-imports': [
      'error',
      {
        paths: [
          ...['react-native', 'react-native-gesture-handler'].map((name) => ({
            importNames: [
              'BaseButton',
              'BorderlessButton',
              'Button',
              'Pressable',
              'RectButton',
              'Switch',
              'TextInput',
              'TouchableHighlight',
              'TouchableNativeFeedback',
              'TouchableOpacity',
              'TouchableWithoutFeedback',
            ],
            message:
              'Use the @expo/ui control in its system style. Long lists: List.ForEach recycles rows. Forms: scroll them inside the @expo/ui Host. Read the expo-ui skill. Disable this line only for what you ran and saw fail, and say what failed.',
            name,
          })),
          ...['@expo/ui', '@expo/ui/swift-ui', '@expo/ui/jetpack-compose'].map((name) => ({
            importNames: ['RNHostView'],
            message:
              'Only for content that is not a control, such as a chart. Never to draw a button, row or field: an icon inside one is Icon from @expo/ui.',
            name,
          })),
        ],
      },
    ],
    'no-warning-comments': 'error',
    'sort-keys': 'error',
  },
}
