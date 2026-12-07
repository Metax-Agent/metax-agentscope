import type { ScopeContent } from '../types/scope';

/**
 * 第一版前端先读取只读内容接口。
 * 后端接口尚未迁移完成时，开发环境回退到原离线包导出的内容快照。
 */
async function authorizedRequest<T>(
  path: string,
  token: string,
  body: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const payload = (await response.json()) as {
    code: number;
    message: string;
    data: T;
  };
  if (!response.ok) {
    throw new Error(payload.message || '提交失败，请稍后重试。');
  }
  return payload.data;
}

export function createShare(
  token: string,
  input: {
    title: string;
    projectId: string;
    body: string;
    experienceType: string;
  },
): Promise<{ id: string }> {
  return authorizedRequest('/api/scope/shares', token, input);
}

export function createQuestion(
  token: string,
  input: {
    targetKind: 'project' | 'share';
    targetId: string;
    question: string;
  },
): Promise<{ id: string }> {
  return authorizedRequest('/api/scope/questions', token, input);
}

export async function updateScopeProject(
  token: string,
  projectId: string,
  input: {
    title: string;
    category: string;
    description: string;
    version: string;
    sourceUrl: string;
    body: string;
  },
): Promise<unknown> {
  return authorizedRequest(
    `/api/scope/admin/projects/${encodeURIComponent(projectId)}`,
    token,
    input,
  );
}

export async function setFeaturedEnabled(
  token: string,
  featuredId: string,
  enabled: boolean,
): Promise<void> {
  const response = await fetch(
    `/api/scope/admin/featured/${encodeURIComponent(featuredId)}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ enabled }),
    },
  );
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    throw new Error(payload.message || '更新精选失败。');
  }
}

export async function fetchAuditLogs(
  token: string,
): Promise<Array<{ id: number; actorName: string; action: string; target: string; detail?: string; createdAt: string }>> {
  const response = await fetch('/api/scope/admin/audit', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = (await response.json()) as { data: Array<{ id: number; actorName: string; action: string; target: string; detail?: string; createdAt: string }> };
  if (!response.ok) throw new Error('加载操作记录失败。');
  return payload.data;
}

export async function deleteScopeQuestion(
  token: string,
  questionId: string,
): Promise<void> {
  const response = await fetch(
    `/api/scope/admin/questions/${encodeURIComponent(questionId)}`,
    { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
  );
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    throw new Error(payload.message || '删除留言失败。');
  }
}

export async function deleteScopeProject(token: string, projectId: string): Promise<void> {
  const response = await fetch(`/api/scope/admin/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    throw new Error(payload.message || '删除项目失败。');
  }
}

export async function importScopeProject(
  token: string,
  input: {
    title: string;
    category: string;
    description: string;
    sourceUrl: string;
    version: string;
    body: string;
  },
): Promise<void> {
  const response = await fetch('/api/scope/admin/projects', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    throw new Error(payload.message || '导入项目失败。');
  }
}

export async function updateScopeMaterial(
  token: string,
  projectId: string,
  materialId: string,
  input: { title: string; version: string; environment: string; body: string },
): Promise<void> {
  const response = await fetch(
    `/api/scope/admin/projects/${encodeURIComponent(projectId)}/materials/${encodeURIComponent(materialId)}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    },
  );
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    throw new Error(payload.message || '保存验证材料失败。');
  }
}

export async function deleteScopeShare(
  token: string,
  shareId: string,
): Promise<void> {
  const response = await fetch(
    `/api/scope/admin/shares/${encodeURIComponent(shareId)}`,
    { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
  );
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    throw new Error(payload.message || '删除分享失败。');
  }
}

export async function fetchScopeContent(
  signal?: AbortSignal,
): Promise<ScopeContent> {
  try {
    const response = await fetch('/api/content', {
      credentials: 'same-origin',
      signal,
    });
    if (!response.ok) {
      throw new Error(`content api ${response.status}`);
    }
    return (await response.json()) as ScopeContent;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    const fallback = await fetch('/mock/content.json', { signal });
    if (!fallback.ok) {
      throw error;
    }
    return (await fallback.json()) as ScopeContent;
  }
}
