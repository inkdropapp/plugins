import type { Extension } from '@codemirror/state'
import type { Environment } from '@inkdropapp/types'
import { markdownRenderer } from 'inkdrop'

import { youtubeLinkFormatExtension } from './link-format.js'
import { youtubeProvider, PROVIDER_ID } from './youtube.js'

class InkdropPlugin {
  private extension: Extension | null = null

  activate(app: Environment) {
    markdownRenderer.embeddings.register(youtubeProvider)

    this.extension = youtubeLinkFormatExtension()
    app.onEditorLoad(() => {
      app.commands.dispatch(document.body, 'editor:add-extension', {
        extension: this.extension
      })
    })
  }

  deactivate(app: Environment) {
    markdownRenderer.embeddings.unregister(PROVIDER_ID)

    if (this.extension) {
      app.commands.dispatch(document.body, 'editor:remove-extension', {
        extension: this.extension
      })
      this.extension = null
    }
  }
}

const plugin = new InkdropPlugin()
export default plugin
