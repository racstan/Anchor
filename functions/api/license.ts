// Cloudflare Pages Function for /api/license. The relay logic lives in src/lib/license-relay.ts.
import { handleLicenseRequest } from '../../src/lib/license-relay.js'

export const onRequest = ({ request }: { request: Request }): Promise<Response> => handleLicenseRequest(request)
