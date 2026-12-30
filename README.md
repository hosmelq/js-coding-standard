# @hosmelq/js-coding-standard

Shared Vite+ formatting and linting for JavaScript, TypeScript and JSX. The private Git package ships ESM and TypeScript declarations and needs no build.

## Install

Add the dependencies to `package.json` and run `bun install` with SSH access to the repository.

```json
{
  "devDependencies": {
    "@hosmelq/js-coding-standard": "git+ssh://git@github.com/hosmelq/js-coding-standard.git#v1.1.0",
    "vite": "npm:@voidzero-dev/vite-plus-core@8.3.8001",
    "vite-plus": "1.8.0"
  },
  "overrides": {
    "vite": "npm:@voidzero-dev/vite-plus-core@8.3.8001"
  }
}
```

Use both exports in `vite.config.ts`. The lint configuration loads the JSX rule from the package.

```ts
import {fmt, lint} from '@hosmelq/js-coding-standard'
import {defineConfig} from 'vite-plus'

export default defineConfig({fmt, lint})
```

Run `bun run vp fmt --check` and `bun run vp lint`. To add project-specific settings, spread the shared configuration and any nested rules you extend.

```ts
export default defineConfig({
  fmt: {...fmt, ignorePatterns: ['public/**']},
  lint: {
    ...lint,
    rules: {...lint.rules, 'no-console': 'error'},
  },
})
```

## Expo and React Native

Files that import `react-native` or `@expo/ui` get their controls from Expo UI: the hand-made ones of `react-native` and `react-native-gesture-handler` are rejected, and so is a native control laid over React Native content. The repository has to bring the `expo-ui`, `expo-native-ui`, `expo-router` and `expo-design-system` skills, and the error gives the command. Leave their scripts out with `ignorePatterns: ['.agents/**', '.claude/**']`.

## GitHub Actions

Give `JS_CODING_STANDARD_TOKEN` read access to the contents of this repository. Disable credential persistence on the consumer's checkout step and limit the Git URL rewrite to the install step. If the step already rewrites another private Git dependency with `GIT_CONFIG_KEY_0`, increment `GIT_CONFIG_COUNT` and use the next index (`GIT_CONFIG_KEY_1` / `GIT_CONFIG_VALUE_1`).

```yaml
- name: Install dependencies
  env:
    GIT_CONFIG_COUNT: 1
    GIT_CONFIG_KEY_0: url.https://x-access-token:${{ secrets.JS_CODING_STANDARD_TOKEN }}@github.com/hosmelq/js-coding-standard.insteadOf
    GIT_CONFIG_VALUE_0: ssh://git@github.com/hosmelq/js-coding-standard
  run: bun install --frozen-lockfile
```

## Development

Run `mise install` and `bun install --frozen-lockfile`. Use `mise run fmt` to format, `mise run check` to verify formatting, lint and types, and `mise run test` to test the packed package in a temporary consumer.
