/// <reference types="node" />

import type { ServerResponse } from 'node:http'
import { handleLicenseProxy } from '../vite-license-proxy.js'

export default async function handler(request: Parameters<typeof handleLicenseProxy>[0], response: ServerResponse): Promise<void> {
  await handleLicenseProxy(request, response)
}
