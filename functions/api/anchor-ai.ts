// Cloudflare Pages Function for /api/anchor-ai. The relay logic lives in src/lib/ai-relay.ts.
import { handleAIRequest } from '../../src/lib/ai-relay.js'

export const onRequest = ({ request }: { request: Request }): Promise<Response> => handleAIRequest(request)
