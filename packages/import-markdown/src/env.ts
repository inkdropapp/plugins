import type { Environment, Translator } from '@inkdropapp/types'

/**
 * Captures the `Environment` instance handed to `activate()` so the plugin's
 * other modules can reach it without touching the (discouraged) global
 * `inkdrop` variable.
 */
let captured: Environment | undefined

export function setEnv(env: Environment | undefined): void {
  captured = env
}

export function getEnv(): Environment {
  if (!captured) {
    throw new Error('import-markdown: env accessed before activate()')
  }
  return captured
}

/** Looks up a message in this plugin's `locales` folder. */
export const t: Translator = (key, values) =>
  getEnv().i18n.getTranslator('import-markdown')(key, values)
