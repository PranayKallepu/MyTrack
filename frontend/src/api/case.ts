/** Converts object keys between the API's snake_case and the frontend's camelCase.
 * Only keys change; string values such as "in_progress" stay as they are. */

const toCamelKey = (key: string) => key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())
const toSnakeKey = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)

function convertKeys(value: unknown, convert: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => convertKeys(item, convert))
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [convert(key), convertKeys(inner, convert)]),
    )
  }
  return value
}

export const keysToCamel = (value: unknown) => convertKeys(value, toCamelKey)
export const keysToSnake = (value: unknown) => convertKeys(value, toSnakeKey)
