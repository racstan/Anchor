import { Component, type ErrorInfo, type ReactNode } from 'react'
import { buildRecoveryBackup } from './lib/workspace'

interface ErrorBoundaryState {
  error?: Error
}

function downloadRecoveryBackup(): void {
  const file = new Blob([buildRecoveryBackup(window.localStorage)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `anchor-recovery-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

/** Last line of defence: when a view crashes, keep the user's data one click away. */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = {}

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Anchor crashed', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children

    return (
      <main className="crash-screen" role="alert">
        <div className="crash-card">
          <h1>Anchor hit a problem</h1>
          <p>Your workspace is still saved on this device. Download a backup first, then reload.</p>
          <p className="crash-detail">{this.state.error.message || 'Unknown error'}</p>
          <div className="crash-actions">
            <button className="primary-button" type="button" onClick={downloadRecoveryBackup}>Download backup</button>
            <button className="secondary-button" type="button" onClick={() => window.location.reload()}>Reload Anchor</button>
          </div>
        </div>
      </main>
    )
  }
}
