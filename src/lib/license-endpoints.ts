// Pure, dependency-free helpers shared by the browser and the licence relay.
// Keeping the allow-list here lets tests cover exactly what the relay may call.

export type LicenseAction = 'activate' | 'validate' | 'deactivate'

export const LICENSE_API_BASE = 'https://api.lemonsqueezy.com/v1/licenses'

const LICENSE_ACTIONS: readonly LicenseAction[] = ['activate', 'validate', 'deactivate']

export function isLicenseAction(value: unknown): value is LicenseAction {
  return typeof value === 'string' && (LICENSE_ACTIONS as readonly string[]).includes(value)
}

/** The only three upstream URLs the relay may ever call. */
export function licenseEndpointFor(action: unknown): string | null {
  return isLicenseAction(action) ? `${LICENSE_API_BASE}/${action}` : null
}

/** Form fields each action may forward. Anything else is dropped. */
export function licenseFormFor(action: LicenseAction, input: Record<string, unknown>): URLSearchParams | null {
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const licenseKey = text(input.license_key)
  if (!licenseKey) return null

  const form = new URLSearchParams()
  form.set('license_key', licenseKey)

  if (action === 'activate') {
    const instanceName = text(input.instance_name)
    if (!instanceName) return null
    form.set('instance_name', instanceName)
  } else {
    const instanceId = text(input.instance_id)
    if (!instanceId && action === 'deactivate') return null
    if (instanceId) form.set('instance_id', instanceId)
  }

  return form
}
