import { keysToCamel, keysToSnake } from './case'

/** Shared error shape from document 4. */
export interface ApiErrorBody {
  error: { code: string; message: string; details: { field: string | null; issue: string }[] }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: ApiErrorBody['error']['details']

  constructor(status: number, body: ApiErrorBody['error']) {
    super(body.message)
    this.status = status
    this.code = body.code
    this.details = body.details
  }
}

/** Thrown when the server cannot be reached at all (network down, backend stopped). */
export class NetworkError extends Error {
  constructor() {
    super("Can't reach the server.")
  }
}

const BASE = '/api/v1'

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE + path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(keysToSnake(body)),
    })
  } catch {
    throw new NetworkError()
  }
  if (response.status === 204) return undefined as T
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    if (isErrorBody(data)) throw new ApiError(response.status, data.error)
    if (response.status >= 502 && response.status <= 504) throw new NetworkError()
    throw new ApiError(response.status, {
      code: 'unknown_error',
      message: 'Something went wrong.',
      details: [],
    })
  }
  return keysToCamel(data) as T
}

function isErrorBody(data: unknown): data is ApiErrorBody {
  return typeof data === 'object' && data !== null && 'error' in data
}
