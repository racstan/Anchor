/// <reference types="node" />

import type { IncomingMessage, ServerResponse } from 'node:http'
import { isLicenseAction, licenseEndpointFor, licenseFormFor } from './src/lib/license-endpoints.js'

type LicenseRequest = IncomingMessage & { body?: unknown }

function readRequestBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer | string) => chunks.push(Buffer.from(chunk)))
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    request.on('error', reject)
  })
}

function sendJson(response: ServerResponse, statusCode: number, payload: unknown): void {
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  response.statusCode = statusCode
  response.setHeader('content-type', 'application/json')
  response.end(JSON.stringify(payload))
}

/**
 * Relay to Lemon Squeezy's public License API (no secret needed).
 * Accepts POST { action, license_key, instance_name?, instance_id? } and forwards only the
 * three allowed endpoints. It stores nothing and never logs keys.
 */
export async function handleLicenseProxy(request: LicenseRequest, response: ServerResponse): Promise<void> {
  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {})
    return
  }
  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'The licence relay only accepts POST requests.' })
    return
  }

  try {
    const parsed = request.body
    const raw = parsed === undefined ? await readRequestBody(request) : typeof parsed === 'string' ? parsed : JSON.stringify(parsed)
    const payload = JSON.parse(raw) as Record<string, unknown>
    const action = payload.action

    if (!isLicenseAction(action)) {
      sendJson(response, 400, { error: 'Unsupported licence action.' })
      return
    }

    const endpoint = licenseEndpointFor(action)
    const form = licenseFormFor(action, payload)
    if (!endpoint || !form) {
      sendJson(response, 400, { error: 'The licence request is missing required fields.' })
      return
    }

    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })
    const text = await upstream.text()
    response.setHeader('Access-Control-Allow-Origin', '*')
    response.statusCode = upstream.status
    response.setHeader('content-type', 'application/json')
    response.end(text)
  } catch {
    sendJson(response, 502, { error: 'The licence service could not be reached.' })
  }
}
