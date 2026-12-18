import type { Environment, Translator } from '@inkdropapp/types'

/** Looks up the messages in this plugin's `locales` folder. */
export function getTranslator(env: Environment): Translator {
  return env.i18n.getTranslator('export-as-markdown')
}
