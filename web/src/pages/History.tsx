import { useCallback, useEffect, useState } from 'react';
import { History as HistoryIcon, Receipt } from 'lucide-react';
import { api } from '../api';
import type { Transaction } from '../types';
import { Badge, Card, EmptyState, ErrorBanner, PageLoader, cx } from '../ui';
import { TX_LABELS, TX_TONES, formatDateTime, formatMoney } from '../format';
import { TransactionLine } from './Landlords';

const FILTERS: Array<{ key: string; label: string }> = [
  { key: '', label: 'Все операции' },
  { key: 'accrual', label: 'Начисления' },
  { key: 'payment', label: 'Платежи' },
  { key: 'initial', label: 'Начальный баланс' },
];

export default function HistoryPage() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (type: string) => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.history({ limit: 200, type: type || undefined }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить историю');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(filter); }, [filter, load]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">История операций</h1>
        <p className="mt-0.5 text-sm text-muted">Начисления, платежи и начальные балансы по всем квартирам</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cx(
              'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
              filter === f.key
                ? 'border-accent bg-accentsoft text-accent'
                : 'border-line bg-surface text-muted hover:text-text'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} />

      {loading && items.length === 0 ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <Card><EmptyState icon={<HistoryIcon size={22} />} title="Операций нет" subtitle="Здесь появится история начислений и платежей." /></Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface2/60 text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">Дата</th>
                  <th className="px-4 py-3 font-semibold">Квартира</th>
                  <th className="px-4 py-3 font-semibold">Тип</th>
                  <th className="px-4 py-3 font-semibold">Месяц</th>
                  <th className="px-4 py-3 text-right font-semibold">Сумма</th>
                  <th className="px-4 py-3 font-semibold">Описание</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((t) => (
                  <tr key={t.id} className="transition hover:bg-surface2/50">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatDateTime(t.created_at)}</td>
                    <td className="px-4 py-3 font-medium">
                      {t.flat_name || `#${t.flat_id}`}
                      {t.admin_user_id && <span className="ml-1 text-xs text-muted">· ар. {t.admin_user_id}</span>}
                    </td>
                    <td className="px-4 py-3"><Badge tone={TX_TONES[t.type] || 'gray'}>{TX_LABELS[t.type] || t.type}</Badge></td>
                    <td className="px-4 py-3 text-muted">{t.month}</td>
                    <td className={cx(
                      'whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums',
                      t.amount > 0 ? 'text-danger' : t.amount < 0 ? 'text-accent' : 'text-muted'
                    )}>
                      {t.amount > 0 ? '+' : t.amount < 0 ? '−' : ''}{formatMoney(Math.abs(t.amount))}
                    </td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-xs text-muted" title={t.description || ''}>
                      {t.description || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-3 md:hidden">
            {items.slice(0, 80).map((t) => (
              <Card key={t.id}>
                <TransactionLine t={t} />
              </Card>
            ))}
            {items.length > 80 && (
              <div className="flex items-center justify-center gap-1.5 py-2 text-xs text-muted">
                <Receipt size={13} /> Показаны последние 80 из {items.length}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
