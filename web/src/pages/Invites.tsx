import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Link2, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import type { Invite } from '../types';
import {
  Badge, Button, Card, ConfirmModal, EmptyState, ErrorBanner, Field, Input, PageLoader, SuccessBanner, inputClass, cx,
} from '../ui';
import { copyText, formatDate, formatDateTime, todayIso } from '../format';

export default function InvitesPage() {
  const [items, setItems] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [endDate, setEndDate] = useState('');
  const [maxFlats, setMaxFlats] = useState('');
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<Invite | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [toRevoke, setToRevoke] = useState<Invite | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.invites());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить приглашения');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (msg: string) => {
    setSuccess(msg);
    window.setTimeout(() => setSuccess((cur) => (cur === msg ? null : cur)), 3200);
  };

  const copy = async (invite: Invite) => {
    const ok = await copyText(invite.link);
    if (ok) {
      setCopiedId(invite.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === invite.id ? null : cur)), 1800);
    } else {
      setError('Не удалось скопировать ссылку. Выделите её вручную.');
    }
  };

  const create = async () => {
    setError(null);
    setSuccess(null);
    const maxNum = maxFlats.trim() === '' ? null : Number(maxFlats);
    if (maxNum !== null && (!Number.isInteger(maxNum) || maxNum < 1 || maxNum > 1000)) {
      setError('Лимит квартир — целое число от 1 до 1000 или оставьте пустым.');
      return;
    }
    if (maxNum !== null && maxNum > 1) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
        setError('Для платного тарифа укажите дату окончания.');
        return;
      }
      if (endDate < todayIso()) {
        setError('Дата окончания не может быть в прошлом.');
        return;
      }
    }
    setCreating(true);
    try {
      const invite = await api.createInvite({
        end_date: maxNum !== null && maxNum > 1 ? endDate : undefined,
        max_flats: maxNum,
      });
      setCreated(invite);
      setEndDate('');
      setMaxFlats('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось создать приглашение');
    } finally {
      setCreating(false);
    }
  };

  const revoke = async () => {
    if (!toRevoke) return;
    setBusy(true);
    setError(null);
    try {
      await api.revokeInvite(toRevoke.id);
      setToRevoke(null);
      await load();
      flash('Приглашение отозвано');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось отозвать приглашение');
      setToRevoke(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Приглашения арендодателей</h1>
        <p className="mt-0.5 text-sm text-muted">Ссылка действует 7 дней · активных: {items.length}</p>
      </div>

      <ErrorBanner message={error} />
      <SuccessBanner message={success} />

      <Card className="p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <Plus size={16} className="text-accent" /> Новое приглашение
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Лимит квартир" hint="Пусто или 1 — бесплатный тариф (1 квартира). Больше 1 — платный тариф.">
            <Input
              type="number"
              min={1}
              max={1000}
              value={maxFlats}
              onChange={(e) => setMaxFlats(e.target.value)}
              placeholder="например, 3"
              inputMode="numeric"
            />
          </Field>
          <Field label="Дата окончания подписки" hint="Нужна только для платного тарифа (лимит > 1).">
            <input
              type="date"
              min={todayIso()}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="mt-3 flex justify-end">
          <Button onClick={create} loading={creating} icon={<Link2 size={15} />}>
            Создать ссылку
          </Button>
        </div>

        {created && (
          <div className="mt-4 rounded-xl border border-accent/30 bg-accentsoft p-3">
            <div className="text-xs font-semibold text-accent">Ссылка создана</div>
            <div className="mt-1.5 break-all rounded-lg bg-surface px-3 py-2 font-mono text-xs text-text">
              {created.link}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-xs text-muted">
                {created.sub_max_flats && created.sub_max_flats > 1
                  ? `Платный тариф: до ${formatDate(created.sub_end_date)}, лимит ${created.sub_max_flats}`
                  : 'Бесплатный тариф: 1 квартира и 1 арендатор'}
              </span>
              <Button variant="outline" size="sm" icon={<Copy size={14} />} onClick={() => copy(created)}>
                Копировать
              </Button>
            </div>
          </div>
        )}
      </Card>

      {loading && items.length === 0 ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <Card><EmptyState icon={<Link2 size={22} />} title="Активных приглашений нет" subtitle="Создайте ссылку, чтобы пригласить арендодателя." /></Card>
      ) : (
        <div className="space-y-3">
          {items.map((inv) => {
            const paid = !!(inv.sub_max_flats && inv.sub_max_flats > 1);
            return (
              <Card key={inv.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">Приглашение #{inv.id}</span>
                      {paid
                        ? <Badge tone="blue">Платный · до {formatDate(inv.sub_end_date)} · лимит {inv.sub_max_flats}</Badge>
                        : <Badge tone="green">Бесплатный тариф</Badge>}
                    </div>
                    <div className="mt-1.5 break-all rounded-lg border border-line bg-surface2/50 px-3 py-2 font-mono text-[11px] text-muted">
                      {inv.link}
                    </div>
                    <div className="mt-1.5 text-xs text-muted">
                      Создано {formatDateTime(inv.created_at)} · действует до {formatDateTime(inv.expires_at)}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" icon={copiedId === inv.id ? <Check size={14} /> : <Copy size={14} />} onClick={() => copy(inv)}>
                      {copiedId === inv.id ? 'Скопировано' : 'Копировать'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-dangersoft"
                      onClick={() => setToRevoke(inv)}
                      aria-label="Отозвать"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={toRevoke !== null}
        title="Отозвать приглашение?"
        danger
        loading={busy}
        confirmLabel="Отозвать"
        message={<span>Ссылка <b>#{toRevoke?.id}</b> перестанет работать. Уже зарегистрированные пользователи не пострадают.</span>}
        onConfirm={revoke}
        onClose={() => { if (!busy) setToRevoke(null); }}
      />
    </div>
  );
}
