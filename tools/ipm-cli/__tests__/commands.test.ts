import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getAccessToken } from '../src/auth.js'
import { main } from '../src/index.js'
import { prompt } from '../src/input.js'
import { getIPM } from '../src/ipm.js'

vi.mock('../src/auth.js', () => ({
  getAccessToken: vi.fn(),
  getEnvAccessKey: vi.fn(() => null),
  getStoredAccessToken: vi.fn(() => null),
  openAccessKeyPage: vi.fn(),
  saveAccessToken: vi.fn()
}))
vi.mock('../src/input.js', () => ({ prompt: vi.fn() }))
vi.mock('../src/ipm.js', () => ({ getIPM: vi.fn() }))

const ACCESS_KEY = { accessKeyId: 'id', secretAccessKey: 'secret' }

const ipm = { install: vi.fn(), update: vi.fn(), unlink: vi.fn(), unpublish: vi.fn() }

function setStdinIsTTY(isTTY: boolean) {
  Object.defineProperty(process.stdin, 'isTTY', { value: isTTY, configurable: true })
}

function runCommand(...args: string[]): Promise<void> {
  vi.spyOn(process, 'argv', 'get').mockReturnValue(['node', 'ipm', ...args])
  return main()
}

const originalIsTTY = process.stdin.isTTY

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(process, 'exit').mockImplementation(((code?: number): never => {
    throw new Error(`process.exit:${code}`)
  }) as never)
  vi.mocked(getAccessToken).mockReturnValue(ACCESS_KEY)
  vi.mocked(getIPM).mockReturnValue(ipm as never)
  setStdinIsTTY(false)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
  setStdinIsTTY(originalIsTTY)
})

describe('commands without a terminal', () => {
  it('installs a package', async () => {
    await runCommand('install', 'my-plugin@1.2.3')

    expect(getIPM).toHaveBeenCalledWith(ACCESS_KEY)
    expect(ipm.install).toHaveBeenCalledWith('my-plugin', '1.2.3')
  })

  it('updates a package', async () => {
    await runCommand('update', 'my-plugin')

    expect(ipm.update).toHaveBeenCalled()
  })

  it('unlinks a package by name from dev/packages', async () => {
    await runCommand('unlink', 'my-plugin', '--dev')

    expect(ipm.unlink).toHaveBeenCalledWith('my-plugin', { dev: true })
  })

  it('unlinks the package in the current directory when the name is omitted', async () => {
    await runCommand('unlink')

    expect(ipm.unlink).toHaveBeenCalledWith(undefined, { dev: undefined })
  })

  it('exits with an error when unlinking fails', async () => {
    ipm.unlink.mockRejectedValueOnce(new Error('No linked package found'))

    await expect(runCommand('unlink', 'my-plugin')).rejects.toThrow('process.exit:1')
  })

  it('refuses to unpublish, because it cannot ask for confirmation', async () => {
    await expect(runCommand('unpublish', 'my-plugin')).rejects.toThrow('process.exit:1')

    expect(prompt).not.toHaveBeenCalled()
    expect(ipm.unpublish).not.toHaveBeenCalled()
  })

  it('unpublishes without asking when --yes is passed', async () => {
    await runCommand('unpublish', 'my-plugin@1.2.3', '--yes')

    expect(prompt).not.toHaveBeenCalled()
    expect(ipm.unpublish).toHaveBeenCalledWith('my-plugin', { version: '1.2.3' })
  })
})

describe('unpublish in a terminal', () => {
  beforeEach(() => {
    setStdinIsTTY(true)
  })

  it('unpublishes after the confirmation', async () => {
    vi.mocked(prompt).mockResolvedValue('y')

    await runCommand('unpublish', 'my-plugin')

    expect(ipm.unpublish).toHaveBeenCalledWith('my-plugin', undefined)
  })

  it('cancels when the confirmation is declined', async () => {
    vi.mocked(prompt).mockResolvedValue('')

    await runCommand('unpublish', 'my-plugin')

    expect(ipm.unpublish).not.toHaveBeenCalled()
  })
})
