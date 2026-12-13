import type { WhoisInfo } from '../types.ts'
import { apiPost } from './client.ts'

/** RDAP, or classic whois for tlds without it, looked up by the api. */
export function queryWhois(domain: string, signal?: AbortSignal) {
  return apiPost<WhoisInfo>('/whois/', { whois: { domain } }, signal)
}
