import { useEffect, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'

/**
 * While `active`, makes everything on the page outside `ref` inert (no focus, no clicks, hidden
 * from screen readers), so a dialog or drawer is the only thing a keyboard or screen reader can
 * reach. It walks from the element up to <body> and marks the siblings at each level, so it works
 * wherever the dialog is rendered. Elements with `data-inert-keep` (a drawer's backdrop, the
 * toast) stay usable. Only the attributes this hook set are removed again.
 */
export function useInertOutside(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    const element = ref.current
    if (!active || !element) return
    const changed: HTMLElement[] = []
    let node: HTMLElement | null = element
    while (node && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement
      if (!parent) break
      for (const sibling of Array.from(parent.children)) {
        if (sibling === node || !(sibling instanceof HTMLElement)) continue
        if (sibling.inert || sibling.hasAttribute('data-inert-keep')) continue
        if (sibling.tagName === 'SCRIPT' || sibling.tagName === 'STYLE') continue
        sibling.inert = true
        changed.push(sibling)
      }
      node = parent
    }
    return () => {
      for (const sibling of changed) sibling.inert = false
    }
  }, [ref, active])
}

export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Keeps Tab and Shift+Tab inside `container`. Returns true when it handled the key. */
export function trapTab(event: KeyboardEvent | ReactKeyboardEvent, container: HTMLElement | null) {
  if (event.key !== 'Tab' || !container) return false
  const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter((element) => element.offsetParent !== null)
  if (focusable.length === 0) {
    event.preventDefault()
    return true
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
    event.preventDefault()
    last.focus()
    return true
  }
  if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
    event.preventDefault()
    first.focus()
    return true
  }
  return false
}
