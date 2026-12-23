import { Component, type ReactNode } from 'react'
import { ErrorState } from '@/components/ui/States'
import { Button } from '@/components/ui/Button'
import { describeStorageError } from '@/services/database/db'

interface State {
  error: unknown
}

export class RouteErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { error }
  }

  override render() {
    if (this.state.error === null) return this.props.children
    return (
      <ErrorState
        message={describeStorageError(this.state.error)}
        action={
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Recarregar
          </Button>
        }
      />
    )
  }
}
