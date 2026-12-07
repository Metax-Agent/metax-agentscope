import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchScopeContent } from '../services/scopeApi';
import type { ScopeContent } from '../types/scope';

interface ScopeDataValue {
  content: ScopeContent | null;
  loading: boolean;
  error: boolean;
  reload: () => void;
}

const ScopeDataContext = createContext<ScopeDataValue | null>(null);

export function ScopeDataProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ScopeContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    fetchScopeContent(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setContent(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  const reload = useCallback(() => setRevision((value) => value + 1), []);

  const value = useMemo(
    () => ({ content, loading, error, reload }),
    [content, loading, error, reload],
  );

  return (
    <ScopeDataContext.Provider value={value}>
      {children}
    </ScopeDataContext.Provider>
  );
}

export function useScopeData(): ScopeDataValue {
  const context = useContext(ScopeDataContext);
  if (!context) {
    throw new Error('useScopeData must be used inside ScopeDataProvider');
  }
  return context;
}
