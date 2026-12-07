export interface CommunityAuthor {
  id: string;
  nickname: string;
  avatar?: string;
  admin: boolean;
}

export interface CommunityPost {
  id: string;
  title: string;
  excerpt: string;
  content?: string;
  author: CommunityAuthor;
  projectId?: string;
  projectTitle?: string;
  experienceType: string;
  status: string;
  pinned: boolean;
  viewCount: number;
  likeCount: number;
  favoriteCount: number;
  commentCount: number;
  liked: boolean;
  favorited: boolean;
  mine: boolean;
  canEdit: boolean;
  canDelete: boolean;
  readMinutes: number;
  publishedAt: string;
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  targetType: 'POST' | 'PROJECT';
  targetId: string;
  author: CommunityAuthor;
  content: string;
  parentId?: string;
  rootId?: string;
  replyToName?: string;
  likeCount: number;
  liked: boolean;
  mine: boolean;
  canDelete: boolean;
  status: string;
  createdAt: string;
  replies: CommunityComment[];
}

export interface CommunityStats {
  projectId: string;
  commentCount: number;
  likeCount: number;
  favoriteCount: number;
}

export interface CommunityPage<T> {
  records: T[];
  total: number;
  page: number;
  size: number;
  hasMore: boolean;
}

export interface PostFilters {
  page?: number;
  size?: number;
  sort?: 'latest' | 'hot';
  type?: string;
  projectId?: string;
  q?: string;
}

interface Envelope<T> {
  code: number;
  message: string;
  data: T;
}

async function request<T>(
  path: string,
  token?: string | null,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(path, { ...init, headers });
  const payload = (await response.json()) as Envelope<T> & { error?: string };
  if (!response.ok) {
    throw new Error(payload.message || payload.error || '社区请求失败。');
  }
  return payload.data;
}

export function listPosts(filters: PostFilters = {}, token?: string | null) {
  const params = new URLSearchParams();
  params.set('page', String(filters.page ?? 1));
  params.set('size', String(filters.size ?? 10));
  params.set('sort', filters.sort ?? 'latest');
  if (filters.type) params.set('type', filters.type);
  if (filters.projectId) params.set('projectId', filters.projectId);
  if (filters.q) params.set('q', filters.q);
  return request<CommunityPage<CommunityPost>>(
    `/api/community/posts?${params.toString()}`,
    token,
  );
}

export function getPost(id: string, token?: string | null) {
  return request<CommunityPost>(
    `/api/community/posts/${encodeURIComponent(id)}`,
    token,
  );
}

export function createPost(
  token: string,
  input: {
    projectId?: string;
    title: string;
    content: string;
    experienceType: string;
  },
) {
  return request<CommunityPost>('/api/community/posts', token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deletePost(token: string, id: string) {
  return request<void>(`/api/community/posts/${encodeURIComponent(id)}`, token, {
    method: 'DELETE',
  });
}

export function togglePostLike(
  token: string,
  id: string,
  active: boolean,
) {
  return request<{ active: boolean; count: number }>(
    `/api/community/posts/${encodeURIComponent(id)}/like`,
    token,
    { method: active ? 'DELETE' : 'POST' },
  );
}

export function togglePostFavorite(
  token: string,
  id: string,
  active: boolean,
) {
  return request<{ active: boolean; count: number }>(
    `/api/community/posts/${encodeURIComponent(id)}/favorite`,
    token,
    { method: active ? 'DELETE' : 'POST' },
  );
}

export function toggleCommentLike(
  token: string,
  id: string,
  active: boolean,
) {
  return request<{ active: boolean; count: number }>(
    `/api/community/comments/${encodeURIComponent(id)}/like`,
    token,
    { method: active ? 'DELETE' : 'POST' },
  );
}

export function listComments(
  targetType: 'POST' | 'PROJECT',
  targetId: string,
  page = 1,
  size = 20,
  sort: 'latest' | 'hot' = 'latest',
  token?: string | null,
) {
  return request<CommunityPage<CommunityComment>>(
    `/api/community/${targetType === 'POST' ? 'posts' : 'projects'}/${encodeURIComponent(
      targetId,
    )}/comments?page=${page}&size=${size}&sort=${sort}`,
    token,
  );
}

export function createComment(
  token: string,
  input: {
    targetType: 'POST' | 'PROJECT';
    targetId: string;
    content: string;
    parentId?: string;
  },
) {
  return request<CommunityComment>('/api/community/comments', token, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function deleteComment(token: string, id: string) {
  return request<void>(
    `/api/community/comments/${encodeURIComponent(id)}`,
    token,
    { method: 'DELETE' },
  );
}

export function fetchProjectStats(projectId: string) {
  return request<CommunityStats>(
    `/api/community/projects/${encodeURIComponent(projectId)}/stats`,
  );
}

export function fetchMyPosts(token: string, page = 1, size = 10) {
  return request<CommunityPage<CommunityPost>>(
    `/api/community/me/posts?page=${page}&size=${size}`,
    token,
  );
}

export function fetchMyFavorites(token: string) {
  return request<CommunityPost[]>('/api/community/me/favorites', token);
}

export function fetchMyComments(token: string, page = 1, size = 20) {
  return request<CommunityPage<CommunityComment>>(
    `/api/community/me/comments?page=${page}&size=${size}`,
    token,
  );
}

export interface AdminPostFilters {
  page?: number;
  size?: number;
  status?: string;
  q?: string;
}

export function fetchAdminPosts(
  token: string,
  filters: AdminPostFilters = {},
) {
  const params = new URLSearchParams();
  params.set('page', String(filters.page ?? 1));
  params.set('size', String(filters.size ?? 20));
  if (filters.status) params.set('status', filters.status);
  if (filters.q) params.set('q', filters.q);
  return request<CommunityPage<CommunityPost>>(
    `/api/scope/admin/community/posts?${params.toString()}`,
    token,
  );
}

export function setAdminPostStatus(
  token: string,
  id: string,
  status: 'PUBLISHED' | 'HIDDEN' | 'DELETED',
) {
  return request<void>(
    `/api/scope/admin/community/posts/${encodeURIComponent(id)}/status`,
    token,
    { method: 'PUT', body: JSON.stringify({ status }) },
  );
}

export function setAdminPostPinned(
  token: string,
  id: string,
  pinned: boolean,
) {
  return request<void>(
    `/api/scope/admin/community/posts/${encodeURIComponent(id)}/pin`,
    token,
    { method: 'PUT', body: JSON.stringify({ pinned }) },
  );
}

export function adminDeletePost(token: string, id: string) {
  return request<void>(
    `/api/scope/admin/community/posts/${encodeURIComponent(id)}`,
    token,
    { method: 'DELETE' },
  );
}

export function fetchAdminComments(
  token: string,
  page = 1,
  size = 20,
  status = 'PUBLISHED',
) {
  return request<CommunityPage<CommunityComment>>(
    `/api/scope/admin/community/comments?page=${page}&size=${size}&status=${status}`,
    token,
  );
}
