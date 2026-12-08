import type { Extension } from '@codemirror/state'
import type { Environment, LinkFormatItem, LinkFormatsConfig } from '@inkdropapp/types'
import { editor } from 'inkdrop'

import { isXURL, getEmbedURL, getThemeAppearance } from './utils.js'

const isLocal = location.protocol === 'file:'

function getXIframe(href: string, app: Environment): string {
  const frameId = 'twitter-' + Math.random()
  const src = getEmbedURL(href, frameId, isLocal, getThemeAppearance(app))
  return [
    `<iframe`,
    ` src="${src}"`,
    ` class="embed-frame"`,
    ` allowtransparency="true"></iframe>`
  ].join('')
}

function getInitialFormats(url: string, app: Environment): LinkFormatItem[] {
  if (!isXURL(url)) return []

  const content = getXIframe(url, app)
  return [
    {
      type: 'x-embed',
      label: 'X embed iframe',
      detail: '<iframe ...>',
      content,
      order: 50
    }
  ]
}

/**
 * Creates the editor extension that offers an X embed as a link format.
 *
 * @param app - The Inkdrop environment, read for the active theme appearance
 * @returns The extension to add to the editor
 */
export function xLinkFormatExtension(app: Environment): Extension {
  const config: LinkFormatsConfig = {
    getInitialFormats: url => getInitialFormats(url, app)
  }
  return editor.linkFormatsConfig.of(config)
}
