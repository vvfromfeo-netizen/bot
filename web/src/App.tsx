import { useCallback, useEffect, useState } from 'react';
import {
  Building2, History, Home, Link2, LayoutDashboard, LogOut, RefreshCw, ShieldCheck, UserRound, Users,
} from 'lucide-react';
import { api, getInitData } from './api';
import type { Me } from './types';
import type { TabKey } from './nav';
import { Button, Card, ErrorBanner, Spinner, cx } from './ui';
import OverviewPage from './pages/Overview';
import LandlordsPage from './pages/Landlords';
import TenantsPage from './pages/Tenants';
import FlatsPage from './pages/Flats';
import HistoryPage from './pages/History';
import InvitesPage from './pages/Invites';

const TABS: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
  { key: 'overview', label: 'Обзор', icon: <LayoutDashboard size={16} /> },
  { key: 'landlords', label: 'Арендодатели', icon: <Building2 size={16} /> },
  { key: 'tenants', label: 'Арендаторы', icon: <Users size={16} /> },
  { key: 'flats', label: 'Квартиры', icon: <Home size={16} /> },
  { key: 'history', label: 'История', icon: <History size={16} /> },
  { key: 'invites', label: 'Приглашения', icon: <Link2 size={16} /> },
];

export default function App() {
  const hasInitData = !!getInitData();
  const [tab, setTab] = useState<TabKey>('overview');
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(hasInitData);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadMe = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMe(await api.me());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось получить профиль');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasInitData) loadMe();
  }, [hasInitData, loadMe]);

  if (!hasInitData) return <NoTelegram />;

  if (loading && !me) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-sm text-muted">
        <Spinner size={20} /> Загрузка панели…
      </div>
    );
  }

  if (error && !me) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-5">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2 text-base font-semibold">
            <ShieldCheck size={18} className="text-danger" /> Доступ ограничен
          </div>
          <ErrorBanner message={error} />
          <div className="mt-4 flex justify-end">
            <Button onClick={loadMe} icon={<RefreshCw size={15} />}>Повторить</Button>
          </div>
        </Card>
      </div>
    );
  }

  const initials = `${(me?.first_name || 'S')[0] || ''}${(me?.last_name || '')[0] || ''}`.toUpperCase();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 pt-4 md:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-info text-accentfg shadow-soft">
              <Building2 size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">LandLord</span>
                <span className="rounded-full bg-accentsoft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                  Super Admin
                </span>
              </div>
              <div className="truncate text-[11px] text-muted">Панель управления сервисом</div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-1.5 sm:flex">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface2 text-[11px] font-bold text-muted">
                  {initials || <UserRound size={14} />}
                </div>
                <div className="max-w-[140px] leading-tight">
                  <div className="truncate text-xs font-semibold">
                    {[me?.first_name, me?.last_name].filter(Boolean).join(' ') || `ID ${me?.user_id}`}
                  </div>
                  {me?.username && <div className="truncate text-[10px] text-muted">@{me.username}</div>}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                icon={<RefreshCw size={14} className={cx(loading && 'animate-spin')} />}
                onClick={() => { setRefreshKey((k) => k + 1); loadMe(); }}
                aria-label="Обновить"
              >
                <span className="hidden sm:inline">Обновить</span>
              </Button>
            </div>
          </div>

          <nav className="mt-3 flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cx(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm',
                  tab === t.key
                    ? 'bg-surface text-text shadow-soft'
                    : 'text-muted hover:bg-surface2 hover:text-text'
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 md:px-6">
        <div key={`${tab}-${refreshKey}`} className="anim-in">
          {tab === 'overview' && <OverviewPage onNavigate={setTab} />}
          {tab === 'landlords' && <LandlordsPage />}
          {tab === 'tenants' && <TenantsPage />}
          {tab === 'flats' && <FlatsPage />}
          {tab === 'history' && <HistoryPage />}
          {tab === 'invites' && <InvitesPage />}
        </div>
      </main>

      <footer className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 pb-6 pt-2 text-[11px] text-muted md:px-6">
        <span>LandLord · панель суперадминистратора</span>
        <span className="inline-flex items-center gap-1"><ShieldCheck size={12} /> защищено Telegram</span>
      </footer>
    </div>
  );
}

function NoTelegram() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-5">
      <Card className="p-6 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-info text-accentfg shadow-soft">
          <Building2 size={26} />
        </div>
        <h1 className="text-lg font-bold">Панель доступна через Telegram</h1>
        <p className="mt-2 text-sm text-muted">
          Откройте бота и нажмите кнопку <b>«Открыть панель»</b> в главном меню
          суперадминистратора. Вне Telegram вход не предусмотрен — это защищает данные.
        </p>
        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
          <LogOut size={13} /> Открывать в обычном браузере не нужно
        </div>
      </Card>
    </div>
  );
}
