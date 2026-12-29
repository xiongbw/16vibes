import { styleSamples } from '../../dist/tests/fixtures/style-samples.js'
import { readFileSync } from 'node:fs'

const notices = readFileSync(new URL('../../THIRD_PARTY_NOTICES.md', import.meta.url), 'utf8')

export default {
  define: { __STYLE_SAMPLES__: JSON.stringify(styleSamples()) },
  plugins: [{
    name: 'browser-license-notices',
    enforce: 'post',
    augmentChunkHash() { return notices },
    generateBundle(_, bundle) {
      for (const asset of Object.values(bundle)) {
        if (asset.type === 'chunk') asset.code = '/*!\n' + notices + '\n*/\n' + asset.code
      }
    }
  }]
}
