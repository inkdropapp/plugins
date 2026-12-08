import { PassThrough } from 'node:stream'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { prompt } from '../src/input.js'

function stubStdin(): PassThrough {
  const stdin = new PassThrough()
  vi.spyOn(process, 'stdin', 'get').mockReturnValue(stdin as never)
  vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
  return stdin
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('prompt', () => {
  it('resolves with the trimmed answer', async () => {
    const stdin = stubStdin()
    const answer = prompt('Token: ')
    stdin.end('  id:secret  \n')

    await expect(answer).resolves.toBe('id:secret')
  })

  it('rejects when stdin ends without an answer', async () => {
    const stdin = stubStdin()
    const answer = prompt('Token: ')
    stdin.end()

    await expect(answer).rejects.toThrow('No input was given')
  })
})
