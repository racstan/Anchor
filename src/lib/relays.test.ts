import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleAIRequest, isAllowedTarget } from './ai-relay'
import { handleLicenseRequest } from './license-relay'

const post = (body: unknown) =>
  new Request('https://anchor.test/api/x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })

afterEach(() => vi.unstubAllGlobals())

describe('AI relay', () => {
  it('rejects non-POST methods', async () => {
    const response = await handleAIRequest(new Request('https://anchor.test/api/anchor-ai'))
    expect(response.status).toBe(405)
  })

  it('answers CORS preflight', async () => {
    const response = await handleAIRequest(new Request('https://anchor.test/api/anchor-ai', { method: 'OPTIONS' }))
    expect(response.status).toBe(204)
  })

  it('rejects non-HTTPS targets and missing URLs', async () => {
    expect((await handleAIRequest(post({ url: 'http://example.com/v1' }))).status).toBe(400)
    expect((await handleAIRequest(post({}))).status).toBe(400)
    expect((await handleAIRequest(post('not json'))).status).toBe(400)
  })

  it('allows http only on loopback', () => {
    expect(isAllowedTarget(new URL('http://localhost:11434/api'))).toBe(true)
    expect(isAllowedTarget(new URL('http://10.0.0.1/api'))).toBe(false)
  })

  it('forwards to the provider without hop-by-hop headers', async () => {
    const fetchMock = vi.fn(async () => new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await handleAIRequest(post({
      url: 'https://api.example.com/v1/chat',
      method: 'POST',
      headers: { Authorization: 'Bearer k', Host: 'evil', 'Content-Length': '1' },
      body: '{"a":1}',
    }))
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('{"ok":true}')
    const [, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit]
    expect(init.headers).toEqual({ Authorization: 'Bearer k' })
    expect(init.body).toBe('{"a":1}')
  })
})

describe('licence relay', () => {
  it('rejects non-POST methods', async () => {
    expect((await handleLicenseRequest(new Request('https://anchor.test/api/license'))).status).toBe(405)
  })

  it('rejects actions outside the allow-list', async () => {
    expect((await handleLicenseRequest(post({ action: 'bogus' }))).status).toBe(400)
  })

  it('rejects requests missing required fields', async () => {
    expect((await handleLicenseRequest(post({ action: 'activate', license_key: 'k' }))).status).toBe(400)
  })

  it('relays an allowed action to Lemon Squeezy only', async () => {
    const fetchMock = vi.fn(async () => new Response('{"valid":true}', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await handleLicenseRequest(post({ action: 'validate', license_key: 'k' }))
    expect(response.status).toBe(200)
    expect((fetchMock.mock.calls[0] as unknown[])[0]).toBe('https://api.lemonsqueezy.com/v1/licenses/validate')
  })
})
