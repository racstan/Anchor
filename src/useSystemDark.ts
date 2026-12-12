import { useEffect, useState } from 'react'
import { systemPrefersDark } from './lib/theme'

/** Whether the OS asks for dark, kept live as the OS setting changes. */
export function useSystemDark(): boolean {
  const [dark, setDark] = useState(systemPrefersDark)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!query) return
    const onChange = () => setDark(query.matches)
    onChange()
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return dark
}
