import type { PingResponse } from '../types.ts'
import { client } from './client.ts'

export function ping(signal?: AbortSignal) {
  return client.get<PingResponse>('/ping/', { signal, timeout: 10_000 })
}
