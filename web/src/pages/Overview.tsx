import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight, Building2, CreditCard, Gauge, Home, Link2, Receipt, RefreshCw, Users, Wallet,
} from 'lucide-react';
import { api } from '../api';
import type { Landlord, Overview, Transaction } from '../types';
import type { TabKey } from '../nav';
import {
  Badge, Button, Card, EmptyState, ErrorBanner, PageLoader, cx,
} from '../ui';
import { TX_LABELS, TX_TONES, balanceLabel, formatDateTime, formatMoney } from '../format';

export default function OverviewPage({ onNavigate }: { onNavigate: (tab: TabKey) => void }) {
  const [stats, setStats] = useState<Overview | null>(null);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [landlords, setLandlords] = useState<Landlord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [o, h, l] = await Promise.all([
        api.overview(),
        api.history({ limit: 8 }),
        api.landlords(),
      ]);
      setStats(o);
      setRecent(h);
      setLandlords(l);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading && !stats) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Обзор</h1>
          <p className="mt-0.5 text-sm text-muted">Сводка по сервису на текущий момент</p>
        </div>
        <Button variant="outline" size="sm" icon={<RefreshCw size={14} />} onClick={load} disabled={loading}>
          Обновить
        </Button>
      </div>

      <ErrorBanner message={error} />

      {stats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={<Building2 size={18} />}
            label="Арендодатели"
            value={String(stats.landlords)}
            hint={`активных: ${stats.activeLandlords}`}
            accent
            onClick={() => onNavigate('landlords')}
          />
          <StatCard
            icon={<Users size={18} />}
            label="Арендаторы"
            value={String(stats.tenants)}
            hint={`активных: ${stats.activeTenants}`}
            onClick={() => onNavigate('tenants')}
          />
          <StatCard
            icon={<Home size={18} />}
            label="Квартиры"
            value={String(stats.flats)}
            hint="в системе"
            onClick={() => onNavigate('flats')}
          />
          <StatCard
            icon={<CreditCard size={18} />}
            label="Активные подписки"
            value={String(stats.activeSubs)}
            hint="включая бесплатный тариф"
          />
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={<Wallet size={18} />}
            label="Общий долг"
            value={formatMoney(stats.totalDebt)}
            tone="danger"
          />
          <StatCard
            icon={<Wallet size={18} />}
            label="Переплаты"
            value={formatMoney(stats.totalOverpay)}
            tone="green"
          />
          <StatCard
            icon={<Gauge size={18} />}
            label={`Показания за ${stats.month}`}
            value={String(stats.monthReadings)}
            hint="передано за месяц"
          />
          <StatCard
            icon={<Receipt size={18} />}
            label={`Оплаты за ${stats.month}`}
            value={formatMoney(stats.monthPaid)}
            hint={`операций: ${stats.monthTransactions}`}
            tone="green"
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
            <div className="text-sm font-semibold">Последние операции</div>
            <button
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Вся история <ArrowRight size={13} />
            </button>
          </div>
          {recent.length === 0 ? (
            <EmptyState icon={<Receipt size={20} />} title="Операций пока нет" />
          ) : (
            <div className="divide-y divide-line">
              {recent.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-medium">{t.flat_name || `Квартира #${t.flat_id}`}</span>
                      <Badge tone={TX_TONES[t.type] || 'gray'}>{TX_LABELS[t.type] || t.type}</Badge>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-muted">
                      {t.month} · {formatDateTime(t.created_at)}{t.description ? ` · ${t.description}` : ''}
                    </div>
                  </div>
                  <div className={cx(
                    'whitespace-nowrap text-sm font-semibold tabular-nums',
                    t.amount > 0 ? 'text-danger' : t.amount < 0 ? 'text-accent' : 'text-muted'
                  )}>
                    {t.amount > 0 ? '+' : t.amount < 0 ? '−' : ''}{formatMoney(Math.abs(t.amount))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
            <div className="text-sm font-semibold">Арендодатели</div>
            <button
              onClick={() => onNavigate('landlords')}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Все <ArrowRight size={13} />
            </button>
          </div>
          {landlords.length === 0 ? (
            <EmptyState icon={<Building2 size={20} />} title="Арендодателей пока нет" />
          ) : (
            <div className="divide-y divide-line">
              {landlords.slice(0, 5).map((l) => (
                <button
                  key={l.user_id}
                  onClick={() => onNavigate('landlords')}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-surface2/60"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface2 text-muted">
                    <Building2 size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium">ID {l.user_id}</span>
                      {!l.is_active && <Badge tone="red">заблокирован</Badge>}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      Квартир: {l.flat_count} · арендаторов: {l.tenant_count}
                    </div>
                  </div>
                  <div className="text-right">
                    <SubscriptionBadge active={l.subscription_active} free={l.free_plan} maxFlats={l.max_flats} />
                    <div className="mt-1 text-[11px] text-muted">{balanceLabel(l.total_balance)}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="border-t border-line px-4 py-3">
            <button
              onClick={() => onNavigate('invites')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
            >
              <Link2 size={13} /> Активных приглашений: {stats ? stats.activeInvites : '—'}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function SubscriptionBadge({ active, free, maxFlats }: { active: boolean; free: boolean; maxFlats: number | null | undefined }) {
  if (maxFlats == null) return <Badge tone="gray">нет подписки</Badge>;
  if (free) return <Badge tone={active ? 'green' : 'gray'}>Бесплатный</Badge>;
  return active ? <Badge tone="green">Активна</Badge> : <Badge tone="red">Истекла</Badge>;
}

function StatCard({
  icon, label, value, hint, tone, accent, onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: 'danger' | 'green';
  accent?: boolean;
  onClick?: () => void;
}) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={cx(
        'rounded-2xl border p-4 text-left shadow-soft transition',
        accent
          ? 'border-accent/30 bg-gradient-to-br from-accentsoft to-surface'
          : 'border-line bg-surface',
        onClick && 'hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className={cx(
          'rounded-lg p-1.5',
          tone === 'danger' ? 'bg-dangersoft text-danger'
            : tone === 'green' ? 'bg-accentsoft text-accent'
              : 'bg-surface2 text-muted'
        )}>
          {icon}
        </span>
      </div>
      <div className={cx(
        'mt-2 text-xl font-bold tracking-tight tabular-nums sm:text-2xl',
        tone === 'danger' ? 'text-danger' : tone === 'green' ? 'text-accent' : 'text-text'
      )}>
        {value}
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-muted">{hint}</div>}
    </Comp>
  );
}
