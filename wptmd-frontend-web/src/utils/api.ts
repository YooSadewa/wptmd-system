const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${API_BASE_URL}${path}`
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest<T>(
  path: string,
  options: Omit<RequestInit, 'body'> & { body?: unknown } = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  let requestBody: BodyInit | undefined

  if (options.body instanceof FormData) {
    requestBody = options.body
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(options.body)
  }

  const response = await fetch(resolveApiUrl(`/api/v1${path}`), {
    ...options,
    headers,
    body: requestBody,
    credentials: 'include',
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? ((await response.json()) as Record<string, unknown>) : null

  if (!response.ok) {
    const rawMsg = payload?.message
    const message = Array.isArray(rawMsg)
      ? String(rawMsg[0] ?? 'Permintaan gagal.')
      : typeof rawMsg === 'string'
        ? rawMsg
        : 'Terjadi kesalahan pada server.'
    throw new ApiError(message, response.status)
  }

  return payload as T
}
