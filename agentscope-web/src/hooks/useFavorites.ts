import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'agentscope.favorites.v1';
const listeners = new Set<() => void>();

function readFavorites(): Set<string> {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (!value) return new Set();
    const parsed: unknown = JSON.parse(value);
    return new Set(
      Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [],
    );
  } catch {
    return new Set();
  }
}

let favoriteIds = readFavorites();

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...favoriteIds]));
  } catch {
    // localStorage 不可用时保留会话内状态。
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function toggleFavorite(projectId: string) {
  const next = new Set(favoriteIds);
  if (next.has(projectId)) next.delete(projectId);
  else next.add(projectId);
  favoriteIds = next;
  persist();
  emit();
}

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  favoriteIds = readFavorites();
  emit();
});

export function useFavorites() {
  const favorites = useSyncExternalStore(
    subscribe,
    () => favoriteIds,
    () => favoriteIds,
  );

  return { favorites, toggleFavorite };
}
