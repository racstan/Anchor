import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { trapTab, useInertOutside } from './useInertOutside'

export interface ConfirmDialogProps {
  title: string
  eyebrow?: string
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  /** `danger` for deletes and resets: the confirm button is red. */
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Anchor's one confirm dialog, in place of the browser's `window.confirm`. Built on the Modal
 * pattern: the page behind is inert, focus starts on the safe choice (Cancel), Tab stays inside,
 * Escape cancels, and focus goes back to the control that opened it.
 */
export function ConfirmDialog({
  title,
  eyebrow = 'Please confirm',
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'primary',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId()
  const bodyId = useId()
  const backdropRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))
  useInertOutside(backdropRef)

  useEffect(() => {
    cancelRef.current?.focus()
    return () => { window.setTimeout(() => { if (opener?.isConnected) opener.focus() }, 0) }
  }, [opener])

  return (
    <div
      ref={backdropRef}
      className="modal-backdrop confirm-backdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel() }}
    >
      <div
        ref={cardRef}
        className="modal-card confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={children ? bodyId : undefined}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onCancel()
            return
          }
          trapTab(event, cardRef.current)
        }}
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 id={titleId}>{title}</h2>
          </div>
        </div>
        {children && <div className="confirm-dialog-body" id={bodyId}>{children}</div>}
        <div className="modal-actions">
          <button ref={cancelRef} className="secondary-button" type="button" onClick={onCancel}>{cancelLabel}</button>
          <button className={`primary-button ${tone === 'danger' ? 'danger-button' : ''}`.trim()} type="button" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
