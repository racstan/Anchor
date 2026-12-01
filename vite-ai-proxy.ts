/// <reference types="node" />

import type { ServerResponse } from 'node:http'
import { handleAIRequest } from './src/lib/ai-relay.js'
import { runFetchHandler } from './vite-node-adapter.js'
import type { NodeRequest } from './vite-node-adapter.js'

export type { ProxyPayload } from './src/lib/ai-relay.js'

export function handleAIProxy(request: NodeRequest, response: ServerResponse): Promise<void> {
  return runFetchHandler(handleAIRequest, request, response)
}
