import { handleAIRequest } from '../src/lib/ai-relay.js'
import { handleLicenseRequest } from '../src/lib/license-relay.js'

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/anchor-ai') return handleAIRequest(request)
    if (pathname === '/api/license') return handleLicenseRequest(request)
    if (pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Not found.' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })
    }
    return env.ASSETS.fetch(request)
  },
}
