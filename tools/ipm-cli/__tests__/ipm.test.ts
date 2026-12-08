import { IPM } from '@inkdropapp/ipm'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { getIPM } from '../src/ipm.js'

vi.mock('@inkdropapp/ipm', () => ({ IPM: vi.fn() }))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('getIPM', () => {
  it('signs requests with the given access key', () => {
    getIPM({ accessKeyId: 'id', secretAccessKey: 'secret' })

    expect(IPM).toHaveBeenCalledWith(
      expect.objectContaining({ accessKeyId: 'id', secretAccessKey: 'secret' })
    )
  })

  it('takes the app version from INKDROP_VERSION', () => {
    vi.stubEnv('INKDROP_VERSION', '6.4.0')

    getIPM({ accessKeyId: 'id', secretAccessKey: 'secret' })

    expect(IPM).toHaveBeenCalledWith(expect.objectContaining({ appVersion: '6.4.0' }))
  })
})
