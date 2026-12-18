import type { Environment } from '@inkdropapp/types'
import { logger } from 'inkdrop'

import { getTranslator } from './translator.js'

/**
 * Describes a thrown value for a notification's detail line.
 */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Builds a rejection handler that logs the error and shows it to the user, so a
 * command that fails never ends in an unhandled rejection.
 *
 * @param messageKey - The key of the notification's title in the `locales` folder
 */
export function notifyFailure(env: Environment, messageKey: string) {
  return (error: unknown) => {
    logger.error(`export-as-markdown: ${messageKey}`, error)
    env.notifications.addError(getTranslator(env)(messageKey), {
      detail: errorMessage(error),
      dismissable: true
    })
  }
}
