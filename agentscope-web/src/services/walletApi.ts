import type { ScopeWallet } from '../types/scope';

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

async function unwrap<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as ApiEnvelope<T> & { error?: string };
  if (!response.ok) {
    throw new Error(payload.message || payload.error || '额度操作失败');
  }
  return payload.data;
}

export async function adjustAdminPoints(
  token: string,
  userId: string,
  amount: number,
  reason: string,
): Promise<void> {
  const response = await fetch('/api/scope/admin/points/adjust', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId, amount, reason }),
  });
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    throw new Error(payload.message || '积分调整失败。');
  }
}

export async function fetchAdminWallets(
  token: string,
): Promise<Array<{ userId: string; points: number; quota: number; claimed: boolean; keyActive: boolean }>> {
  const response = await fetch('/api/scope/admin/points', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return unwrap(response);
}

export async function fetchWallet(token: string): Promise<ScopeWallet> {
  const response = await fetch('/api/scope/wallet', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return unwrap<ScopeWallet>(response);
}

export async function walletAction(
  token: string,
  action: 'claim' | 'redeem' | 'simulate' | 'revoke' | 'issue',
  body: Record<string, string> = {},
): Promise<ScopeWallet & { issuedKey?: string }> {
  const response = await fetch(`/api/scope/wallet/${action}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  return unwrap<ScopeWallet & { issuedKey?: string }>(response);
}
