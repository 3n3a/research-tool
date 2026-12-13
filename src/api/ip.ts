import type { IpAddr } from '../types.ts'
import { apiPost, client } from './client.ts'

export function queryIp(query: string, signal?: AbortSignal) {
  return apiPost<IpAddr>('/ip-addr/', { ip: { q: query } }, signal)
}

/** The visitor's own public address. */
export async function currentIp(signal?: AbortSignal): Promise<string> {
  return (await client.text('https://ip.enea.tech', { signal })).trim()
}
