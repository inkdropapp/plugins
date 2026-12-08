import { IPM } from '@inkdropapp/ipm'

import type { AccessKey } from './auth.js'
import { INKDROP_VERSIOON } from './consts.js'

/**
 * Get the IPM instance with authentication
 * @param accessKey The access key to sign requests with
 */
export function getIPM(accessKey: AccessKey): IPM {
  return new IPM({
    appVersion: process.env.INKDROP_VERSION || INKDROP_VERSIOON,
    accessKeyId: accessKey.accessKeyId,
    secretAccessKey: accessKey.secretAccessKey
  })
}
