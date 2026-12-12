import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleAIRequest, isAllowedTarget, RELAY_ALLOWED_HOSTS, RELAY_MAX_BODY_BYTES } from './ai-relay'
import { AI_PROVIDERS, isLoopbackUrl, shouldUseAnchorRelay } from './ai'
import { handleLicenseRequest } from './license-relay'

const post = (body: unknown) =>
  new Request('https://anchor.test/api/x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })

afterEach(() => vi.unstubAllGlobals())

describe('AI relay', () => {
  it('rejects non-POST methods', async () => {
    const response = await handleAIRequest(new Request('https://anchor.test/api/anchor-ai'))
    expect(response.status).toBe(405)
  })

  it('sends no wildcard CORS and refuses preflight', async () => {
    const response = await handleAIRequest(new Request('https://anchor.test/api/anchor-ai', { method: 'OPTIONS' }))
    expect(response.status).toBe(405)
    expect(response.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('rejects cross-origin callers', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const crossOrigin = new Request('https://anchor.test/api/anchor-ai', {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
      body: JSON.stringify({ url: 'https://api.openai.com/v1/models' }),
    })
    expect((await handleAIRequest(crossOrigin)).status).toBe(403)
    const crossSite = new Request('https://anchor.test/api/anchor-ai', {
      method: 'POST',
      headers: { 'Sec-Fetch-Site': 'cross-site' },
      body: JSON.stringify({ url: 'https://api.openai.com/v1/models' }),
    })
    expect((await handleAIRequest(crossSite)).status).toBe(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('accepts a same-origin caller', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })))
    const request = new Request('https://anchor.test/api/anchor-ai', {
      method: 'POST',
      headers: { Origin: 'https://anchor.test', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ url: 'https://api.openai.com/v1/models' }),
    })
    expect((await handleAIRequest(request)).status).toBe(200)
  })

  it('rejects non-HTTPS targets and missing URLs', async () => {
    expect((await handleAIRequest(post({ url: 'http://api.openai.com/v1' }))).status).toBe(400)
    expect((await handleAIRequest(post({}))).status).toBe(400)
    expect((await handleAIRequest(post('not json'))).status).toBe(400)
  })

  it('only reaches known AI provider hosts', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    for (const url of [
      'https://example.com/v1',
      'https://api.openai.com.evil.example/v1',
      'https://api.openai.com:8443/v1',
      'https://user:pw@api.openai.com/v1',
      'http://localhost:11434/api',
      'http://169.254.169.254/latest',
    ]) {
      expect((await handleAIRequest(post({ url }))).status).toBe(400)
    }
    expect(fetchMock).not.toHaveBeenCalled()
    expect(isAllowedTarget(new URL('https://openrouter.ai/api/v1/models'))).toBe(true)
  })

  it('covers every built-in provider host', () => {
    for (const provider of AI_PROVIDERS.filter((item) => item.baseUrl)) {
      expect(RELAY_ALLOWED_HOSTS).toContain(new URL(provider.baseUrl).hostname)
    }
  })

  it('forwards only GET and POST', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    for (const method of ['PUT', 'DELETE', 'PATCH', 'HEAD']) {
      expect((await handleAIRequest(post({ url: 'https://api.openai.com/v1/models', method }))).status).toBe(400)
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('caps the request size', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const big = 'x'.repeat(RELAY_MAX_BODY_BYTES + 1)
    expect((await handleAIRequest(post({ url: 'https://api.openai.com/v1/chat/completions', method: 'POST', body: big }))).status).toBe(413)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not follow provider redirects', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 302, headers: { location: 'https://evil.example' } }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await handleAIRequest(post({ url: 'https://api.openai.com/v1/models' }))
    expect(response.status).toBe(502)
    const [, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit]
    expect(init.redirect).toBe('manual')
  })

  it('forwards to the provider without hop-by-hop headers', async () => {
    const fetchMock = vi.fn(async () => new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await handleAIRequest(post({
      url: 'https://api.openai.com/v1/chat',
      method: 'POST',
      headers: { Authorization: 'Bearer k', Host: 'evil', 'Content-Length': '1', Cookie: 'c=1' },
      body: '{"a":1}',
    }))
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('{"ok":true}')
    const [, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit]
    expect(init.headers).toEqual({ Authorization: 'Bearer k' })
    expect(init.body).toBe('{"a":1}')
  })
})

describe('AI client routing', () => {
  it('calls loopback providers directly', () => {
    expect(isLoopbackUrl('http://localhost:11434/v1')).toBe(true)
    expect(isLoopbackUrl('http://127.0.0.1:1234/v1')).toBe(true)
    expect(isLoopbackUrl('http://[::1]:11434/v1')).toBe(true)
    expect(isLoopbackUrl('http://ollama.localhost/v1')).toBe(true)
    expect(isLoopbackUrl('https://api.openai.com/v1')).toBe(false)
    expect(shouldUseAnchorRelay('http://localhost:11434/v1/models')).toBe(false)
  })

  it('relays only hosts the relay serves', () => {
    expect(shouldUseAnchorRelay('https://openrouter.ai/api/v1/models')).toBe(true)
    expect(shouldUseAnchorRelay('http://192.168.1.20:11434/v1/models')).toBe(false)
    expect(shouldUseAnchorRelay('https://my-llm.example.com/v1/models')).toBe(false)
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
