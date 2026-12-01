// Fetch-style core of the AI relay. Used by the Cloudflare Pages Function and, through a Node
// adapter, by the Vite dev/preview server and the legacy Vercel function. Stores nothing, logs nothing.

export interface ProxyPayload {
  url?: string
  method?: string
  headers?: Record<string, string>
  body?: string
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
}

const DROPPED_HEADERS = ['connection', 'content-length', 'host', 'origin', 'referer']

function errorResponse(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: { message } }), {
    status,
    headers: { ...CORS_HEADERS, 'content-type': 'application/json' },
  })
}

export function isAllowedTarget(target: URL): boolean {
  return target.protocol === 'https:' ||
    (target.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]', '::1'].includes(target.hostname))
}

export async function handleAIRequest(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }
  if (request.method !== 'POST') {
    return errorResponse(405, 'The Anchor AI proxy only accepts POST requests.')
  }

  try {
    const payload = JSON.parse(await request.text()) as ProxyPayload

    if (!payload.url) return errorResponse(400, 'The provider URL is missing.')

    const target = new URL(payload.url)
    if (!isAllowedTarget(target)) return errorResponse(400, 'Only HTTPS provider URLs are allowed.')

    const headers = Object.fromEntries(
      Object.entries(payload.headers ?? {}).filter(([name]) => !DROPPED_HEADERS.includes(name.toLowerCase())),
    )
    const method = (payload.method ?? 'GET').toUpperCase()
    const body = payload.body ?? ''

    let upstream: Response
    try {
      upstream = await fetch(target, {
        method,
        headers,
        body: body && method !== 'GET' && method !== 'HEAD' ? body : undefined,
      })
    } catch (error) {
      return errorResponse(502, error instanceof Error && error.message ? error.message : 'The provider could not be reached.')
    }

    const responseHeaders: Record<string, string> = { ...CORS_HEADERS }
    const contentType = upstream.headers.get('content-type')
    if (contentType) responseHeaders['content-type'] = contentType
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
  } catch (error) {
    return errorResponse(400, error instanceof Error ? error.message : 'The AI proxy received an invalid request.')
  }
}
