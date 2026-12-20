import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban, Building2, CalendarPlus, CheckCircle2, ChevronRight, Home, Link2, Trash2, UserCheck, Users,
} from 'lucide-react';
import { api } from '../api';
import type { Landlord, LandlordDetail, Transaction } from '../types';
import {
  Badge, Button, Card, ConfirmModal, EmptyState, ErrorBanner, Field, Input, Modal, PageLoader,
  SearchInput, SuccessBanner, cx, inputClass,
} from '../ui';
import {
  TX_LABELS, TX_TONES, addDays, balanceLabel, formatDate, formatDateTime, formatMoney, todayIso,
} from '../format';
import { SubscriptionBadge } from './Overview';

export default function LandlordsPage() {
  const [items, setItems] = useState<Landlord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.landlords());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить арендодателей');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((l) => String(l.user_id).includes(q));
  }, [items, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Арендодатели</h1>
          <p className="mt-0.5 text-sm text-muted">Всего: {items.length} · управление подписками и доступом</p>
        </div>
      </div>

      <div className="max-w-md">
        <SearchInput value={query} onChange={setQuery} placeholder="Поиск по ID арендодателя…" />
      </div>

      <ErrorBanner message={error} />

      {loading && items.length === 0 ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <Card><EmptyState icon={<Building2 size={22} />} title="Арендодатели не найдены" /></Card>
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface2/60 text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">Арендодатель</th>
                  <th className="px-4 py-3 font-semibold">Подписка</th>
                  <th className="px-4 py-3 text-center font-semibold">Квартиры</th>
                  <th className="px-4 py-3 text-center font-semibold">Арендаторы</th>
                  <th className="px-4 py-3 text-right font-semibold">Баланс</th>
                  <th className="px-4 py-3 font-semibold">Доступ</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((l) => (
                  <tr
                    key={l.user_id}
                    onClick={() => setOpenId(l.user_id)}
                    className="cursor-pointer transition hover:bg-surface2/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold">ID {l.user_id}</div>
                      <div className="text-xs text-muted">с {formatDate(l.created_at)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <SubscriptionBadge active={l.subscription_active} free={l.free_plan} maxFlats={l.max_flats} />
                      {l.end_date && !l.free_plan && (
                        <div className="mt-1 text-xs text-muted">до {formatDate(l.end_date)}</div>
                      )}
                      {l.free_plan && <div className="mt-1 text-xs text-muted">1 квартира · 1 арендатор</div>}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">{l.flat_count}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{l.tenant_count}</td>
                    <td className={cx(
                      'px-4 py-3 text-right tabular-nums font-medium',
                      l.total_balance > 0 ? 'text-danger' : l.total_balance < 0 ? 'text-accent' : 'text-muted'
                    )}>
                      {balanceLabel(l.total_balance)}
                    </td>
                    <td className="px-4 py-3">
                      {l.is_active
                        ? <Badge tone="green">Активен</Badge>
                        : <Badge tone="red">Заблокирован</Badge>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ChevronRight size={18} className="ml-auto text-muted" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((l) => (
              <button key={l.user_id} onClick={() => setOpenId(l.user_id)} className="block w-full text-left">
                <Card className="p-4 transition active:scale-[.99]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">ID {l.user_id}</div>
                      <div className="text-xs text-muted">с {formatDate(l.created_at)}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <SubscriptionBadge active={l.subscription_active} free={l.free_plan} maxFlats={l.max_flats} />
                      {!l.is_active && <Badge tone="red">Заблокирован</Badge>}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1"><Home size={13} /> {l.flat_count} кв.</span>
                    <span className="inline-flex items-center gap-1"><Users size={13} /> {l.tenant_count} ар.</span>
                    <span className={cx(
                      'ml-auto font-medium',
                      l.total_balance > 0 ? 'text-danger' : l.total_balance < 0 ? 'text-accent' : 'text-muted'
                    )}>
                      {balanceLabel(l.total_balance)}
                    </span>
                  </div>
                </Card>
              </button>
            ))}
          </div>
        </>
      )}

      {openId !== null && (
        <LandlordModal
          id={openId}
          onClose={() => setOpenId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
}

function LandlordModal({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<LandlordDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [maxFlats, setMaxFlats] = useState('1');
  const [endDate, setEndDate] = useState('');
  const [savingSub, setSavingSub] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [tenantToDelete, setTenantToDelete] = useState<number | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await api.landlord(id);
      setDetail(d);
      if (d.subscription) {
        setMaxFlats(String(d.subscription.max_flats));
        setEndDate(d.subscription.free_plan ? '' : d.subscription.end_date);
      } else {
        setMaxFlats('1');
        setEndDate('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить арендодателя');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadDetail(); }, [loadDetail]);

  const flash = (msg: string) => {
    setSuccess(msg);
    setError(null);
    window.setTimeout(() => setSuccess((cur) => (cur === msg ? null : cur)), 3500);
  };

  const maxFlatsNum = Number(maxFlats);
  const isPaid = Number.isInteger(maxFlatsNum) && maxFlatsNum > 1;

  const saveSubscription = async () => {
    setError(null);
    setSuccess(null);
    if (!Number.isInteger(maxFlatsNum) || maxFlatsNum < 1 || maxFlatsNum > 1000) {
      setError('Лимит квартир — целое число от 1 до 1000.');
      return;
    }
    if (isPaid) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
        setError('Укажите дату окончания для платного тарифа.');
        return;
      }
      if (endDate < todayIso()) {
        setError('Дата окончания не может быть в прошлом.');
        return;
      }
    }
    setSavingSub(true);
    try {
      await api.updateSubscription(id, {
        end_date: isPaid ? endDate : '9999-12-31',
        max_flats: maxFlatsNum,
      });
      await loadDetail();
      onChanged();
      flash('Подписка сохранена');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить подписку');
    } finally {
      setSavingSub(false);
    }
  };

  const quickExtend = (days: number) => {
    setEndDate(addDays(endDate, days));
  };

  const toggleLandlord = async () => {
    if (!detail) return;
    setBusy(true);
    setError(null);
    try {
      await api.setUserActive(id, !detail.landlord.is_active);
      await loadDetail();
      onChanged();
      flash(detail.landlord.is_active ? 'Арендодатель заблокирован' : 'Арендодатель разблокирован');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось изменить статус');
    } finally {
      setBusy(false);
    }
  };

  const toggleTenant = async (tenantId: number, active: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await api.setUserActive(tenantId, !active);
      await loadDetail();
      onChanged();
      flash(!active ? `Арендатор ${tenantId} разблокирован` : `Арендатор ${tenantId} заблокирован`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось изменить статус арендатора');
    } finally {
      setBusy(false);
    }
  };

  const deleteLandlord = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.deleteUser(id, deleteInput.trim());
      onChanged();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить арендодателя');
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  const deleteTenant = async () => {
    if (tenantToDelete === null) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteUser(tenantToDelete, String(tenantToDelete));
      setTenantToDelete(null);
      await loadDetail();
      onChanged();
      flash('Арендатор удалён, история квартиры сохранена');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить арендатора');
      setTenantToDelete(null);
    } finally {
      setBusy(false);
    }
  };

  const sub = detail?.subscription || null;

  return (
    <>
      <Modal
        open
        wide
        onClose={onClose}
        title={`Арендодатель ID ${id}`}
        subtitle={detail ? `В системе с ${formatDate(detail.landlord.created_at)}` : 'Загрузка…'}
        footer={<div className="flex justify-end"><Button variant="subtle" onClick={onClose}>Закрыть</Button></div>}
      >
        {loading && !detail ? (
          <div className="space-y-3">
            <div className="skeleton h-20" />
            <div className="skeleton h-40" />
          </div>
        ) : !detail ? (
          <ErrorBanner message={error || 'Данные не найдены'} />
        ) : (
          <div className="space-y-5">
            <ErrorBanner message={error} />
            <SuccessBanner message={success} />

            {/* Status + actions */}
            <div className="flex flex-wrap items-center gap-2">
              {detail.landlord.is_active
                ? <Badge tone="green">Активен</Badge>
                : <Badge tone="red">Заблокирован</Badge>}
              <div className="ml-auto flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  icon={detail.landlord.is_active ? <Ban size={14} /> : <UserCheck size={14} />}
                  onClick={toggleLandlord}
                  loading={busy && !confirmDelete}
                >
                  {detail.landlord.is_active ? 'Заблокировать' : 'Разблокировать'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() => { setDeleteInput(''); setConfirmDelete(true); }}
                >
                  Удалить
                </Button>
              </div>
            </div>

            {/* Subscription */}
            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <CheckCircle2 size={16} className="text-accent" /> Подписка
                </div>
                {sub ? (
                  <div className="text-xs text-muted">
                    Сейчас: <span className="font-medium text-text">
                      {sub.free_plan ? 'Бесплатный (бессрочно)' : `${sub.active ? 'активна' : 'истекла'} до ${formatDate(sub.end_date)}`}
                    </span> · лимит {sub.max_flats}
                  </div>
                ) : (
                  <Badge tone="amber">подписка не настроена</Badge>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field
                  label="Лимит квартир"
                  hint="1 = бесплатный тариф (без срока). Больше 1 = платный тариф."
                >
                  <Input
                    type="number"
                    min={1}
                    max={1000}
                    value={maxFlats}
                    onChange={(e) => setMaxFlats(e.target.value)}
                    inputMode="numeric"
                  />
                </Field>
                <Field
                  label="Дата окончания"
                  hint={isPaid ? 'Подписка действует включительно по эту дату.' : 'Для бесплатного тарифа не требуется.'}
                >
                  <input
                    type="date"
                    min={todayIso()}
                    value={endDate}
                    disabled={!isPaid}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={cx(inputClass, !isPaid && 'opacity-50')}
                  />
                </Field>
              </div>

              {isPaid && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <CalendarPlus size={13} /> Продлить:
                  </span>
                  {[30, 90, 180, 365].map((d) => (
                    <Button key={d} variant="subtle" size="sm" onClick={() => quickExtend(d)}>
                      +{d} дн.
                    </Button>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  {isPaid && endDate ? `Итоговая дата: ${formatDate(endDate)}` : 'Действует бессрочно'}
                </span>
                <Button onClick={saveSubscription} loading={savingSub}>Сохранить подписку</Button>
              </div>
            </Card>

            {/* Flats */}
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Home size={15} className="text-muted" /> Квартиры ({detail.flats.length})
              </div>
              {detail.flats.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-xs text-muted">
                  Квартир пока нет
                </div>
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                  {detail.flats.map((f) => (
                    <div key={f.id} className="flex items-center gap-3 px-3.5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{f.name}</div>
                        <div className="text-xs text-muted">№{f.id} · создана {formatDate(f.created_at)}</div>
                      </div>
                      <div className={cx(
                        'whitespace-nowrap text-xs font-semibold tabular-nums',
                        f.balance > 0 ? 'text-danger' : f.balance < 0 ? 'text-accent' : 'text-muted'
                      )}>
                        {formatMoney(f.balance)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tenants */}
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Users size={15} className="text-muted" /> Арендаторы ({detail.tenants.length})
              </div>
              {detail.tenants.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-xs text-muted">
                  Арендаторов нет
                </div>
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                  {detail.tenants.map((t) => (
                    <div key={t.user_id} className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium">ID {t.user_id}</div>
                        <div className="text-xs text-muted">
                          {t.flat_name || 'квартира не указана'} · с {formatDate(t.created_at)}
                        </div>
                      </div>
                      {t.is_active
                        ? <Badge tone="green">Активен</Badge>
                        : <Badge tone="red">Заблокирован</Badge>}
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => toggleTenant(t.user_id, !!t.is_active)}
                        disabled={busy}
                      >
                        {t.is_active ? 'Заблокировать' : 'Разблокировать'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-danger hover:bg-dangersoft"
                        onClick={() => setTenantToDelete(t.user_id)}
                        disabled={busy}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent operations */}
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Link2 size={15} className="text-muted" /> Последние операции
              </div>
              {detail.transactions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-xs text-muted">
                  Операций нет
                </div>
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                  {detail.transactions.slice(0, 15).map((t) => (
                    <TransactionLine key={t.id} t={t} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete landlord confirmation with typed ID */}
      <Modal
        open={confirmDelete}
        onClose={() => { if (!busy) setConfirmDelete(false); }}
        title="Удалить арендодателя?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="subtle" onClick={() => setConfirmDelete(false)} disabled={busy}>Отмена</Button>
            <Button
              variant="danger"
              onClick={deleteLandlord}
              loading={busy}
              disabled={deleteInput.trim() !== String(id)}
            >
              Удалить навсегда
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-sm">
          <div className="rounded-xl bg-dangersoft px-3 py-2.5 text-danger">
            Будут удалены арендодатель, все его квартиры, показания, начисления, платежи и подписка.
            Это действие необратимо.
          </div>
          <Field label={`Введите ID ${id} для подтверждения`}>
            <Input
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
              placeholder={String(id)}
              inputMode="numeric"
              autoFocus
            />
          </Field>
        </div>
      </Modal>

      <ConfirmModal
        open={tenantToDelete !== null}
        title="Удалить арендатора?"
        danger
        loading={busy}
        confirmLabel="Удалить"
        message={
          <span>
            Арендатор <b>ID {tenantToDelete}</b> будет удалён. Показания и операции останутся в истории квартиры.
          </span>
        }
        onConfirm={deleteTenant}
        onClose={() => { if (!busy) setTenantToDelete(null); }}
      />
    </>
  );
}

export function TransactionLine({ t }: { t: Transaction }) {
  return (
    <div className="flex items-center gap-3 px-3.5 py-2.5">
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
  );
}
