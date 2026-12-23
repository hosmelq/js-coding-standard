import {definePlugin} from 'vite-plus/lint/plugins'

export default definePlugin({
  meta: {name: 'frontend'},
  rules: {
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
