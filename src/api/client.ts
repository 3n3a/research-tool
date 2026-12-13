import { http, HttpError, isAbort } from 'frame-js'
import type { BaseResponse } from '../types.ts'

export const client = http({ baseUrl: import.meta.env.VITE_API_URL, timeout: 60_000 })

/** POST or GET an api endpoint and unwrap its `data`. */
export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  return (await client.get<BaseResponse<T>>(path, { signal })).data
}

export async function apiPost<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  return (await client.post<BaseResponse<T>>(path, body, { signal })).data
}

/**
 * The message to show for a failed request: the details in development,
 * a generic sentence in production.
 */
export function errorMessage(error: unknown): string {
  console.error('API Error:', error)
  if (!import.meta.env.DEV) return 'An unexpected error occurred. Please try again later.'
  if (error instanceof HttpError) {
    return error.status ? `Server returned code ${error.status}, message: ${error.message}` : `Client-side error: ${error.message}`
  }
  return `Client-side error: ${(error as Error).message}`
}

/** Runs `onError` with the message for any error except an aborted request. */
export function unlessAborted(onError: (message: string) => void): (error: unknown) => void {
  return (error) => {
    if (!isAbort(error)) onError(errorMessage(error))
  }
}

/** Remembers the first successful answer, e.g. for option lists that never change. */
export function memo<T>(load: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | undefined
  return () => {
    cached ??= load().catch((error) => {
      cached = undefined
      throw error
    })
    return cached
  }
}
