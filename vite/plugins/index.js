import vue from '@vitejs/plugin-vue'

import createAutoImport from './auto-import'
import createSvgIcon from './svg-icon'
import createCompression from './compression'
import createSetupExtend from './setup-extend'

// vue-advanced-chat / emoji-picker 是 Web Component，需要让 Vue 编译器把它们当作自定义元素，否则会报 "Failed to resolve component"
const customElementTags = ['vue-advanced-chat', 'emoji-picker']

export default function createVitePlugins(viteEnv, isBuild = false) {
  const vitePlugins = [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => customElementTags.includes(tag)
        }
      }
    })
  ]
  vitePlugins.push(createAutoImport())
  vitePlugins.push(createSetupExtend())
  vitePlugins.push(createSvgIcon(isBuild))
  isBuild && vitePlugins.push(...createCompression(viteEnv))
  return vitePlugins
}
