// Fetch-style core of the AI relay. Used by the Cloudflare Pages Function and, through a Node
// adapter, by the Vite dev/preview server and the legacy Vercel function. Stores nothing, logs nothing.
//
// The relay is not an open proxy: it serves only same-origin callers, forwards only GET/POST over
// HTTPS to the AI provider hosts below, caps the request size and never follows redirects.

export interface ProxyPayload {
  url?: string
  method?: string
  headers?: Record<string, string>
  body?: string
}

/**
 * Hosts the relay forwards to: every built-in provider in `AI_PROVIDERS` (ai.ts, checked by a test)
 * plus common OpenAI-compatible hosts people use with the Custom provider. Any other custom host is
 * called straight from the browser instead.
 */
export const RELAY_ALLOWED_HOSTS: readonly string[] = [
  'opencode.ai',
  'integrate.api.nvidia.com',
  'openrouter.ai',
  'api.mistral.ai',
  'api.cloudflare.com',
  'api.openai.com',
  'generativelanguage.googleapis.com',
  'api.anthropic.com',
  'api.groq.com',
  'api.together.xyz',
  'api.deepseek.com',
  'api.x.ai',
  'api.fireworks.ai',
]

export const RELAY_ALLOWED_METHODS: readonly string[] = ['GET', 'POST']

/** Largest relay request accepted, in bytes (the JSON envelope including the provider body). */
export const RELAY_MAX_BODY_BYTES = 2 * 1024 * 1024

const BASE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

const DROPPED_HEADERS = ['connection', 'content-length', 'host', 'origin', 'referer', 'cookie']

function errorResponse(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: { message } }), {
    status,
    headers: { ...BASE_HEADERS, 'content-type': 'application/json' },
  })
}

/** True when the relay may forward to this URL: HTTPS, default port, one of the allowed hosts. */
export function isAllowedTarget(target: URL): boolean {
  return target.protocol === 'https:' &&
    target.port === '' &&
    target.username === '' &&
    target.password === '' &&
    RELAY_ALLOWED_HOSTS.includes(target.hostname.toLowerCase())
}

/** Only same-origin browser calls: a cross-site Origin or Sec-Fetch-Site is refused. */
function isSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    return origin === new URL(request.url).origin
  } catch {
    return false
  }
}

export async function handleAIRequest(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return errorResponse(405, 'The Anchor AI proxy only accepts POST requests.')
  }
  if (!isSameOrigin(request)) {
    return errorResponse(403, 'The Anchor AI proxy only serves Anchor itself.')
  }

  const declaredLength = Number(request.headers.get('content-length') ?? '0')
  if (declaredLength > RELAY_MAX_BODY_BYTES) {
    return errorResponse(413, 'The request is too large for the AI proxy.')
  }

  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).length > RELAY_MAX_BODY_BYTES) {
      return errorResponse(413, 'The request is too large for the AI proxy.')
    }
    const payload = JSON.parse(raw) as ProxyPayload

    if (!payload.url) return errorResponse(400, 'The provider URL is missing.')

    const target = new URL(payload.url)
    if (!isAllowedTarget(target)) return errorResponse(400, 'The AI proxy only reaches known AI provider hosts over HTTPS.')

    const method = (payload.method ?? 'GET').toUpperCase()
    if (!RELAY_ALLOWED_METHODS.includes(method)) return errorResponse(400, 'The AI proxy only forwards GET and POST.')

    const headers = Object.fromEntries(
      Object.entries(payload.headers ?? {}).filter(([name]) => !DROPPED_HEADERS.includes(name.toLowerCase())),
    )
    const body = typeof payload.body === 'string' ? payload.body : ''

    let upstream: Response
    try {
      upstream = await fetch(target, {
        method,
        headers,
        body: body && method === 'POST' ? body : undefined,
        redirect: 'manual',
      })
    } catch (error) {
      return errorResponse(502, error instanceof Error && error.message ? error.message : 'The provider could not be reached.')
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      return errorResponse(502, 'The provider answered with a redirect, which the AI proxy does not follow.')
    }

    const responseHeaders: Record<string, string> = { ...BASE_HEADERS }
    const contentType = upstream.headers.get('content-type')
    if (contentType) responseHeaders['content-type'] = contentType
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
  } catch (error) {
    return errorResponse(400, error instanceof Error ? error.message : 'The AI proxy received an invalid request.')
  }
}
