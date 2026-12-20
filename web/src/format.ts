export function formatMoney(value: number | null | undefined): string {
  const n = Number(value) || 0;
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(n);
  const parts = abs.toFixed(2).split('.');
  const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${intPart},${parts[1]} ₽`;
}

export function formatMoneySigned(value: number | null | undefined): string {
  const n = Number(value) || 0;
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${formatMoney(Math.abs(n))}`;
}

function parseDbDate(value?: string | null): Date | null {
  if (!value) return null;
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
    return new Date(s.replace(' ', 'T') + 'Z');
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  if (String(value).startsWith('9999-12-31')) return 'бессрочно';
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value}T00:00:00Z` : String(value);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
}

export function formatDateTime(value?: string | null): string {
  const d = parseDbDate(value);
  if (!d) return '—';
  return d.toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function todayIso(): string {
  // Local date of the user's device is close enough for picking a date in the form.
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(dateIso: string | null | undefined, days: number): string {
  const today = todayIso();
  const baseStr = dateIso && !String(dateIso).startsWith('9999') && dateIso > today ? dateIso : today;
  const d = new Date(`${baseStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const TX_LABELS: Record<string, string> = {
  accrual: 'Начисление',
  payment: 'Платёж',
  initial: 'Начальный баланс',
};

export const TX_TONES: Record<string, 'amber' | 'green' | 'blue' | 'gray'> = {
  accrual: 'amber',
  payment: 'green',
  initial: 'blue',
};

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fallback below */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    return false;
  }
}

export function balanceLabel(balance: number | null | undefined): string {
  const n = Number(balance) || 0;
  if (n > 0) return `долг ${formatMoney(n)}`;
  if (n < 0) return `переплата ${formatMoney(Math.abs(n))}`;
  return '0 ₽';
}
