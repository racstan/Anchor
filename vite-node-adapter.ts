/// <reference types="node" />

import type { IncomingMessage, ServerResponse } from 'node:http'

export type NodeRequest = IncomingMessage & { body?: unknown }

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer | string) => chunks.push(Buffer.from(chunk)))
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    request.on('error', reject)
  })
}

/** Runs a fetch-style handler for a Node request (Vite dev/preview, Vercel functions). */
export async function runFetchHandler(
  handler: (request: Request) => Promise<Response>,
  request: NodeRequest,
  response: ServerResponse,
): Promise<void> {
  const method = request.method ?? 'GET'
  let body: string | undefined
  if (method !== 'GET' && method !== 'HEAD') {
    const parsed = request.body
    body = parsed === undefined ? await readBody(request) : typeof parsed === 'string' ? parsed : JSON.stringify(parsed)
  }

  const result = await handler(new Request('http://localhost/', { method, body }))

  result.headers.forEach((value, name) => response.setHeader(name, value))
  response.statusCode = result.status
  if (!result.body) {
    response.end()
    return
  }
  const reader = result.body.getReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      response.write(value)
    }
  } finally {
    response.end()
  }
}
