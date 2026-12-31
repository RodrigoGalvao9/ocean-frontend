/** Seconds to wait from a `Retry-After` header (numeric form only), or null. */
export function parseRetryAfter(value: string | null): number | null {
  if (!value) return null
  const seconds = Number(value.trim())
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null
}

/**
 * User-facing message for a failed API response. `detail` is what the API sent, if anything;
 * 413 and 429 get fixed wording because the API text for them is terse or technical.
 */
export function httpErrorMessage(
  status: number,
  retryAfterSeconds: number | null,
  detail?: string,
): string {
  if (status === 429) {
    const wait =
      retryAfterSeconds === null
        ? 'alguns instantes'
        : `${retryAfterSeconds} ${retryAfterSeconds === 1 ? 'segundo' : 'segundos'}`
    return `Muitas mensagens em pouco tempo. Tente de novo em ${wait}.`
  }
  if (status === 413) {
    return 'A mensagem é grande demais. Encurte o texto ou divida em partes menores.'
  }
  return detail || `A requisição à API falhou (${status}).`
}
