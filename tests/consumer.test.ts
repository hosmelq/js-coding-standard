import {afterAll, beforeAll, describe, expect, test} from 'bun:test'
import {cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

import {devDependencies, name, overrides} from '../package.json'

const consumer = mkdtempSync(join(tmpdir(), 'js-coding-standard-'))
const vp = join(consumer, 'node_modules/.bin/vp')

function write(file: string, content: string) {
  writeFileSync(join(consumer, file), content)
}

function run(cmd: string[], cwd = consumer) {
  const {exitCode, stderr, stdout} = Bun.spawnSync(cmd, {cwd})
  const output = stdout.toString() + stderr.toString()
  expect(exitCode, output).toBe(0)
}

function rejects(args: string[], diagnostic: RegExp) {
  const {exitCode, stderr, stdout} = Bun.spawnSync([vp, ...args], {cwd: consumer})
  const output = stdout.toString() + stderr.toString()
  expect(exitCode, output).toBe(1)
  expect(output).toMatch(diagnostic)
}

const manifest = {
  devDependencies: {
    [name]: 'file:./standard.tgz',
    vite: devDependencies.vite,
    'vite-plus': devDependencies['vite-plus'],
  },
  name: 'consumer',
  overrides,
  private: true,
  type: 'module',
}

beforeAll(() => {
  run(
    ['bun', 'pm', 'pack', '--filename', join(consumer, 'standard.tgz')],
    join(import.meta.dirname, '..'),
  )
  write('package.json', JSON.stringify(manifest, null, 2) + '\n')
  write(
    'vite.config.ts',
    `import {fmt, lint} from '@hosmelq/js-coding-standard'
import {defineConfig} from 'vite-plus'

export default defineConfig({fmt, lint})
`,
  )
  write(
    'tsconfig.json',
    '{"compilerOptions": {"jsx": "preserve", "module": "ESNext", "moduleResolution": "Bundler", "strict": true}}\n',
  )
  run(['bun', 'install', '--ignore-scripts'])
}, 60000)

afterAll(() => rmSync(consumer, {force: true, recursive: true}))

test('accepts formatted TypeScript and JSON', () => {
  write('clean.ts', "export const value = 'ok'\n")
  write('clean.json', '{"value": "ok"}\n')
  run([vp, 'fmt', '--check', 'clean.ts', 'clean.json'])
})

test.each([
  ['semicolons', "export const value = 'ok';\n"],
  ['double quotes', 'export const value = "ok"\n'],
  ['unsorted imports', "import {z} from './z'\nimport {a} from './a'\n"],
])('rejects %s', (_, source) => {
  write('format.ts', source)
  rejects(['fmt', '--check', 'format.ts'], /format\.ts/)
})

test('rejects unsorted package keys', () => {
  mkdirSync(join(consumer, 'nested'))
  write('nested/package.json', '{\n  "version": "1.0.0",\n  "name": "nested"\n}\n')
  rejects(['fmt', '--check', 'nested/package.json'], /package\.json/)
})

const button = 'declare function Button(props: {a: string; b: string}): null\n'

test('accepts clean TypeScript and JSX', () => {
  write('valid.ts', 'export const value = {a: 1, b: 2}\n')
  write('button.tsx', button + 'export const element = <Button a="a" b="b" />\n')
  run([vp, 'lint', 'valid.ts', 'button.tsx'])
})

test('loads frontend/sorted-jsx-props from the installed package', () => {
  write('props.tsx', button + 'export const element = <Button b="b" a="a" />\n')
  rejects(['lint', 'props.tsx'], /Place a before b/)
})

test.each([
  ['sort-keys', 'export const value = {b: 2, a: 1}', /sort-keys/],
  ['no-warning-comments', '// TODO: finish', /no-warning-comments/],
  ['type errors', "export const value: number = 'bad'", /not assignable/],
  [
    'unused directives',
    '// oxlint-disable-next-line sort-keys\nexport const value = 1',
    /unused.*disable/i,
  ],
] as const)('reports %s', (_, source, diagnostic) => {
  write('invalid.ts', source + '\n')
  rejects(['lint', 'invalid.ts'], diagnostic)
})

test('reports import/no-cycle', () => {
  write('a.ts', "import './b'\n")
  write('b.ts', "import './a'\n")
  rejects(['lint', 'a.ts', 'b.ts'], /no-cycle/)
})

const natives = `declare module 'react-native' {
  export const StyleSheet: {absoluteFill: object}
  export function Pressable(props: object): null
  export function View(props: object): null
}
declare module '@expo/ui' {
  export function Button(props: object): null
  export function Host(props: object): null
  export function RNHostView(props: object): null
}
`

test('asks for the Expo skills that the repository lacks', () => {
  write('natives.d.ts', natives)
  write('screen.tsx', "import {View} from 'react-native'\n\nexport const screen = <View />\n")
  rejects(['lint', 'screen.tsx'], /lacks expo-ui, expo-native-ui, expo-router, expo-design-system/)
})

describe('with the Expo skills', () => {
  beforeAll(() => {
    for (const skill of ['expo-ui', 'expo-native-ui', 'expo-router', 'expo-design-system']) {
      mkdirSync(join(consumer, '.agents/skills', skill), {recursive: true})
      write(join('.agents/skills', skill, 'SKILL.md'), '')
    }
  })

  test('accepts a native control, also when it floats over other content', () => {
    write(
      'locate.tsx',
      `import {Button, Host} from '@expo/ui'
import {View} from 'react-native'

export const locate = (
  <View>
    <Host matchContents style={{bottom: 16, position: 'absolute', right: 16}}>
      <Button label="Locate" />
    </Host>
  </View>
)
`,
    )
    run([vp, 'lint', 'locate.tsx'])
  })

  test('finds them from a package of the repository', () => {
    mkdirSync(join(consumer, 'packages/ui'), {recursive: true})
    for (const file of ['natives.d.ts', 'locate.tsx', 'tsconfig.json', 'vite.config.ts']) {
      cpSync(join(consumer, file), join(consumer, 'packages/ui', file))
    }
    run([vp, 'lint', 'locate.tsx'], join(consumer, 'packages/ui'))
  })

  test.each([
    [
      'hand-made controls',
      "import {Pressable} from 'react-native'",
      '<Pressable />',
      /Use the @expo\/ui control/,
    ],
    [
      'React Native drawn inside a native control',
      "import {RNHostView} from '@expo/ui'",
      '<RNHostView />',
      /Never to draw a button, row or field/,
    ],
    [
      'a native control laid over React Native content',
      "import {Host} from '@expo/ui'\nimport {StyleSheet} from 'react-native'",
      '<Host style={StyleSheet.absoluteFill} />',
      /still a control drawn by hand/,
    ],
  ] as const)('rejects %s', (_, imports, element, diagnostic) => {
    write('control.tsx', `${imports}\n\nexport const control = ${element}\n`)
    // On GitHub Actions the lint leaves out the message of a restricted import.
    rejects(['lint', '--format=default', 'control.tsx'], diagnostic)
  })
})
