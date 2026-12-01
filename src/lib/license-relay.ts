import { isLicenseAction, licenseEndpointFor, licenseFormFor } from './license-endpoints.js'

function json(status: number, payload: unknown): Response {
  return new Response(status === 204 ? null : JSON.stringify(payload), {
    status,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'content-type': 'application/json',
    },
  })
}

/**
 * Relay to Lemon Squeezy's public License API (no secret needed).
 * Accepts POST { action, license_key, instance_name?, instance_id? } and forwards only the
 * three allowed endpoints. It stores nothing and never logs keys.
 */
export async function handleLicenseRequest(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return json(204, {})
  if (request.method !== 'POST') return json(405, { error: 'The licence relay only accepts POST requests.' })

  try {
    const payload = JSON.parse(await request.text()) as Record<string, unknown>
    const action = payload.action
    if (!isLicenseAction(action)) return json(400, { error: 'Unsupported licence action.' })

    const endpoint = licenseEndpointFor(action)
    const form = licenseFormFor(action, payload)
    if (!endpoint || !form) return json(400, { error: 'The licence request is missing required fields.' })

    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { 'Access-Control-Allow-Origin': '*', 'content-type': 'application/json' },
    })
  } catch {
    return json(502, { error: 'The licence service could not be reached.' })
  }
}
