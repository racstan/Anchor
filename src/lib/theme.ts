// Theme choice and resolution. The choice is what the person picked (System follows the OS live);
// the resolved theme is what <html data-theme> gets. Dusk needs Plus; Light, Dark and System never do.
import { effectiveTheme } from './plan'

export type ResolvedTheme = 'light' | 'dark' | 'dusk'
export type ThemeChoice = 'system' | ResolvedTheme

export const THEME_STORAGE_KEY = 'anchor-theme-v1'
export const THEME_CHOICES: readonly ThemeChoice[] = ['system', 'light', 'dark', 'dusk']

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'system' || value === 'light' || value === 'dark' || value === 'dusk'
}

/** What the page shows for a choice: System follows the OS; Dusk without Plus shows Dark. */
export function resolveTheme(choice: ThemeChoice, systemDark: boolean, plus: boolean): ResolvedTheme {
  const picked = choice === 'system' ? (systemDark ? 'dark' : 'light') : choice
  return effectiveTheme(picked, plus)
}

/** A choice that needs Plus before it can be applied. Only Dusk does. */
export function themeNeedsPlus(choice: ThemeChoice): boolean {
  return choice === 'dusk'
}

export function themeChoiceLabel(choice: ThemeChoice): string {
  if (choice === 'system') return 'System'
  if (choice === 'light') return 'Light'
  if (choice === 'dark') return 'Dark'
  return 'Dusk'
}

export function readStoredThemeChoice(storage: Pick<Storage, 'getItem'> | undefined): ThemeChoice {
  try {
    const stored = storage?.getItem(THEME_STORAGE_KEY)
    return isThemeChoice(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches)
}
