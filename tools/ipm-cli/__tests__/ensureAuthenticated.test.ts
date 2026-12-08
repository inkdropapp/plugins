import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getAccessToken, openAccessKeyPage, saveAccessToken } from '../src/auth.js'
import { ensureAuthenticated } from '../src/index.js'
import { prompt } from '../src/input.js'

vi.mock('../src/auth.js', () => ({
  getAccessToken: vi.fn(),
  getEnvAccessKey: vi.fn(() => null),
  getStoredAccessToken: vi.fn(() => null),
  openAccessKeyPage: vi.fn(),
  saveAccessToken: vi.fn()
}))
vi.mock('../src/input.js', () => ({ prompt: vi.fn() }))

const ACCESS_KEY = { accessKeyId: 'id', secretAccessKey: 'secret' }

function setStdinIsTTY(isTTY: boolean) {
  Object.defineProperty(process.stdin, 'isTTY', { value: isTTY, configurable: true })
}

function errorOutput(): string {
  return vi
    .mocked(console.error)
    .mock.calls.map(args => args.join(' '))
    .join('\n')
}

const originalIsTTY = process.stdin.isTTY

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(process, 'exit').mockImplementation(((code?: number): never => {
    throw new Error(`process.exit:${code}`)
  }) as never)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
  setStdinIsTTY(originalIsTTY)
})

describe('ensureAuthenticated', () => {
  it('resolves with the credentials without prompting', async () => {
    vi.mocked(getAccessToken).mockReturnValue(ACCESS_KEY)
    setStdinIsTTY(false)

    await expect(ensureAuthenticated()).resolves.toEqual(ACCESS_KEY)
    expect(prompt).not.toHaveBeenCalled()
    expect(openAccessKeyPage).not.toHaveBeenCalled()
  })

  it('exits instead of prompting when stdin is not a terminal', async () => {
    vi.mocked(getAccessToken).mockReturnValue(null)
    setStdinIsTTY(false)

    await expect(ensureAuthenticated()).rejects.toThrow('process.exit:1')
    expect(prompt).not.toHaveBeenCalled()
    expect(openAccessKeyPage).not.toHaveBeenCalled()
    expect(errorOutput()).toContain('INKDROP_ACCESS_KEY_ID')
    expect(errorOutput()).toContain('INKDROP_SECRET_ACCESS_KEY')
  })

  it('exits with the reason when the credentials cannot be read', async () => {
    vi.mocked(getAccessToken).mockImplementation(() => {
      throw new Error('INKDROP_SECRET_ACCESS_KEY is not set')
    })
    setStdinIsTTY(true)

    await expect(ensureAuthenticated()).rejects.toThrow('process.exit:1')
    expect(prompt).not.toHaveBeenCalled()
    expect(errorOutput()).toContain('INKDROP_SECRET_ACCESS_KEY is not set')
  })

  it('starts the configuration when stdin is a terminal', async () => {
    vi.mocked(getAccessToken).mockReturnValueOnce(null).mockReturnValue(ACCESS_KEY)
    vi.mocked(prompt).mockResolvedValue('id:secret')
    setStdinIsTTY(true)

    await expect(ensureAuthenticated()).resolves.toEqual(ACCESS_KEY)
    expect(openAccessKeyPage).toHaveBeenCalled()
    expect(saveAccessToken).toHaveBeenCalledWith('id:secret')
  })

  it('exits with the reason when the pasted token cannot be saved', async () => {
    vi.mocked(getAccessToken).mockReturnValue(null)
    vi.mocked(prompt).mockResolvedValue('only-the-key-id')
    vi.mocked(saveAccessToken).mockImplementationOnce(() => {
      throw new Error('The access token must look like <accessKeyId>:<secretAccessKey>.')
    })
    setStdinIsTTY(true)

    await expect(ensureAuthenticated()).rejects.toThrow('process.exit:1')
    expect(errorOutput()).toContain('<accessKeyId>:<secretAccessKey>')
  })

  it('exits when the saved token cannot be read back', async () => {
    vi.mocked(getAccessToken).mockReturnValue(null)
    vi.mocked(prompt).mockResolvedValue('id:secret')
    setStdinIsTTY(true)

    await expect(ensureAuthenticated()).rejects.toThrow('process.exit:1')
    expect(errorOutput()).toContain('keyring')
  })

  it('exits when the configuration gets no input', async () => {
    vi.mocked(getAccessToken).mockReturnValue(null)
    vi.mocked(prompt).mockRejectedValue(new Error('No input was given: stdin was closed.'))
    setStdinIsTTY(true)

    await expect(ensureAuthenticated()).rejects.toThrow('process.exit:1')
    expect(errorOutput()).toContain('No input was given')
  })
})
