import type { DnsAnswer, QuestionOption, ResolveResult } from '../types.ts'
import { apiGet, apiPost, memo } from './client.ts'

export function queryDns(name: string, type: string, source: string, protocol: string, signal?: AbortSignal) {
  return apiPost<DnsAnswer[]>('/dns/', { dns: { name, type, source, protocol } }, signal)
}

/** Liveness of up to 100 hostnames; the api caches answers per resolver. */
export function resolveNames(names: string[], source: string, signal?: AbortSignal) {
  return apiPost<ResolveResult[]>('/dns/resolve', { resolve: { names, source } }, signal)
}

export const dnsTypes = memo(() => apiGet<QuestionOption[]>('/dns/types'))
export const dnsSources = memo(() => apiGet<QuestionOption[]>('/dns/sources'))
export const dnsProtocols = memo(() => apiGet<QuestionOption[]>('/dns/protocols'))
