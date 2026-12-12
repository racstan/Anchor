import { useEffect, useState } from 'react'

/**
 * A boolean kept on this device under `key` (for example a panel's collapsed state).
 * Blocked storage only loses the memory, never breaks the page.
 */
export function useStoredBoolean(key: string, fallback: boolean) {
  const [value, setValue] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem(key)
      return stored === 'true' ? true : stored === 'false' ? false : fallback
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    try {
      window.localStorage.setItem(key, String(value))
    } catch {
      // Remembering is optional when storage is unavailable.
    }
  }, [key, value])
  return [value, setValue] as const
}
