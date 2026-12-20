import type {
  Flat, FlatDetail, Invite, Landlord, LandlordDetail, Me, Overview, SubscriptionView, Tenant, Transaction,
} from './types';
import { getInitData } from './telegram';

export { getInitData };

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Telegram-Init-Data': getInitData(),
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...options, headers });
  } catch (e) {
    throw new Error('Нет связи с сервером. Проверьте подключение.');
  }
  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    try {
      const data = await res.json();
      if (data && data.error) message = data.error;
    } catch (e) { /* ignore */ }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  me: () => request<Me>('/me'),
  overview: () => request<Overview>('/overview'),
  landlords: () => request<{ items: Landlord[] }>('/landlords').then((r) => r.items),
  landlord: (id: number) => request<LandlordDetail>(`/landlords/${id}`),
  updateSubscription: (id: number, payload: { end_date: string; max_flats: number }) =>
    request<{ subscription: SubscriptionView }>(`/landlords/${id}/subscription`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }).then((r) => r.subscription),
  tenants: () => request<{ items: Tenant[] }>('/tenants').then((r) => r.items),
  setUserActive: (id: number, active: boolean) =>
    request<{ user_id: number; is_active: boolean }>(`/users/${id}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),
  deleteUser: (id: number, confirm: string) =>
    request<{ deleted: number; role: string }>(`/users/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ confirm }),
    }),
  flats: () => request<{ items: Flat[] }>('/flats').then((r) => r.items),
  flat: (id: number) => request<FlatDetail>(`/flats/${id}`),
  history: (params: { limit?: number; type?: string; flat_id?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.limit) q.set('limit', String(params.limit));
    if (params.type) q.set('type', params.type);
    if (params.flat_id) q.set('flat_id', String(params.flat_id));
    const suffix = q.toString() ? `?${q.toString()}` : '';
    return request<{ items: Transaction[] }>(`/history${suffix}`).then((r) => r.items);
  },
  invites: () => request<{ items: Invite[] }>('/invites').then((r) => r.items),
  createInvite: (payload: { end_date?: string; max_flats?: number | null }) =>
    request<{ invite: Invite }>('/invites', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.invite),
  revokeInvite: (id: number) =>
    request<{ revoked: number }>(`/invites/${id}`, { method: 'DELETE' }),
};
