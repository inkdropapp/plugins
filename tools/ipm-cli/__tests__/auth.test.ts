import { Entry } from '@napi-rs/keyring'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  getAccessToken,
  getEnvAccessKey,
  getStoredAccessToken,
  parseAccessToken,
  saveAccessToken
} from '../src/auth.js'

vi.mock('@napi-rs/keyring', () => ({ Entry: vi.fn() }))

const ENV_SECRET = 'env-secret-value'

const setPassword = vi.fn()

function stubKeyring(getPassword: () => string | null) {
  vi.mocked(Entry).mockImplementation(function () {
    return { getPassword, setPassword }
  } as never)
}

beforeEach(() => {
  vi.stubEnv('INKDROP_ACCESS_KEY_ID', '')
  vi.stubEnv('INKDROP_SECRET_ACCESS_KEY', '')
  stubKeyring(() => null)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('getEnvAccessKey', () => {
  it('returns the pair when both variables are set', () => {
    vi.stubEnv('INKDROP_ACCESS_KEY_ID', 'env-id')
    vi.stubEnv('INKDROP_SECRET_ACCESS_KEY', ENV_SECRET)

    expect(getEnvAccessKey()).toEqual({ accessKeyId: 'env-id', secretAccessKey: ENV_SECRET })
  })

  it('trims whitespace around the values', () => {
    vi.stubEnv('INKDROP_ACCESS_KEY_ID', ' env-id ')
    vi.stubEnv('INKDROP_SECRET_ACCESS_KEY', `${ENV_SECRET}\n`)

    expect(getEnvAccessKey()).toEqual({ accessKeyId: 'env-id', secretAccessKey: ENV_SECRET })
  })

  it('returns null when neither variable is set', () => {
    expect(getEnvAccessKey()).toBeNull()
  })

  it('names the missing secret when only the key ID is set', () => {
    vi.stubEnv('INKDROP_ACCESS_KEY_ID', 'env-id')

    expect(() => getEnvAccessKey()).toThrow(/INKDROP_SECRET_ACCESS_KEY is not set/)
  })

  it('names the missing key ID without printing the secret', () => {
    vi.stubEnv('INKDROP_SECRET_ACCESS_KEY', ENV_SECRET)

    expect(() => getEnvAccessKey()).toThrow(/INKDROP_ACCESS_KEY_ID is not set/)
    expect(() => getEnvAccessKey()).not.toThrow(new RegExp(ENV_SECRET))
  })
})

describe('getAccessToken', () => {
  it('returns the env pair without touching the keyring', () => {
    vi.stubEnv('INKDROP_ACCESS_KEY_ID', 'env-id')
    vi.stubEnv('INKDROP_SECRET_ACCESS_KEY', ENV_SECRET)
    stubKeyring(() => 'stored-id:stored-secret')

    expect(getAccessToken()).toEqual({ accessKeyId: 'env-id', secretAccessKey: ENV_SECRET })
    expect(Entry).not.toHaveBeenCalled()
  })

  it('falls back to the keyring when the variables are not set', () => {
    stubKeyring(() => 'stored-id:stored-secret')

    expect(getAccessToken()).toEqual({
      accessKeyId: 'stored-id',
      secretAccessKey: 'stored-secret'
    })
  })

  it('returns null when the keyring has no entry', () => {
    expect(getAccessToken()).toBeNull()
  })

  it('throws with the cause when the keyring cannot be read', () => {
    stubKeyring(() => {
      throw new Error('No secret service')
    })

    expect(() => getAccessToken()).toThrow(/keyring: No secret service/)
    expect(() => getAccessToken()).toThrow(/INKDROP_ACCESS_KEY_ID/)
  })

  it('does not read a broken keyring when the variables are set', () => {
    vi.stubEnv('INKDROP_ACCESS_KEY_ID', 'env-id')
    vi.stubEnv('INKDROP_SECRET_ACCESS_KEY', ENV_SECRET)
    stubKeyring(() => {
      throw new Error('No secret service')
    })

    expect(getAccessToken()).toEqual({ accessKeyId: 'env-id', secretAccessKey: ENV_SECRET })
  })

  it('throws when only one variable is set, even if the keyring has credentials', () => {
    vi.stubEnv('INKDROP_ACCESS_KEY_ID', 'env-id')
    stubKeyring(() => 'stored-id:stored-secret')

    expect(() => getAccessToken()).toThrow(/INKDROP_SECRET_ACCESS_KEY is not set/)
  })
})

describe('parseAccessToken', () => {
  it('splits the key ID from the secret', () => {
    expect(parseAccessToken('id:secret')).toEqual({ accessKeyId: 'id', secretAccessKey: 'secret' })
  })

  it('keeps colons inside the secret', () => {
    expect(parseAccessToken('id:se:cret')).toEqual({
      accessKeyId: 'id',
      secretAccessKey: 'se:cret'
    })
  })

  it.each(['id', 'id:', ':secret', ':', ''])('rejects %j', token => {
    expect(parseAccessToken(token)).toBeNull()
  })
})

describe('getStoredAccessToken', () => {
  it('treats a malformed stored token as not configured', () => {
    stubKeyring(() => 'only-the-key-id')

    expect(getStoredAccessToken()).toBeNull()
  })
})

describe('saveAccessToken', () => {
  it('saves a well-formed token', () => {
    saveAccessToken('id:secret')

    expect(setPassword).toHaveBeenCalledWith('id:secret')
  })

  it('refuses a token without a secret', () => {
    expect(() => saveAccessToken('only-the-key-id')).toThrow(/<accessKeyId>:<secretAccessKey>/)
    expect(setPassword).not.toHaveBeenCalled()
  })
})
