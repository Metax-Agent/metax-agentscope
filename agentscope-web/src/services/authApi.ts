export interface ScopeUser {
  id: string;
  username: string;
  nickname: string;
  email?: string;
  avatar?: string;
  status: number;
  roles: string[];
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

interface LoginData {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  user: ScopeUser;
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as ApiEnvelope<T> & { error?: string };
  if (!response.ok) {
    throw new Error(payload.message || payload.error || `请求失败（${response.status}）`);
  }
  return payload.data;
}

export async function login(
  username: string,
  password: string,
): Promise<LoginData> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return readJson<LoginData>(response);
}

export async function fetchProfile(token: string): Promise<ScopeUser> {
  const response = await fetch('/api/user/profile', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return readJson<ScopeUser>(response);
}
