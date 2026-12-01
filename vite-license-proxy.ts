/// <reference types="node" />

import type { ServerResponse } from 'node:http'
import { handleLicenseRequest } from './src/lib/license-relay.js'
import { runFetchHandler } from './vite-node-adapter.js'
import type { NodeRequest } from './vite-node-adapter.js'

export function handleLicenseProxy(request: NodeRequest, response: ServerResponse): Promise<void> {
  return runFetchHandler(handleLicenseRequest, request, response)
}
