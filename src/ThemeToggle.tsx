import { Check, ChevronDown, Monitor, Moon, Sun, MoonStar } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { PlusBadge } from './PlanUI'
import { THEME_CHOICES, themeChoiceLabel, themeNeedsPlus, type ThemeChoice } from './lib/theme'


function ThemeIcon({ choice, size }: { choice: ThemeChoice; size: number }) {
  if (choice === 'system') return <Monitor size={size} />
  if (choice === 'light') return <Sun size={size} />
  if (choice === 'dark') return <Moon size={size} />
  return <MoonStar size={size} />
}

/** The theme the page shows now (<html data-theme>), kept live so the switch reflects System changes too. */
function subscribeShownTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

function readShownTheme(): string {
  return document.documentElement.dataset.theme ?? 'light'
}

interface ThemeToggleProps {
  choice: ThemeChoice
  onChoose: (choice: ThemeChoice) => void
  /** Dusk is shown with a Plus badge when the device has no Plus. */
  plusLocked: boolean
  className?: string
}

/**
 * Top-bar theme switch: a visible Light | Dark pair (one click each) and a chevron that opens
 * System / Light / Dark / Dusk. On phones only the button for the other theme shows (CSS).
 */
export function ThemeToggle({ choice, onChoose, plusLocked, className = '' }: ThemeToggleProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const menuId = useId()
  const shown = useSyncExternalStore(subscribeShownTheme, readShownTheme, () => 'light')
  const isLight = shown === 'light'

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    const current = Math.max(0, THEME_CHOICES.indexOf(choice))
    itemRefs.current[current]?.focus()
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, choice])

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
  }

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter(Boolean) as HTMLButtonElement[]
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      items[(index + step + items.length) % items.length]?.focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  const label = `More themes (now ${themeChoiceLabel(choice)})`

  return (
    <div className={`theme-menu ${className}`} ref={rootRef}>
      <div className="theme-switch" role="group" aria-label="Theme">
        <button
          className="theme-switch-option"
          type="button"
          aria-pressed={isLight}
          aria-label="Light theme"
          title="Light theme"
          onClick={() => onChoose('light')}
        >
          <Sun size={16} />
        </button>
        <button
          className="theme-switch-option"
          type="button"
          aria-pressed={!isLight}
          aria-label="Dark theme"
          title="Dark theme"
          onClick={() => onChoose('dark')}
        >
          <Moon size={16} />
        </button>
        <button
          ref={buttonRef}
          className="theme-switch-more"
          type="button"
          aria-label={label}
          title={label}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((value) => !value)}
        >
          <ChevronDown size={14} />
        </button>
      </div>
      {open && (
        <div className="theme-menu-list" id={menuId} role="menu" aria-label="Theme" onKeyDown={onMenuKeyDown}>
          {THEME_CHOICES.map((option, index) => (
            <button
              key={option}
              ref={(node) => {
                itemRefs.current[index] = node
              }}
              type="button"
              role="menuitemradio"
              aria-checked={option === choice}
              className={option === choice ? 'selected' : ''}
              onClick={() => {
                close(true)
                onChoose(option)
              }}
            >
              <ThemeIcon choice={option} size={16} />
              <span>{themeChoiceLabel(option)}</span>
              {themeNeedsPlus(option) && <PlusBadge show={plusLocked} />}
              {option === choice && <Check className="theme-menu-check" size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Settings → Appearance: the same choices as a segmented control. */
export function ThemeChoiceGroup({ choice, onChoose, plusLocked }: Omit<ThemeToggleProps, 'className'>) {
  return (
    <div className="theme-choice theme-choice-four" role="radiogroup" aria-label="Choose appearance">
      {THEME_CHOICES.map((option) => (
        <button
          key={option}
          className={option === choice ? 'selected' : ''}
          type="button"
          role="radio"
          aria-checked={option === choice}
          onClick={() => onChoose(option)}
        >
          <ThemeIcon choice={option} size={15} /> {themeChoiceLabel(option)}
          {themeNeedsPlus(option) && <PlusBadge show={plusLocked} />}
        </button>
      ))}
    </div>
  )
}
