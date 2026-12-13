import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { errorMessage } from './labels'

/** Not-found and load-error message with a way back (document 2, states). */
export default function ErrorState({ error, what }: { error: unknown; what: string }) {
  const notFound = error instanceof ApiError && error.status === 404
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
      <p className="text-gray-800">
        {notFound ? `This ${what} no longer exists.` : errorMessage(error)}
      </p>
      <Link
        to="/"
        className="mt-3 inline-block text-sm font-medium text-primary-600 hover:underline"
      >
        Back to Dashboard
      </Link>
    </div>
  )
}
