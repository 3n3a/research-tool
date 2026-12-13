import type { QuestionOption, SubdomainAnswer } from '../types.ts'
import { apiGet, apiPost, memo } from './client.ts'

/** The api already sorts by label depth; the table sorts on demand. */
export function querySubdomains(domain: string, source: string, signal?: AbortSignal) {
  return apiPost<SubdomainAnswer[]>('/subdomains/', { subdomain: { domain, source } }, signal)
}

export const subdomainSources = memo(() => apiGet<QuestionOption[]>('/subdomains/sources'))
