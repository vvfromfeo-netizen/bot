import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, Trash2, UserCheck, Users } from 'lucide-react';
import { api } from '../api';
import type { Tenant } from '../types';
import {
  Badge, Button, Card, ConfirmModal, EmptyState, ErrorBanner, PageLoader, SearchInput, SuccessBanner, cx,
} from '../ui';
import { formatDate } from '../format';

export default function TenantsPage() {
  const [items, setItems] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<Tenant | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.tenants());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить арендаторов');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (msg: string) => {
    setSuccess(msg);
    window.setTimeout(() => setSuccess((cur) => (cur === msg ? null : cur)), 3200);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((t) =>
      String(t.user_id).includes(q) ||
      String(t.flat_name || '').toLowerCase().includes(q) ||
      String(t.admin_user_id || '').includes(q)
    );
  }, [items, query]);

  const toggleActive = async (t: Tenant) => {
    setBusyId(t.user_id);
    setError(null);
    try {
      await api.setUserActive(t.user_id, !t.is_active);
      await load();
      flash(!t.is_active ? `Арендатор ${t.user_id} разблокирован` : `Арендатор ${t.user_id} заблокирован`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось изменить статус');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusyId(toDelete.user_id);
    setError(null);
    try {
      await api.deleteUser(toDelete.user_id, String(toDelete.user_id));
      setToDelete(null);
      await load();
      flash('Арендатор удалён, история квартиры сохранена');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить арендатора');
      setToDelete(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Арендаторы</h1>
        <p className="mt-0.5 text-sm text-muted">Всего: {items.length} · блокировка и удаление</p>
      </div>

      <div className="max-w-md">
        <SearchInput value={query} onChange={setQuery} placeholder="Поиск по ID, квартире или арендодателю…" />
      </div>

      <ErrorBanner message={error} />
      <SuccessBanner message={success} />

      {loading && items.length === 0 ? (
        <PageLoader />
      ) : filtered.length === 0 ? (
        <Card><EmptyState icon={<Users size={22} />} title="Арендаторы не найдены" /></Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-surface2/60 text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">Арендатор</th>
                  <th className="px-4 py-3 font-semibold">Квартира</th>
                  <th className="px-4 py-3 font-semibold">Арендодатель</th>
                  <th className="px-4 py-3 font-semibold">Создан</th>
                  <th className="px-4 py-3 font-semibold">Статус</th>
                  <th className="px-4 py-3 text-right font-semibold">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((t) => (
                  <tr key={t.user_id} className="transition hover:bg-surface2/50">
                    <td className="px-4 py-3 font-semibold">ID {t.user_id}</td>
                    <td className="px-4 py-3">
                      {t.flat_name || <span className="text-muted">не привязан</span>}
                      {t.flat_id && <span className="ml-1 text-xs text-muted">#{t.flat_id}</span>}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {t.admin_user_id ? `ID ${t.admin_user_id}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-muted">{formatDate(t.created_at)}</td>
                    <td className="px-4 py-3">
                      {t.is_active
                        ? <Badge tone="green">Активен</Badge>
                        : <Badge tone="red">Заблокирован</Badge>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={t.is_active ? <Ban size={14} /> : <UserCheck size={14} />}
                          onClick={() => toggleActive(t)}
                          loading={busyId === t.user_id && toDelete === null}
                        >
                          {t.is_active ? 'Заблокировать' : 'Разблокировать'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-dangersoft"
                          onClick={() => setToDelete(t)}
                          disabled={busyId === t.user_id}
                          aria-label="Удалить"
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-3 md:hidden">
            {filtered.map((t) => (
              <Card key={t.user_id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">ID {t.user_id}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {t.flat_name || 'Квартира не указана'}
                      {t.admin_user_id ? ` · арендодатель ${t.admin_user_id}` : ''}
                    </div>
                  </div>
                  {t.is_active
                    ? <Badge tone="green">Активен</Badge>
                    : <Badge tone="red">Заблокирован</Badge>}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted">с {formatDate(t.created_at)}</span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={t.is_active ? <Ban size={14} /> : <UserCheck size={14} />}
                      onClick={() => toggleActive(t)}
                      loading={busyId === t.user_id && toDelete === null}
                    >
                      {t.is_active ? 'Блок' : 'Разблок'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-dangersoft"
                      onClick={() => setToDelete(t)}
                      disabled={busyId === t.user_id}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <ConfirmModal
        open={toDelete !== null}
        title="Удалить арендатора?"
        danger
        loading={busyId !== null}
        confirmLabel="Удалить"
        message={
          <span>
            Арендатор <b>ID {toDelete?.user_id}</b>
            {toDelete?.flat_name ? ` (${toDelete.flat_name})` : ''} будет удалён.
            Показания и финансовые операции останутся в истории квартиры.
          </span>
        }
        onConfirm={remove}
        onClose={() => { if (busyId === null) setToDelete(null); }}
      />
    </div>
  );
}
