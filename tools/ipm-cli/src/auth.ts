import { Entry } from '@napi-rs/keyring'
import open from 'open'

import {
  ACCESS_KEY_ID_ENV,
  INKDROP_ACCESS_KEY_URI,
  KEYRING_ACCOUNT,
  KEYRING_SERVICE,
  SECRET_ACCESS_KEY_ENV
} from './consts.js'

export type AccessKey = {
  accessKeyId: string
  secretAccessKey: string
}

/**
 * Get the keyring entry
 */
function getEntry(): Entry {
  return new Entry(KEYRING_SERVICE, KEYRING_ACCOUNT)
}

/**
 * Get the access key from the `INKDROP_ACCESS_KEY_ID` and
 * `INKDROP_SECRET_ACCESS_KEY` environment variables.
 * @returns The access key, or null when neither variable is set
 * @throws When only one of the two variables is set
 */
export function getEnvAccessKey(): AccessKey | null {
  const accessKeyId = process.env[ACCESS_KEY_ID_ENV]?.trim()
  const secretAccessKey = process.env[SECRET_ACCESS_KEY_ENV]?.trim()

  if (accessKeyId && secretAccessKey) {
    return { accessKeyId, secretAccessKey }
  }
  if (accessKeyId) {
    throw new Error(
      `${ACCESS_KEY_ID_ENV} is set but ${SECRET_ACCESS_KEY_ENV} is not set. Set both or neither.`
    )
  }
  if (secretAccessKey) {
    throw new Error(
      `${SECRET_ACCESS_KEY_ENV} is set but ${ACCESS_KEY_ID_ENV} is not set. Set both or neither.`
    )
  }
  return null
}

/**
 * Parse an access token of the form `<accessKeyId>:<secretAccessKey>`, as the
 * desktop app displays it.
 * @returns The access key, or null when either part is missing
 */
export function parseAccessToken(token: string): AccessKey | null {
  const separatorIndex = token.indexOf(':')
  if (separatorIndex === -1) {
    return null
  }
  const accessKeyId = token.slice(0, separatorIndex).trim()
  const secretAccessKey = token.slice(separatorIndex + 1).trim()
  return accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : null
}

/**
 * Get the access token saved in the keyring by `ipm configure`
 * @returns The access token, or null when none is saved or the saved one is malformed
 * @throws When the keyring cannot be read
 */
export function getStoredAccessToken(): AccessKey | null {
  try {
    const token = getEntry().getPassword()
    return token ? parseAccessToken(token) : null
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Could not read the access token from the keyring: ${reason}. Set ${ACCESS_KEY_ID_ENV} and ${SECRET_ACCESS_KEY_ENV} to authenticate without the keyring.`,
      { cause: error }
    )
  }
}

/**
 * Get the access token, from the environment variables when they are set and
 * from the keyring otherwise
 * @returns The access token if it exists, null otherwise
 * @throws When only one of the two environment variables is set, or the keyring cannot be read
 */
export function getAccessToken(): AccessKey | null {
  return getEnvAccessKey() ?? getStoredAccessToken()
}

/**
 * Save the access token to the keyring
 * @param token The access token to save, as `<accessKeyId>:<secretAccessKey>`
 * @throws When the token is malformed or the keyring cannot be written
 */
export function saveAccessToken(token: string): void {
  if (!parseAccessToken(token)) {
    throw new Error('The access token must look like <accessKeyId>:<secretAccessKey>.')
  }
  getEntry().setPassword(token)
}

/**
 * Open the Inkdrop desktop app to display the access key
 */
export async function openAccessKeyPage(): Promise<void> {
  await open(INKDROP_ACCESS_KEY_URI)
}
