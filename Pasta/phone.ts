/**
 * Normaliza telefone brasileiro para apenas dígitos nacionais (DDD + número).
 * Retorna null se for inválido.
 */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  if (d.length === 10) {
    // fixo: DDD + 8 dígitos (primeiro dígito 2-5) ou celular antigo
    return /^[1-9]\d[2-9]\d{7}$/.test(d) ? d : null;
  }
  if (d.length === 11) {
    return /^[1-9]\d9\d{8}$/.test(d) ? d : null;
  }
  return null;
}

export function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
