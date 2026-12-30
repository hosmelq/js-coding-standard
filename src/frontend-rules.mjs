import {existsSync} from 'node:fs'
import {dirname, join} from 'node:path'

import {definePlugin} from 'vite-plus/lint/plugins'

const expoSkills = ['expo-ui', 'expo-native-ui', 'expo-router', 'expo-design-system']

/**
 * Looks in the folders above too, since the lint may run in one package of the repository.
 *
 * @param {string} name
 * @param {string} directory
 * @returns {boolean}
 */
function hasSkill(name, directory) {
  const parent = dirname(directory)
  return (
    existsSync(join(directory, '.agents/skills', name, 'SKILL.md')) ||
    (parent !== directory && hasSkill(name, parent))
  )
}

export default definePlugin({
  meta: {name: 'frontend'},
  rules: {
    'expo-skills': {
      create(context) {
        return {
          ImportDeclaration(node) {
            if (!/^(react-native|@expo\/ui)($|\/)/.test(node.source.value)) return
            const missing = expoSkills.filter((name) => !hasSkill(name, context.cwd))
            if (missing.length > 0) {
              context.report({
                message: `This repository lacks ${missing.join(', ')}. At its root, run: bunx skills add expo/skills --skill ${expoSkills.join(' ')} -y. Then commit what it adds and read expo-ui.`,
                node: node.source,
              })
            }
          },
        }
      },
    },
    'no-overlay-host': {
      create(context) {
        return {
          JSXOpeningElement(node) {
            if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'Host') return
            const style = node.attributes.find(
              (attribute) => attribute.type === 'JSXAttribute' && attribute.name.name === 'style',
            )
            if (style && /absoluteFill|\binset: 0[,}]/.test(context.sourceCode.getText(style))) {
              context.report({
                message:
                  'A native control laid over React Native content is still a control drawn by hand. Put the whole button, row or field inside the Host; an icon there is Icon from @expo/ui.',
                node: style,
              })
            }
          },
        }
      },
    },
    'sorted-jsx-props': {
      create(context) {
        return {
          JSXOpeningElement(node) {
            let previous
            for (const attribute of node.attributes) {
              const name =
                attribute.type === 'JSXAttribute' && attribute.name.type === 'JSXIdentifier'
                  ? attribute.name.name
                  : undefined
              if (name !== undefined && previous !== undefined && name < previous) {
                context.report({message: `Place ${name} before ${previous}.`, node: attribute})
              }
              previous = name
            }
          },
        }
      },
    },
  },
})
