import type { Extension } from '@codemirror/state'
import type { Environment } from '@inkdropapp/types'
import { logger, markdownRenderer } from 'inkdrop'

import { xLinkFormatExtension } from './link-format.js'
import { createXProvider, PROVIDER_ID } from './x.js'

const ALLOWED_SCHEMES = ['https:', 'http:']

function isSafeUri(uri: string): boolean {
  try {
    const parsed = new URL(uri)
    return ALLOWED_SCHEMES.includes(parsed.protocol)
  } catch {
    return false
  }
}

class InkdropPlugin {
  private extension: Extension | null = null
  private env: Environment | null = null

  activate(app: Environment) {
    this.env = app
    markdownRenderer.embeddings.register(createXProvider(app))
    window.addEventListener('message', this.handleMessageFromFrame, false)

    this.extension = xLinkFormatExtension(app)
    app.onEditorLoad(() => {
      app.commands.dispatch(document.body, 'editor:add-extension', {
        extension: this.extension
      })
    })
  }

  deactivate(app: Environment) {
    markdownRenderer.embeddings.unregister(PROVIDER_ID)
    window.removeEventListener('message', this.handleMessageFromFrame, false)

    if (this.extension) {
      app.commands.dispatch(document.body, 'editor:remove-extension', {
        extension: this.extension
      })
      this.extension = null
    }
    this.env = null
  }

  handleMessageFromFrame = (event: MessageEvent) => {
    const { data } = event
    if (data instanceof Object) {
      switch (data.message) {
        case 'embed:open-external': {
          const { uri } = data
          if (!uri || !isSafeUri(uri)) break
          const appDelegate = this.env?.appDelegate
          if (typeof appDelegate?.openExternal === 'function') {
            appDelegate.openExternal(uri).catch((error: unknown) => {
              logger.error('Failed to open the link:', error)
            })
          } else if ((window as any).inkdrop.sendMessageToNative) {
            ;(window as any).inkdrop.sendMessageToNative({
              message: 'core:open-link',
              params: { uri }
            })
          }
          break
        }
      }
    }
  }
}

const plugin = new InkdropPlugin()
export default plugin
