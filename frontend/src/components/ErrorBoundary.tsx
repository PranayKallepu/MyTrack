import { Component, type ReactNode } from 'react'

interface State {
  failed: boolean
}

/** Last line of defence: a screen that throws while drawing shows this instead of a blank page.
 * React itself reports the error in the console. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div
        role="alert"
        className="mx-auto mt-24 max-w-md rounded-lg bg-white p-6 text-center shadow"
      >
        <h1 className="text-lg font-semibold text-gray-900">Something went wrong</h1>
        <p className="mt-2 text-sm text-gray-600">
          This screen could not be drawn. Your data is safe on the server.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-md bg-primary-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-700"
        >
          Reload
        </button>
      </div>
    )
  }
}
