import { Check, Monitor, Moon, Sun, MoonStar } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { PlusBadge } from './PlanUI'
import { THEME_CHOICES, themeChoiceLabel, themeNeedsPlus, type ThemeChoice } from './lib/theme'


function ThemeIcon({ choice, size }: { choice: ThemeChoice; size: number }) {
  if (choice === 'system') return <Monitor size={size} />
  if (choice === 'light') return <Sun size={size} />
  if (choice === 'dark') return <Moon size={size} />
  return <MoonStar size={size} />
}

interface ThemeToggleProps {
  choice: ThemeChoice
  onChoose: (choice: ThemeChoice) => void
  /** Dusk is shown with a Plus badge when the device has no Plus. */
  plusLocked: boolean
  className?: string
}

/** Top-bar theme menu: an icon for the current choice that opens System / Light / Dark / Dusk. */
export function ThemeToggle({ choice, onChoose, plusLocked, className = '' }: ThemeToggleProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const menuId = useId()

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

  const label = `Theme: ${themeChoiceLabel(choice)}`

  return (
    <div className={`theme-menu ${className}`} ref={rootRef}>
      <button
        ref={buttonRef}
        className="icon-button theme-toggle"
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <ThemeIcon choice={choice} size={18} />
      </button>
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
