import {afterAll, beforeAll, expect, test} from 'bun:test'
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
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
