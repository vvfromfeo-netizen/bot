import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, Droplets, Flame, Home, Receipt, Users, Zap } from 'lucide-react';
import { api } from '../api';
import type { Flat, FlatDetail, Tariff } from '../types';
import {
  Badge, Card, EmptyState, ErrorBanner, Modal, PageLoader, SearchInput, cx,
} from '../ui';
import { balanceLabel, formatDate, formatDateTime, formatMoney } from '../format';
import { TransactionLine } from './Landlords';

export default function FlatsPage() {
  const [items, setItems] = useState<Flat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.flats());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить квартиры');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((f) =>
      String(f.id).includes(q) ||
      f.name.toLowerCase().includes(q) ||
      String(f.admin_user_id || '').includes(q)
    );
  }, [items, query]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Квартиры</h1>
        <p className="mt-0.5 text-sm text-muted">Всего: {items.length} · просмотр тарифов, показаний и операций</p>
      </div>

      <div className="max-w-md">
        <SearchInput value={query} onChange={setQuery} placeholder="Поиск по названию, номеру или арендодателю…" />
      </div>

      <ErrorBanner message={error} />

      {loading && items.length === 0 ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <Card><EmptyState icon={<Home size={22} />} title="Квартиры не найдены" /></Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface2/60 text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">Квартира</th>
                  <th className="px-4 py-3 font-semibold">Арендодатель</th>
                  <th className="px-4 py-3 text-center font-semibold">Арендаторы</th>
                  <th className="px-4 py-3 text-right font-semibold">Баланс</th>
                  <th className="px-4 py-3 font-semibold">Аренда</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => setOpenId(f.id)}
                    className="cursor-pointer transition hover:bg-surface2/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold">{f.name}</div>
                      <div className="text-xs text-muted">№{f.id} · с {formatDate(f.created_at)}</div>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {f.admin_user_id ? `ID ${f.admin_user_id}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">
                      {f.active_tenant_count || 0} / {f.tenant_count || 0}
                    </td>
                    <td className={cx(
                      'px-4 py-3 text-right font-medium tabular-nums',
                      f.balance > 0 ? 'text-danger' : f.balance < 0 ? 'text-accent' : 'text-muted'
                    )}>
                      {balanceLabel(f.balance)}
                    </td>
                    <td className="px-4 py-3">
                      {f.rent_enabled
                        ? <Badge tone="green">{formatMoney(f.rent_amount)}</Badge>
                        : <Badge tone="gray">выключена</Badge>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ChevronRight size={18} className="ml-auto text-muted" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-3 md:hidden">
            {filtered.map((f) => (
              <button key={f.id} onClick={() => setOpenId(f.id)} className="block w-full text-left">
                <Card className="p-4 transition active:scale-[.99]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{f.name}</div>
                      <div className="text-xs text-muted">
                        №{f.id}{f.admin_user_id ? ` · арендодатель ${f.admin_user_id}` : ''}
                      </div>
                    </div>
                    <Badge tone={f.balance > 0 ? 'red' : f.balance < 0 ? 'green' : 'gray'}>
                      {balanceLabel(f.balance)}
                    </Badge>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Users size={13} /> {f.active_tenant_count || 0}/{f.tenant_count || 0}
                    </span>
                    <span>
                      Аренда: {f.rent_enabled ? formatMoney(f.rent_amount) : 'выключена'}
                    </span>
                  </div>
                </Card>
              </button>
            ))}
          </div>
        </>
      )}

      {openId !== null && <FlatModal id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

type FlatTab = 'readings' | 'tariffs' | 'transactions';

function FlatModal({ id, onClose }: { id: number; onClose: () => void }) {
  const [detail, setDetail] = useState<FlatDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<FlatTab>('readings');

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const d = await api.flat(id);
        if (alive) setDetail(d);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'Не удалось загрузить квартиру');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  const tabs: Array<{ key: FlatTab; label: string; count: number }> = detail ? [
    { key: 'readings', label: 'Показания', count: detail.readings.length },
    { key: 'tariffs', label: 'Тарифы', count: detail.tariffs.length },
    { key: 'transactions', label: 'Операции', count: detail.transactions.length },
  ] : [];

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={detail ? `${detail.flat.name} · №${detail.flat.id}` : `Квартира #${id}`}
      subtitle={detail ? `Арендодатель: ${detail.owner ? `ID ${detail.owner.user_id}` : '—'}` : 'Загрузка…'}
      footer={
        <div className="flex items-center justify-between gap-3">
          {detail && (
            <div className={cx(
              'text-sm font-semibold',
              detail.flat.balance > 0 ? 'text-danger' : detail.flat.balance < 0 ? 'text-accent' : 'text-muted'
            )}>
              Баланс: {balanceLabel(detail.flat.balance)}
            </div>
          )}
          <span />
        </div>
      }
    >
      {loading ? (
        <div className="space-y-3">
          <div className="skeleton h-24" />
          <div className="skeleton h-48" />
        </div>
      ) : error || !detail ? (
        <ErrorBanner message={error || 'Квартира не найдена'} />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <InfoTile label="Аренда" value={detail.flat.rent_enabled ? formatMoney(detail.flat.rent_amount) : 'выключена'} />
            <InfoTile label="Арендаторы" value={`${detail.tenants.filter((t) => t.is_active).length} активных из ${detail.tenants.length}`} />
            <InfoTile label="Создана" value={formatDate(detail.flat.created_at)} />
          </div>

          {detail.tenants.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Арендаторы</div>
              <div className="flex flex-wrap gap-2">
                {detail.tenants.map((t) => (
                  <span
                    key={t.user_id}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs',
                      t.is_active ? 'border-line bg-surface2 text-text' : 'border-line bg-surface2 text-muted line-through'
                    )}
                  >
                    ID {t.user_id}
                    {!t.is_active && <span className="no-underline">· заблокирован</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-1 rounded-xl bg-surface2 p-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cx(
                  'flex-1 rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-sm',
                  tab === t.key ? 'bg-surface text-text shadow-soft' : 'text-muted hover:text-text'
                )}
              >
                {t.label} <span className="opacity-60">{t.count}</span>
              </button>
            ))}
          </div>

          {tab === 'readings' && (
            detail.readings.length === 0 ? (
              <EmptyState icon={<Zap size={20} />} title="Показаний пока нет" />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-line bg-surface2/60 text-left text-xs uppercase tracking-wide text-muted">
                      <th className="px-3 py-2.5 font-semibold">Месяц</th>
                      <th className="px-3 py-2.5 text-right font-semibold"><Zap size={12} className="inline" /> Электро</th>
                      <th className="px-3 py-2.5 text-right font-semibold"><Droplets size={12} className="inline" /> Вода</th>
                      <th className="px-3 py-2.5 text-right font-semibold"><Flame size={12} className="inline" /> Газ</th>
                      <th className="px-3 py-2.5 font-semibold">Переданы</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {detail.readings.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2.5 font-medium">{r.month}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.electricity ?? '—'}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.water ?? '—'}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.gas ?? '—'}</td>
                        <td className="px-3 py-2.5 text-xs text-muted">{formatDateTime(r.submitted_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {tab === 'tariffs' && (
            detail.tariffs.length === 0 ? (
              <EmptyState icon={<Receipt size={20} />} title="Тарифы не настроены" />
            ) : (
              <div className="space-y-2.5">
                {detail.tariffs.map((tariff) => <TariffCard key={tariff.id} tariff={tariff} />)}
              </div>
            )
          )}

          {tab === 'transactions' && (
            detail.transactions.length === 0 ? (
              <EmptyState icon={<Receipt size={20} />} title="Операций пока нет" />
            ) : (
              <div className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {detail.transactions.map((t) => <TransactionLine key={t.id} t={t} />)}
              </div>
            )
          )}
        </div>
      )}
    </Modal>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface2/40 px-3.5 py-2.5">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-0.5 truncate text-sm font-semibold">{value}</div>
    </div>
  );
}

function TariffCard({ tariff }: { tariff: Tariff }) {
  const rows: Array<[string, string]> = [
    ['Вода', `${tariff.water} ₽/м³`],
    ['Электричество', `${tariff.electricity_tariff1} / ${tariff.electricity_tariff2} / ${tariff.electricity_tariff3} ₽`],
    ['Пороги электро', `${tariff.electricity_threshold1} / ${tariff.electricity_threshold2} кВт·ч`],
    ['Газ', `${tariff.gas} ₽`],
    ['ТКО', `${tariff.tko} ₽`],
    ['УК', `${tariff.uk} ₽`],
    ['Капремонт', `${tariff.caprepair} ₽`],
  ];
  return (
    <div className="rounded-xl border border-line px-3.5 py-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">Действует с {formatDate(tariff.effective_from)}</span>
        <span className="text-[11px] text-muted">#{tariff.id}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <span className="text-muted">{k}</span>
            <span className="text-right font-medium tabular-nums">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
