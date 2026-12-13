import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog'

type ConfirmOptions = Omit<ConfirmDialogProps, 'onConfirm' | 'onCancel'>

/**
 * `const [confirm, confirmDialog] = useConfirm()`, then `if (!(await confirm({ ... }))) return`
 * in a handler, and render `{confirmDialog}` once. Replaces `window.confirm` with the styled dialog.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((value: boolean) => void) | null>(null)

  const confirm = useCallback((next: ConfirmOptions) => new Promise<boolean>((resolve) => {
    resolver.current?.(false)
    resolver.current = resolve
    setOptions(next)
  }), [])

  const settle = (value: boolean) => {
    resolver.current?.(value)
    resolver.current = null
    setOptions(null)
  }

  const dialog: ReactNode = options
    ? <ConfirmDialog {...options} onConfirm={() => settle(true)} onCancel={() => settle(false)} />
    : null

  return [confirm, dialog] as const
}
