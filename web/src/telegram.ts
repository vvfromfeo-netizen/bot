import WebApp from '@twa-dev/sdk';

// The SDK reads initData from the Telegram launch hash and exposes it here.
export function getInitData(): string {
  try {
    return WebApp.initData || '';
  } catch (e) {
    return '';
  }
}

export { WebApp };
